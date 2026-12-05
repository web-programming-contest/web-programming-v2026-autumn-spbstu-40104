package main

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"os"
	"path/filepath"
	"time"

	_ "github.com/jackc/pgx/v5/stdlib"
	migrate "github.com/rubenv/sql-migrate"

	"gadgethub/backend/internal/config"
	"gadgethub/backend/internal/domain"
	"gadgethub/backend/internal/security"
)

func main() {
	if len(os.Args) < 2 {
		fail("usage: manage <migrate|seed|bootstrap> [up|down]")
	}
	cfg, err := config.Load()
	if err != nil {
		fail(err.Error())
	}
	if cfg.MigratorDB.Password == "" {
		fail("DB_MIGRATOR_PASSWORD is required")
	}

	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Minute)
	defer cancel()
	db, err := sql.Open("pgx", cfg.MigratorDB.DSN())
	if err != nil {
		fail(err.Error())
	}
	defer db.Close()
	db.SetMaxOpenConns(4)
	db.SetMaxIdleConns(2)
	if err := db.PingContext(ctx); err != nil {
		fail(fmt.Sprintf("connect database: %v", err))
	}

	command := os.Args[1]
	switch command {
	case "migrate":
		direction := "up"
		if len(os.Args) > 2 {
			direction = os.Args[2]
		}
		if err := runMigrations(db, cfg.MigrationsDir, direction); err != nil {
			fail(err.Error())
		}
		slog.Info("migrations complete", "direction", direction)
	case "seed":
		if err := cfg.ValidateSeed(); err != nil {
			fail(err.Error())
		}
		if err := seed(ctx, db, cfg); err != nil {
			fail(err.Error())
		}
		slog.Info("seed complete", "file", cfg.SeedFile)
	case "bootstrap":
		if err := cfg.ValidateSeed(); err != nil {
			fail(err.Error())
		}
		if err := runMigrations(db, cfg.MigrationsDir, "up"); err != nil {
			fail(err.Error())
		}
		if err := seed(ctx, db, cfg); err != nil {
			fail(err.Error())
		}
		slog.Info("bootstrap complete", "file", cfg.SeedFile)
	default:
		fail("unknown command: " + command)
	}
}

func runMigrations(db *sql.DB, dir, direction string) error {
	source := migrate.FileMigrationSource{Dir: dir}
	var n int
	var err error
	switch direction {
	case "up":
		n, err = migrate.Exec(db, "postgres", source, migrate.Up)
	case "down":
		n, err = migrate.ExecMax(db, "postgres", source, migrate.Down, 1)
	default:
		return errors.New("direction must be up or down")
	}
	if err != nil {
		return fmt.Errorf("apply migrations: %w", err)
	}
	slog.Info("applied migrations", "count", n)
	return nil
}

func seed(ctx context.Context, db *sql.DB, cfg config.Config) error {
	raw, err := os.ReadFile(cfg.SeedFile)
	if err != nil {
		return fmt.Errorf("read seed file: %w", err)
	}
	detailsRaw, err := os.ReadFile(filepath.Join(filepath.Dir(cfg.SeedFile), "details.json"))
	if err != nil {
		return fmt.Errorf("read product details: %w", err)
	}
	goods, err := mergeGoods(raw, detailsRaw)
	if err != nil {
		return err
	}

	tx, err := db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	for _, g := range goods {
		specs, err := json.Marshal(g.Specs)
		if err != nil {
			return fmt.Errorf("encode specs for good %d: %w", g.ID, err)
		}
		if _, err := tx.ExecContext(ctx, `
			INSERT INTO goods (id, name, description, price_kopecks, category, color,
			                   rating, is_new, is_hit, popularity, released_at, image_path, specs)
			VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
			ON CONFLICT (id) DO UPDATE SET
				name = EXCLUDED.name,
				description = EXCLUDED.description,
				price_kopecks = EXCLUDED.price_kopecks,
				category = EXCLUDED.category,
				color = EXCLUDED.color,
				rating = EXCLUDED.rating,
				is_new = EXCLUDED.is_new,
				is_hit = EXCLUDED.is_hit,
				popularity = EXCLUDED.popularity,
				released_at = EXCLUDED.released_at,
				image_path = EXCLUDED.image_path,
				specs = EXCLUDED.specs`,
			g.ID, g.Name, g.Description, g.Price, g.Category, g.Color, g.Rating,
			g.IsNew, g.IsHit, g.Popularity, g.ReleasedAt, g.ImageURL, specs,
		); err != nil {
			return fmt.Errorf("upsert good %d: %w", g.ID, err)
		}
	}
	if _, err := tx.ExecContext(ctx, `
		SELECT setval(pg_get_serial_sequence('goods','id'), GREATEST((SELECT max(id) FROM goods), 1), true)`); err != nil {
		return fmt.Errorf("advance goods sequence: %w", err)
	}

	username := cfg.SeedUsername
	var exists bool
	if err := tx.QueryRowContext(ctx,
		`SELECT EXISTS(SELECT 1 FROM users WHERE lower(username) = lower($1))`, username,
	).Scan(&exists); err != nil {
		return err
	}
	if !exists {
		hash, err := security.HashPassword(cfg.SeedPassword)
		if err != nil {
			return err
		}
		if _, err := tx.ExecContext(ctx,
			`INSERT INTO users (username, password_hash) VALUES ($1, $2)`, username, hash,
		); err != nil {
			return fmt.Errorf("create seed user: %w", err)
		}
		slog.Info("created demo user", "username", username)
	} else {
		slog.Info("demo user already exists; password unchanged", "username", username)
	}

	if err := tx.Commit(); err != nil {
		return err
	}
	return nil
}

// The task's goods.json contains only IDs and names. Additional demo fields
// live separately so the supplied data can remain unchanged.
func mergeGoods(raw, detailsRaw []byte) ([]domain.Good, error) {
	var source []struct {
		ID   int64  `json:"id"`
		Name string `json:"name"`
	}
	if err := json.Unmarshal(raw, &source); err != nil {
		return nil, fmt.Errorf("decode seed file: %w", err)
	}
	var details []domain.Good
	if err := json.Unmarshal(detailsRaw, &details); err != nil {
		return nil, fmt.Errorf("decode product details: %w", err)
	}
	if len(source) == 0 {
		return nil, errors.New("seed file contains no goods")
	}
	byID := make(map[int64]domain.Good, len(details))
	for _, good := range details {
		if good.ID <= 0 {
			return nil, fmt.Errorf("invalid product details id: %d", good.ID)
		}
		if _, exists := byID[good.ID]; exists {
			return nil, fmt.Errorf("duplicate product details id: %d", good.ID)
		}
		byID[good.ID] = good
	}
	goods := make([]domain.Good, 0, len(source))
	for _, item := range source {
		good, exists := byID[item.ID]
		if !exists || item.Name == "" {
			return nil, fmt.Errorf("missing details or name for good %d", item.ID)
		}
		good.Name = item.Name
		goods = append(goods, good)
		delete(byID, item.ID)
	}
	if len(byID) != 0 {
		return nil, errors.New("product details contain unknown goods")
	}
	return goods, nil
}

func fail(message string) {
	slog.Error(message)
	os.Exit(1)
}
