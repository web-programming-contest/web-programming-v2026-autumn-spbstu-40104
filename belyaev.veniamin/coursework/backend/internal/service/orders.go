package service

import (
	"errors"
	"regexp"
	"strconv"
	"strings"

	"gadgethub/backend/internal/domain"
)

type ValidationError struct {
	Fields map[string]string
}

func (e *ValidationError) Error() string { return "validation failed" }

var (
	phoneRe      = regexp.MustCompile(`^\+?[0-9() \-]+$`)
	keyRe        = regexp.MustCompile(`^[A-Za-z0-9_-]{8,128}$`)
	emailLocalRe = regexp.MustCompile("^[A-Za-z0-9!#$%&'*+/=?^_`{|}~.-]+$")
	emailLabelRe = regexp.MustCompile(`^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$`)
	emailTLDRe   = regexp.MustCompile(`^[A-Za-z]{2,63}$`)
)

type Orders struct{}

func NewOrders() *Orders { return &Orders{} }

func (s *Orders) Normalize(req domain.CreateOrder) (domain.CreateOrder, error) {
	fields := make(map[string]string)
	req.Phone = strings.TrimSpace(req.Phone)
	req.Email = strings.TrimSpace(req.Email)
	req.Address = strings.TrimSpace(req.Address)
	req.Delivery = strings.TrimSpace(req.Delivery)
	req.Payment = strings.TrimSpace(req.Payment)

	digits := 0
	for _, r := range req.Phone {
		if r >= '0' && r <= '9' {
			digits++
		}
	}
	if req.Phone == "" {
		fields["phone"] = "Укажите номер телефона"
	} else if len(req.Phone) > 32 || !phoneRe.MatchString(req.Phone) || digits < 10 || digits > 15 {
		fields["phone"] = "Введите корректный номер телефона"
	}

	if req.Email != "" {
		if len(req.Email) > 254 {
			fields["email"] = "E-mail слишком длинный"
		} else if !validEmail(req.Email) {
			fields["email"] = "Введите корректный e-mail"
		}
	}

	if req.Delivery != "pickup" && req.Delivery != "delivery" {
		fields["delivery"] = "Выберите способ получения"
	}
	if req.Delivery == "delivery" {
		if req.Address == "" {
			fields["address"] = "Укажите адрес доставки"
		} else if len(req.Address) > 500 {
			fields["address"] = "Адрес слишком длинный"
		}
	} else {
		req.Address = ""
	}

	if req.Payment != "card" && req.Payment != "cash" {
		fields["payment"] = "Выберите способ оплаты"
	}

	if !keyRe.MatchString(req.IdempotencyKey) {
		fields["idempotencyKey"] = "Некорректный ключ идемпотентности"
	}

	if len(req.Items) == 0 {
		fields["items"] = "Корзина пуста"
	}
	if len(req.Items) > 50 {
		fields["items"] = "Слишком много позиций в заказе"
	}
	aggregated := make(map[int64]int, len(req.Items))
	order := make([]int64, 0, len(req.Items))
	for _, item := range req.Items {
		if item.GoodID <= 0 {
			fields["items"] = "Некорректный товар"
			continue
		}
		if item.Quantity < 1 || item.Quantity > 99 {
			fields["items"] = "Количество товара должно быть от 1 до 99"
			continue
		}
		if _, ok := aggregated[item.GoodID]; !ok {
			order = append(order, item.GoodID)
		}
		aggregated[item.GoodID] += item.Quantity
		if aggregated[item.GoodID] > 99 {
			fields["items"] = "Количество товара должно быть от 1 до 99"
		}
	}
	if len(fields) == 0 {
		req.Items = make([]domain.CreateOrderItem, 0, len(order))
		for _, id := range order {
			req.Items = append(req.Items, domain.CreateOrderItem{GoodID: id, Quantity: aggregated[id]})
		}
	}
	if len(fields) > 0 {
		return domain.CreateOrder{}, &ValidationError{Fields: fields}
	}
	return req, nil
}

func validEmail(value string) bool {
	at := strings.IndexByte(value, '@')
	if at <= 0 || at != strings.LastIndexByte(value, '@') || at == len(value)-1 {
		return false
	}
	local, domain := value[:at], value[at+1:]
	if len(local) > 64 ||
		strings.HasPrefix(local, ".") ||
		strings.HasSuffix(local, ".") ||
		strings.Contains(local, "..") ||
		!emailLocalRe.MatchString(local) {
		return false
	}
	if len(domain) > 253 {
		return false
	}
	labels := strings.Split(domain, ".")
	if len(labels) < 2 {
		return false
	}
	for _, label := range labels {
		if len(label) > 63 || !emailLabelRe.MatchString(label) {
			return false
		}
	}
	return emailTLDRe.MatchString(labels[len(labels)-1])
}

func ParseID(raw string) (int64, error) {
	id, err := strconv.ParseInt(raw, 10, 64)
	if err != nil || id < 1 {
		return 0, errors.New("invalid id")
	}
	return id, nil
}
