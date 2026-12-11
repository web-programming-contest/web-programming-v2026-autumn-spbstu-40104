package service

import (
	"errors"
	"strings"
	"testing"

	"gadgethub/backend/internal/domain"
)

func validOrder() domain.CreateOrder {
	return domain.CreateOrder{
		Items:          []domain.CreateOrderItem{{GoodID: 3, Quantity: 2}, {GoodID: 1, Quantity: 1}, {GoodID: 3, Quantity: 4}},
		Phone:          " +7 (999) 123-45-67 ",
		Email:          " buyer@example.ru ",
		Delivery:       "delivery",
		Address:        " Санкт-Петербург, Невский пр., 1 ",
		Payment:        "card",
		IdempotencyKey: "8e1e4a52-order_1",
	}
}

func TestNormalizeValidOrder(t *testing.T) {
	order, err := NewOrders().Normalize(validOrder())
	if err != nil {
		t.Fatalf("Normalize() error = %v", err)
	}
	if order.Phone != "+7 (999) 123-45-67" {
		t.Errorf("phone was not trimmed: %q", order.Phone)
	}
	if order.Email != "buyer@example.ru" || order.Address != "Санкт-Петербург, Невский пр., 1" {
		t.Errorf("text fields were not normalized: %#v", order)
	}
	if len(order.Items) != 2 {
		t.Fatalf("expected aggregated items, got %d", len(order.Items))
	}
	if order.Items[0].GoodID != 3 || order.Items[0].Quantity != 6 {
		t.Errorf("duplicate goods were not aggregated: %#v", order.Items)
	}
	if order.Items[1].GoodID != 1 || order.Items[1].Quantity != 1 {
		t.Errorf("item order was not preserved: %#v", order.Items)
	}
}

func TestNormalizePickupClearsAddress(t *testing.T) {
	req := validOrder()
	req.Delivery = "pickup"
	req.Address = "unused"
	order, err := NewOrders().Normalize(req)
	if err != nil {
		t.Fatalf("Normalize() error = %v", err)
	}
	if order.Address != "" {
		t.Errorf("pickup address = %q, want empty", order.Address)
	}
}

func TestNormalizeRejectsMalformedPhone(t *testing.T) {
	req := validOrder()
	req.Phone = "++7 (999) 123-45-67"
	_, err := NewOrders().Normalize(req)
	if err == nil {
		t.Fatal("Normalize() error = nil, want validation error")
	}
	var validation *ValidationError
	if !errors.As(err, &validation) {
		t.Fatalf("error type = %T, want *ValidationError", err)
	}
	if validation.Fields["phone"] == "" {
		t.Error("missing validation message for phone")
	}
}

func TestValidEmail(t *testing.T) {
	for _, email := range []string{
		"buyer@example.ru",
		"first.last+tag@sub.example.com",
		"USER_name@example.io",
	} {
		if !validEmail(email) {
			t.Errorf("validEmail(%q) = false, want true", email)
		}
	}
	for _, email := range []string{
		"not-an-email",
		"buyer@example",
		"buyer..name@example.ru",
		"buyer@-example.ru",
		"buyer@example..ru",
		"buyer@example.c",
		"buyer @example.ru",
	} {
		if validEmail(email) {
			t.Errorf("validEmail(%q) = true, want false", email)
		}
	}
}

func TestNormalizeRejectsEmailWithDoubleDot(t *testing.T) {
	req := validOrder()
	req.Email = "buyer..name@example.ru"
	_, err := NewOrders().Normalize(req)
	if err == nil {
		t.Fatal("Normalize() error = nil, want validation error")
	}
	var validation *ValidationError
	if !errors.As(err, &validation) {
		t.Fatalf("error type = %T, want *ValidationError", err)
	}
	if validation.Fields["email"] == "" {
		t.Error("missing validation message for email")
	}
}

func TestNormalizeReportsAllInvalidFields(t *testing.T) {
	req := validOrder()
	req.Phone = "abc"
	req.Email = "not-an-email"
	req.Delivery = "delivery"
	req.Address = strings.Repeat("x", 501)
	req.Payment = "crypto"
	req.IdempotencyKey = "bad key"
	req.Items = []domain.CreateOrderItem{{GoodID: 0, Quantity: 0}, {GoodID: 2, Quantity: 100}}

	_, err := NewOrders().Normalize(req)
	if err == nil {
		t.Fatal("Normalize() error = nil, want validation error")
	}
	var validation *ValidationError
	if !errors.As(err, &validation) {
		t.Fatalf("error type = %T, want *ValidationError", err)
	}
	for _, field := range []string{"phone", "email", "address", "payment", "idempotencyKey", "items"} {
		if validation.Fields[field] == "" {
			t.Errorf("missing validation message for %s", field)
		}
	}
}

func TestParseID(t *testing.T) {
	for _, raw := range []string{"1", "42", "9007199254740991"} {
		if _, err := ParseID(raw); err != nil {
			t.Errorf("ParseID(%q) returned error: %v", raw, err)
		}
	}
	for _, raw := range []string{"", "0", "-1", "abc", "1.5"} {
		if _, err := ParseID(raw); err == nil {
			t.Errorf("ParseID(%q) returned nil error", raw)
		}
	}
}
