package config

import (
	"errors"
	"fmt"
	"net"
	"net/url"
	"os"
	"strconv"
	"strings"
	"time"
)

type Config struct {
	HTTPAddr       string
	TrustedProxies []string
	CookieSecure   bool
	SessionTTL     time.Duration
	LoginLimit     int
	LogLevel       string

	DB         DB
	MigratorDB DB

	SeedUsername  string
	SeedPassword  string
	MigrationsDir string
	SeedFile      string
}

type DB struct {
	Host     string
	Port     string
	Name     string
	User     string
	Password string
	SSLMode  string
}

func (d DB) DSN() string {
	u := &url.URL{
		Scheme: "postgres",
		User:   url.UserPassword(d.User, d.Password),
		Host:   net.JoinHostPort(d.Host, d.Port),
		Path:   "/" + d.Name,
	}
	q := u.Query()
	q.Set("sslmode", d.SSLMode)
	q.Set("connect_timeout", "5")
	u.RawQuery = q.Encode()
	return u.String()
}

func Load() (Config, error) {
	cfg := Config{
		HTTPAddr:       env("HTTP_ADDR", ":8080"),
		TrustedProxies: split(env("TRUSTED_PROXIES", "127.0.0.1,::1,10.0.0.0/8,172.16.0.0/12,192.168.0.0/16")),
		CookieSecure:   envBool("COOKIE_SECURE", true),
		SessionTTL:     envDuration("SESSION_TTL", 12*time.Hour),
		LoginLimit:     envInt("LOGIN_RATE_LIMIT", 8),
		LogLevel:       env("LOG_LEVEL", "info"),
		DB: DB{
			Host:     env("DB_HOST", "127.0.0.1"),
			Port:     env("DB_PORT", "5432"),
			Name:     env("DB_NAME", "gadgethub"),
			User:     env("DB_USER", "gadgethub_app"),
			Password: env("DB_PASSWORD", ""),
			SSLMode:  env("DB_SSLMODE", "disable"),
		},
		MigratorDB: DB{
			Host:     env("DB_HOST", "127.0.0.1"),
			Port:     env("DB_PORT", "5432"),
			Name:     env("DB_NAME", "gadgethub"),
			User:     env("DB_MIGRATOR_USER", "gadgethub_migrator"),
			Password: env("DB_MIGRATOR_PASSWORD", ""),
			SSLMode:  env("DB_SSLMODE", "disable"),
		},
		SeedUsername:  env("SEED_USERNAME", "demo"),
		SeedPassword:  env("SEED_PASSWORD", ""),
		MigrationsDir: env("MIGRATIONS_DIR", "migrations"),
		SeedFile:      env("SEED_FILE", "seed/goods.json"),
	}
	if cfg.DB.Password == "" {
		return Config{}, errors.New("DB_PASSWORD is required")
	}
	if cfg.SessionTTL <= 0 || cfg.SessionTTL > 7*24*time.Hour {
		return Config{}, errors.New("SESSION_TTL must be between 1s and 168h")
	}
	if cfg.LoginLimit < 1 {
		return Config{}, errors.New("LOGIN_RATE_LIMIT must be positive")
	}
	return cfg, nil
}

func env(name, fallback string) string {
	if v, ok := os.LookupEnv(name); ok && v != "" {
		return v
	}
	return fallback
}

func envBool(name string, fallback bool) bool {
	v := os.Getenv(name)
	if v == "" {
		return fallback
	}
	b, err := strconv.ParseBool(v)
	if err != nil {
		return fallback
	}
	return b
}

func envInt(name string, fallback int) int {
	v, err := strconv.Atoi(os.Getenv(name))
	if err != nil {
		return fallback
	}
	return v
}

func envDuration(name string, fallback time.Duration) time.Duration {
	v := os.Getenv(name)
	if v == "" {
		return fallback
	}
	d, err := time.ParseDuration(v)
	if err != nil {
		return fallback
	}
	return d
}

func split(v string) []string {
	parts := strings.Split(v, ",")
	out := make([]string, 0, len(parts))
	for _, p := range parts {
		if p = strings.TrimSpace(p); p != "" {
			out = append(out, p)
		}
	}
	return out
}

func (c Config) ValidateSeed() error {
	if c.MigratorDB.Password == "" {
		return errors.New("DB_MIGRATOR_PASSWORD is required")
	}
	if c.SeedUsername == "" || c.SeedPassword == "" {
		return errors.New("SEED_USERNAME and SEED_PASSWORD are required")
	}
	return nil
}

func (c Config) String() string {
	return fmt.Sprintf("addr=%s db=%s@%s:%s/%s sslmode=%s", c.HTTPAddr, c.DB.User, c.DB.Host, c.DB.Port, c.DB.Name, c.DB.SSLMode)
}

func (c Config) ValidateMigrator() error {
	if c.MigratorDB.Password == "" {
		return errors.New("DB_MIGRATOR_PASSWORD is required")
	}
	return nil
}
