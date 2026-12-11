package security

import (
	"sync"
	"time"
)

type loginEntry struct {
	count int
	reset time.Time
}

// LoginLimiter is an in-memory fixed-window limiter. It is intentionally
// small: the application is a single-user training project and runs one API
// instance. In a horizontally scaled deployment it should be replaced by a
// shared limiter.
type LoginLimiter struct {
	mu      sync.Mutex
	entries map[string]loginEntry
	limit   int
	window  time.Duration
	now     func() time.Time
}

func NewLoginLimiter(limit int, window time.Duration) *LoginLimiter {
	return &LoginLimiter{entries: make(map[string]loginEntry), limit: limit, window: window, now: time.Now}
}

func (l *LoginLimiter) Allow(key string) bool {
	l.mu.Lock()
	defer l.mu.Unlock()
	now := l.now()
	if len(l.entries) > 10000 {
		for k, e := range l.entries {
			if now.After(e.reset) {
				delete(l.entries, k)
			}
		}
	}
	e, ok := l.entries[key]
	if !ok || now.After(e.reset) {
		l.entries[key] = loginEntry{count: 1, reset: now.Add(l.window)}
		return true
	}
	if e.count >= l.limit {
		return false
	}
	e.count++
	l.entries[key] = e
	return true
}

func (l *LoginLimiter) Reset(key string) {
	l.mu.Lock()
	delete(l.entries, key)
	l.mu.Unlock()
}
