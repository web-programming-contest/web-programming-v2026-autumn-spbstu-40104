package service

import (
	"context"
	"errors"
	"strings"
	"time"

	"gadgethub/backend/internal/domain"
	"gadgethub/backend/internal/security"
	"gadgethub/backend/internal/store"
)

var (
	ErrInvalidCredentials = errors.New("invalid credentials")
	ErrRateLimited        = errors.New("rate limited")
)

type Auth struct {
	store     *store.Store
	limiter   *security.LoginLimiter
	dummyHash string
	ttl       time.Duration
}

func NewAuth(st *store.Store, limit int, ttl time.Duration) (*Auth, error) {
	dummy, err := security.HashPassword("gadget-hub-dummy-password")
	if err != nil {
		return nil, err
	}
	return &Auth{
		store:     st,
		limiter:   security.NewLoginLimiter(limit, time.Minute),
		dummyHash: dummy,
		ttl:       ttl,
	}, nil
}

func (a *Auth) Login(ctx context.Context, username, password, clientIP string) (domain.User, string, time.Time, error) {
	rateKey := strings.TrimSpace(clientIP)
	if rateKey == "" {
		rateKey = "unknown"
	}
	if !a.limiter.Allow(rateKey) {
		return domain.User{}, "", time.Time{}, ErrRateLimited
	}
	user, err := a.store.FindUserByUsername(ctx, strings.TrimSpace(username))
	if errors.Is(err, store.ErrNotFound) {
		// Perform a real Argon2id check even for an unknown user so response
		// timing does not reveal whether the account exists.
		_, _ = security.VerifyPassword(a.dummyHash, password)
		return domain.User{}, "", time.Time{}, ErrInvalidCredentials
	}
	if err != nil {
		return domain.User{}, "", time.Time{}, err
	}
	ok, err := security.VerifyPassword(user.PasswordHash, password)
	if err != nil {
		return domain.User{}, "", time.Time{}, ErrInvalidCredentials
	}
	if !ok {
		return domain.User{}, "", time.Time{}, ErrInvalidCredentials
	}
	token, err := security.NewToken(32)
	if err != nil {
		return domain.User{}, "", time.Time{}, err
	}
	expiresAt := time.Now().UTC().Add(a.ttl)
	if err := a.store.CreateSession(ctx, user.ID, security.HashToken(token), expiresAt); err != nil {
		return domain.User{}, "", time.Time{}, err
	}
	a.limiter.Reset(rateKey)
	_ = a.store.DeleteExpiredSessions(ctx)
	return user, token, expiresAt, nil
}

func (a *Auth) Logout(ctx context.Context, rawToken string) error {
	if rawToken == "" {
		return nil
	}
	return a.store.DeleteSession(ctx, security.HashToken(rawToken))
}

func (a *Auth) SessionUser(ctx context.Context, rawToken string) (domain.User, error) {
	if rawToken == "" {
		return domain.User{}, store.ErrNotFound
	}
	return a.store.UserBySession(ctx, security.HashToken(rawToken))
}
