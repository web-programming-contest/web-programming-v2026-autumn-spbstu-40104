package domain

import "time"

// User is the authenticated shop customer.
type User struct {
	ID           int64     `json:"id"`
	Username     string    `json:"username"`
	PasswordHash string    `json:"-"`
	CreatedAt    time.Time `json:"-"`
}

type UserSession struct {
	ID        int64
	UserID    int64
	TokenHash []byte
	ExpiresAt time.Time
	CreatedAt time.Time
}

// Good is a catalogue item. Prices are always stored in kopecks.
type Good struct {
	ID          int64             `json:"id"`
	Name        string            `json:"name"`
	Description string            `json:"description"`
	Price       int64             `json:"price"`
	Category    string            `json:"category"`
	Color       string            `json:"color"`
	Rating      float64           `json:"rating"`
	IsNew       bool              `json:"isNew"`
	IsHit       bool              `json:"isHit"`
	Popularity  int               `json:"popularity"`
	ReleasedAt  time.Time         `json:"releasedAt"`
	ImageURL    string            `json:"imageUrl"`
	Specs       map[string]string `json:"specs"`
}

type GoodFilter struct {
	Categories []string
	Colors     []string
	PriceMin   *int64
	PriceMax   *int64
	Sort       string
	Order      string
	Page       int
	PageSize   int
}

type GoodPage struct {
	Items    []Good `json:"items"`
	Total    int    `json:"total"`
	Page     int    `json:"page"`
	PageSize int    `json:"pageSize"`
	Pages    int    `json:"pages"`
}

type Facets struct {
	Categories []string `json:"categories"`
	Colors     []string `json:"colors"`
	PriceMin   int64    `json:"priceMin"`
	PriceMax   int64    `json:"priceMax"`
}

type Showcase struct {
	Hits []Good `json:"hits"`
	New  []Good `json:"new"`
}

type OrderItem struct {
	GoodID    int64  `json:"goodId"`
	Name      string `json:"name"`
	ImageURL  string `json:"imageUrl"`
	Price     int64  `json:"price"`
	Quantity  int    `json:"quantity"`
	LineTotal int64  `json:"lineTotal"`
}

type Order struct {
	ID             int64       `json:"-"`
	Number         int64       `json:"number"`
	CreatedAt      time.Time   `json:"createdAt"`
	Phone          string      `json:"phone"`
	Email          string      `json:"email,omitempty"`
	Delivery       string      `json:"delivery"`
	Address        string      `json:"address,omitempty"`
	Payment        string      `json:"payment"`
	Packaging      bool        `json:"packaging"`
	Total          int64       `json:"total"`
	ItemCount      int         `json:"itemCount"`
	Items          []OrderItem `json:"items"`
	IdempotencyKey string      `json:"-"`
}

type CreateOrderItem struct {
	GoodID   int64 `json:"goodId"`
	Quantity int   `json:"quantity"`
}

type CreateOrder struct {
	Items          []CreateOrderItem `json:"items"`
	Phone          string            `json:"phone"`
	Email          string            `json:"email"`
	Delivery       string            `json:"delivery"`
	Address        string            `json:"address"`
	Payment        string            `json:"payment"`
	Packaging      bool              `json:"packaging"`
	IdempotencyKey string            `json:"-"`
}
