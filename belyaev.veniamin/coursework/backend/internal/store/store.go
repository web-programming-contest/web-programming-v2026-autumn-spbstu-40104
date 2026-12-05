package store

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"math"
	"strings"
	"time"

	"github.com/jackc/pgx/v5/pgconn"

	"gadgethub/backend/internal/domain"
)

var (
	ErrNotFound = errors.New("not found")
	ErrConflict = errors.New("conflict")
)

type Store struct {
	db *sql.DB
}

func New(db *sql.DB) *Store { return &Store{db: db} }

func (s *Store) Ping(ctx context.Context) error {
	return s.db.PingContext(ctx)
}

func (s *Store) FindUserByUsername(ctx context.Context, username string) (domain.User, error) {
	var u domain.User
	err := s.db.QueryRowContext(ctx,
		`SELECT id, username, password_hash, created_at FROM users WHERE lower(username) = lower($1)`,
		username,
	).Scan(&u.ID, &u.Username, &u.PasswordHash, &u.CreatedAt)
	if errors.Is(err, sql.ErrNoRows) {
		return domain.User{}, ErrNotFound
	}
	return u, err
}

func (s *Store) CreateSession(ctx context.Context, userID int64, tokenHash []byte, expiresAt time.Time) error {
	_, err := s.db.ExecContext(ctx,
		`INSERT INTO sessions (user_id, token_hash, expires_at) VALUES ($1, $2, $3)`,
		userID, tokenHash, expiresAt,
	)
	return err
}

func (s *Store) UserBySession(ctx context.Context, tokenHash []byte) (domain.User, error) {
	var u domain.User
	err := s.db.QueryRowContext(ctx, `
		SELECT u.id, u.username, u.created_at
		FROM sessions s
		JOIN users u ON u.id = s.user_id
		WHERE s.token_hash = $1 AND s.expires_at > now()`,
		tokenHash,
	).Scan(&u.ID, &u.Username, &u.CreatedAt)
	if errors.Is(err, sql.ErrNoRows) {
		return domain.User{}, ErrNotFound
	}
	return u, err
}

func (s *Store) DeleteSession(ctx context.Context, tokenHash []byte) error {
	_, err := s.db.ExecContext(ctx, `DELETE FROM sessions WHERE token_hash = $1`, tokenHash)
	return err
}

func (s *Store) DeleteExpiredSessions(ctx context.Context) error {
	_, err := s.db.ExecContext(ctx, `DELETE FROM sessions WHERE expires_at <= now()`)
	return err
}

const goodColumns = `id, name, description, price_kopecks, category, color, rating,
	is_new, is_hit, popularity, released_at, image_path, specs`

func scanGood(scanner interface{ Scan(...any) error }) (domain.Good, error) {
	var g domain.Good
	var specs []byte
	err := scanner.Scan(&g.ID, &g.Name, &g.Description, &g.Price, &g.Category, &g.Color,
		&g.Rating, &g.IsNew, &g.IsHit, &g.Popularity, &g.ReleasedAt, &g.ImageURL, &specs)
	if err != nil {
		return domain.Good{}, err
	}
	g.Specs = make(map[string]string)
	if len(specs) > 0 {
		if err := json.Unmarshal(specs, &g.Specs); err != nil {
			return domain.Good{}, fmt.Errorf("decode specs for good %d: %w", g.ID, err)
		}
	}
	return g, nil
}

func (s *Store) GetGood(ctx context.Context, id int64) (domain.Good, error) {
	g, err := scanGood(s.db.QueryRowContext(ctx, `SELECT `+goodColumns+` FROM goods WHERE id = $1`, id))
	if errors.Is(err, sql.ErrNoRows) {
		return domain.Good{}, ErrNotFound
	}
	return g, err
}

func (s *Store) ListGoods(ctx context.Context, f domain.GoodFilter) (domain.GoodPage, error) {
	where, args := goodsWhere(f)
	countSQL := `SELECT count(*) FROM goods ` + where
	var total int
	if err := s.db.QueryRowContext(ctx, countSQL, args...).Scan(&total); err != nil {
		return domain.GoodPage{}, err
	}

	sortColumn := "released_at"
	switch f.Sort {
	case "popularity":
		sortColumn = "popularity"
	case "price":
		sortColumn = "price_kopecks"
	case "new", "":
		sortColumn = "released_at"
	}
	direction := "DESC"
	tie := "DESC"
	if f.Order == "asc" {
		direction = "ASC"
		tie = "ASC"
	}

	page := f.Page
	if page < 1 {
		page = 1
	}
	pageSize := f.PageSize
	if pageSize < 1 {
		pageSize = 9
	}
	pages := 0
	if total > 0 {
		pages = int(math.Ceil(float64(total) / float64(pageSize)))
	}
	if pages > 0 && page > pages {
		page = pages
	}
	offset := (page - 1) * pageSize
	args = append(args, pageSize, offset)
	query := fmt.Sprintf(`SELECT %s FROM goods %s ORDER BY %s %s, id %s LIMIT $%d OFFSET $%d`,
		goodColumns, where, sortColumn, direction, tie, len(args)-1, len(args))
	rows, err := s.db.QueryContext(ctx, query, args...)
	if err != nil {
		return domain.GoodPage{}, err
	}
	defer rows.Close()
	items := make([]domain.Good, 0, pageSize)
	for rows.Next() {
		g, err := scanGood(rows)
		if err != nil {
			return domain.GoodPage{}, err
		}
		items = append(items, g)
	}
	if err := rows.Err(); err != nil {
		return domain.GoodPage{}, err
	}
	return domain.GoodPage{Items: items, Total: total, Page: page, PageSize: pageSize, Pages: pages}, nil
}

func goodsWhere(f domain.GoodFilter) (string, []any) {
	conditions := make([]string, 0, 4)
	args := make([]any, 0, 8)
	addIn := func(column string, values []string) {
		if len(values) == 0 {
			return
		}
		placeholders := make([]string, 0, len(values))
		for _, v := range values {
			args = append(args, v)
			placeholders = append(placeholders, fmt.Sprintf("$%d", len(args)))
		}
		conditions = append(conditions, fmt.Sprintf("%s IN (%s)", column, strings.Join(placeholders, ",")))
	}
	addIn("category", f.Categories)
	addIn("color", f.Colors)
	if f.PriceMin != nil {
		args = append(args, *f.PriceMin)
		conditions = append(conditions, fmt.Sprintf("price_kopecks >= $%d", len(args)))
	}
	if f.PriceMax != nil {
		args = append(args, *f.PriceMax)
		conditions = append(conditions, fmt.Sprintf("price_kopecks <= $%d", len(args)))
	}
	if len(conditions) == 0 {
		return "", args
	}
	return "WHERE " + strings.Join(conditions, " AND "), args
}

func (s *Store) Facets(ctx context.Context) (domain.Facets, error) {
	f := domain.Facets{Categories: []string{}, Colors: []string{}}
	rows, err := s.db.QueryContext(ctx, `
		SELECT DISTINCT category FROM goods ORDER BY category`)
	if err != nil {
		return f, err
	}
	for rows.Next() {
		var v string
		if err := rows.Scan(&v); err != nil {
			rows.Close()
			return f, err
		}
		f.Categories = append(f.Categories, v)
	}
	if err := rows.Close(); err != nil {
		return f, err
	}
	rows, err = s.db.QueryContext(ctx, `SELECT DISTINCT color FROM goods ORDER BY color`)
	if err != nil {
		return f, err
	}
	defer rows.Close()
	for rows.Next() {
		var v string
		if err := rows.Scan(&v); err != nil {
			return f, err
		}
		f.Colors = append(f.Colors, v)
	}
	if err := rows.Err(); err != nil {
		return f, err
	}
	if err := s.db.QueryRowContext(ctx,
		`SELECT COALESCE(min(price_kopecks),0), COALESCE(max(price_kopecks),0) FROM goods`,
	).Scan(&f.PriceMin, &f.PriceMax); err != nil {
		return f, err
	}
	return f, nil
}

func (s *Store) Showcase(ctx context.Context) (domain.Showcase, error) {
	load := func(where, order string) ([]domain.Good, error) {
		rows, err := s.db.QueryContext(ctx,
			`SELECT `+goodColumns+` FROM goods WHERE `+where+` ORDER BY `+order+` LIMIT 8`)
		if err != nil {
			return nil, err
		}
		defer rows.Close()
		items := make([]domain.Good, 0, 8)
		for rows.Next() {
			g, err := scanGood(rows)
			if err != nil {
				return nil, err
			}
			items = append(items, g)
		}
		return items, rows.Err()
	}
	hits, err := load("is_hit", "popularity DESC, id DESC")
	if err != nil {
		return domain.Showcase{}, err
	}
	newItems, err := load("is_new", "released_at DESC, id DESC")
	if err != nil {
		return domain.Showcase{}, err
	}
	return domain.Showcase{Hits: hits, New: newItems}, nil
}

const orderNumberOffset int64 = 100000

type queryer interface {
	QueryRowContext(context.Context, string, ...any) *sql.Row
	QueryContext(context.Context, string, ...any) (*sql.Rows, error)
}

func loadOrder(ctx context.Context, q queryer, id int64) (domain.Order, error) {
	var o domain.Order
	var key string
	err := q.QueryRowContext(ctx, `
		SELECT id, created_at, phone, COALESCE(email, ''), delivery_method,
		       COALESCE(address, ''), payment_method, packaging, total_kopecks, idempotency_key
		FROM orders WHERE id = $1`, id,
	).Scan(&o.ID, &o.CreatedAt, &o.Phone, &o.Email, &o.Delivery, &o.Address,
		&o.Payment, &o.Packaging, &o.Total, &key)
	if errors.Is(err, sql.ErrNoRows) {
		return domain.Order{}, ErrNotFound
	}
	if err != nil {
		return domain.Order{}, err
	}
	o.IdempotencyKey = key
	o.Number = orderNumberOffset + o.ID
	rows, err := q.QueryContext(ctx, `
		SELECT COALESCE(good_id, 0), good_name, image_path, unit_price_kopecks, quantity, line_total_kopecks
		FROM order_items WHERE order_id = $1 ORDER BY id`, id)
	if err != nil {
		return domain.Order{}, err
	}
	defer rows.Close()
	o.Items = []domain.OrderItem{}
	for rows.Next() {
		var it domain.OrderItem
		if err := rows.Scan(&it.GoodID, &it.Name, &it.ImageURL, &it.Price, &it.Quantity, &it.LineTotal); err != nil {
			return domain.Order{}, err
		}
		o.ItemCount += it.Quantity
		o.Items = append(o.Items, it)
	}
	return o, rows.Err()
}

func (s *Store) GetOrderByNumber(ctx context.Context, userID, number int64) (domain.Order, error) {
	id := number - orderNumberOffset
	if id <= 0 {
		return domain.Order{}, ErrNotFound
	}
	var orderID int64
	err := s.db.QueryRowContext(ctx,
		`SELECT id FROM orders WHERE id = $1 AND user_id = $2`, id, userID,
	).Scan(&orderID)
	if errors.Is(err, sql.ErrNoRows) {
		return domain.Order{}, ErrNotFound
	}
	if err != nil {
		return domain.Order{}, err
	}
	return loadOrder(ctx, s.db, orderID)
}

func (s *Store) ListOrders(ctx context.Context, userID int64) ([]domain.Order, error) {
	rows, err := s.db.QueryContext(ctx, `
		SELECT id FROM orders WHERE user_id = $1 ORDER BY created_at DESC, id DESC`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	ids := make([]int64, 0, 8)
	for rows.Next() {
		var id int64
		if err := rows.Scan(&id); err != nil {
			return nil, err
		}
		ids = append(ids, id)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	orders := make([]domain.Order, 0, len(ids))
	for _, id := range ids {
		o, err := loadOrder(ctx, s.db, id)
		if err != nil {
			return nil, err
		}
		orders = append(orders, o)
	}
	return orders, nil
}

func (s *Store) CreateOrder(ctx context.Context, userID int64, req domain.CreateOrder) (domain.Order, bool, error) {
	existing, err := s.orderByKey(ctx, userID, req.IdempotencyKey)
	if err == nil {
		return existing, false, nil
	}
	if !errors.Is(err, ErrNotFound) {
		return domain.Order{}, false, err
	}

	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return domain.Order{}, false, err
	}
	defer tx.Rollback()

	ids := make([]int64, 0, len(req.Items))
	quantities := make(map[int64]int, len(req.Items))
	for _, item := range req.Items {
		if _, ok := quantities[item.GoodID]; !ok {
			ids = append(ids, item.GoodID)
		}
		quantities[item.GoodID] += item.Quantity
	}
	placeholders := make([]string, len(ids))
	args := make([]any, len(ids))
	for i, id := range ids {
		placeholders[i] = fmt.Sprintf("$%d", i+1)
		args[i] = id
	}
	rows, err := tx.QueryContext(ctx,
		`SELECT `+goodColumns+` FROM goods WHERE id IN (`+strings.Join(placeholders, ",")+`) FOR SHARE`, args...)
	if err != nil {
		return domain.Order{}, false, err
	}
	goods := make(map[int64]domain.Good, len(ids))
	for rows.Next() {
		g, err := scanGood(rows)
		if err != nil {
			rows.Close()
			return domain.Order{}, false, err
		}
		goods[g.ID] = g
	}
	if err := rows.Close(); err != nil {
		return domain.Order{}, false, err
	}
	if len(goods) != len(ids) {
		return domain.Order{}, false, ErrNotFound
	}

	var total int64
	orderItems := make([]domain.OrderItem, 0, len(ids))
	for _, id := range ids {
		g := goods[id]
		qty := quantities[id]
		line := g.Price * int64(qty)
		total += line
		orderItems = append(orderItems, domain.OrderItem{
			GoodID: g.ID, Name: g.Name, ImageURL: g.ImageURL, Price: g.Price,
			Quantity: qty, LineTotal: line,
		})
	}

	var o domain.Order
	err = tx.QueryRowContext(ctx, `
		INSERT INTO orders (user_id, phone, email, delivery_method, address, payment_method,
		                    packaging, total_kopecks, idempotency_key)
		VALUES ($1,$2,NULLIF($3,''),$4,NULLIF($5,''),$6,$7,$8,$9)
		RETURNING id, created_at`,
		userID, req.Phone, req.Email, req.Delivery, req.Address, req.Payment,
		req.Packaging, total, req.IdempotencyKey,
	).Scan(&o.ID, &o.CreatedAt)
	if err != nil {
		if isUniqueViolation(err) {
			_ = tx.Rollback()
			existing, findErr := s.orderByKey(ctx, userID, req.IdempotencyKey)
			if findErr == nil {
				return existing, false, nil
			}
		}
		return domain.Order{}, false, err
	}
	for _, it := range orderItems {
		if _, err := tx.ExecContext(ctx, `
			INSERT INTO order_items (order_id, good_id, good_name, image_path,
			                         unit_price_kopecks, quantity, line_total_kopecks)
			VALUES ($1,$2,$3,$4,$5,$6,$7)`,
			o.ID, it.GoodID, it.Name, it.ImageURL, it.Price, it.Quantity, it.LineTotal,
		); err != nil {
			return domain.Order{}, false, err
		}
	}
	if err := tx.Commit(); err != nil {
		return domain.Order{}, false, err
	}
	o.Number = orderNumberOffset + o.ID
	o.Phone = req.Phone
	o.Email = req.Email
	o.Delivery = req.Delivery
	o.Address = req.Address
	o.Payment = req.Payment
	o.Packaging = req.Packaging
	o.Total = total
	o.Items = orderItems
	for _, it := range orderItems {
		o.ItemCount += it.Quantity
	}
	o.IdempotencyKey = req.IdempotencyKey
	return o, true, nil
}

func (s *Store) orderByKey(ctx context.Context, userID int64, key string) (domain.Order, error) {
	var id int64
	err := s.db.QueryRowContext(ctx,
		`SELECT id FROM orders WHERE user_id = $1 AND idempotency_key = $2`, userID, key,
	).Scan(&id)
	if errors.Is(err, sql.ErrNoRows) {
		return domain.Order{}, ErrNotFound
	}
	if err != nil {
		return domain.Order{}, err
	}
	return loadOrder(ctx, s.db, id)
}

func isUniqueViolation(err error) bool {
	var pgErr *pgconn.PgError
	return errors.As(err, &pgErr) && pgErr.Code == "23505"
}
