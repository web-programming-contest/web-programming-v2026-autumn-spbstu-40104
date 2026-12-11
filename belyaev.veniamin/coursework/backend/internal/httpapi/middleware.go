package httpapi

import (
	"crypto/subtle"
	"log/slog"
	"net/http"
	"runtime/debug"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"

	"gadgethub/backend/internal/config"
	"gadgethub/backend/internal/domain"
	"gadgethub/backend/internal/security"
	"gadgethub/backend/internal/service"
	"gadgethub/backend/internal/store"
)

const (
	sessionCookie = "gh_session"
	csrfCookie    = "gh_csrf"
	csrfHeader    = "X-CSRF-Token"
)

func requestIDMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		id, err := security.NewToken(12)
		if err != nil || id == "" {
			id = strconv.FormatInt(time.Now().UnixNano(), 36)
		}
		c.Set("requestID", id)
		c.Header("X-Request-ID", id)
		c.Next()
	}
}

func loggingMiddleware(log *slog.Logger) gin.HandlerFunc {
	return func(c *gin.Context) {
		start := time.Now()
		c.Next()
		attrs := []any{
			"method", c.Request.Method,
			"path", c.Request.URL.Path,
			"status", c.Writer.Status(),
			"duration_ms", time.Since(start).Milliseconds(),
			"request_id", requestID(c),
		}
		if ip := c.ClientIP(); ip != "" {
			attrs = append(attrs, "client_ip", ip)
		}
		switch {
		case c.Writer.Status() >= 500:
			log.Error("http request", attrs...)
		case c.Writer.Status() >= 400:
			log.Warn("http request", attrs...)
		default:
			log.Info("http request", attrs...)
		}
	}
}

func recoveryMiddleware(log *slog.Logger) gin.HandlerFunc {
	return func(c *gin.Context) {
		defer func() {
			if recovered := recover(); recovered != nil {
				log.Error("panic recovered", "request_id", requestID(c), "panic", recovered, "stack", string(debug.Stack()))
				writeError(c, http.StatusInternalServerError, "internal_error", "Внутренняя ошибка сервера", nil)
			}
		}()
		c.Next()
	}
}

func securityHeaders(cfg config.Config) gin.HandlerFunc {
	return func(c *gin.Context) {
		h := c.Writer.Header()
		h.Set("X-Content-Type-Options", "nosniff")
		h.Set("X-Frame-Options", "DENY")
		h.Set("Referrer-Policy", "strict-origin-when-cross-origin")
		h.Set("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
		h.Set("Cross-Origin-Opener-Policy", "same-origin")
		h.Set("Cache-Control", "no-store")
		c.Next()
	}
}

func bodyLimit(maxBytes int64) gin.HandlerFunc {
	return func(c *gin.Context) {
		if c.Request.Body != nil {
			c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, maxBytes)
		}
		c.Next()
	}
}

func (a *API) csrfGuard() gin.HandlerFunc {
	return func(c *gin.Context) {
		switch c.Request.Method {
		case http.MethodGet, http.MethodHead, http.MethodOptions:
			c.Next()
			return
		}
		cookie, err := c.Cookie(csrfCookie)
		header := c.GetHeader(csrfHeader)
		if err != nil || cookie == "" || header == "" ||
			subtle.ConstantTimeCompare([]byte(cookie), []byte(header)) != 1 {
			writeError(c, http.StatusForbidden, "csrf_invalid", "Недействительный CSRF-токен. Обновите страницу.", nil)
			return
		}
		c.Next()
	}
}

func (a *API) requireSession() gin.HandlerFunc {
	return func(c *gin.Context) {
		token, err := c.Cookie(sessionCookie)
		if err != nil || token == "" {
			writeError(c, http.StatusUnauthorized, "unauthorized", "Требуется авторизация", nil)
			return
		}
		user, err := a.auth.SessionUser(c.Request.Context(), token)
		if err != nil {
			if err == store.ErrNotFound || err == service.ErrInvalidCredentials {
				a.clearSessionCookie(c)
				writeError(c, http.StatusUnauthorized, "unauthorized", "Сессия истекла. Войдите снова.", nil)
				return
			}
			writeError(c, http.StatusInternalServerError, "internal_error", "Внутренняя ошибка сервера", nil)
			return
		}
		c.Set("user", user)
		c.Set("sessionToken", token)
		c.Next()
	}
}

func (a *API) setSessionCookie(c *gin.Context, token string) {
	maxAge := int(a.cfg.SessionTTL.Seconds())
	http.SetCookie(c.Writer, &http.Cookie{
		Name:     sessionCookie,
		Value:    token,
		Path:     "/",
		MaxAge:   maxAge,
		HttpOnly: true,
		Secure:   a.cfg.CookieSecure,
		SameSite: http.SameSiteLaxMode,
	})
}

func (a *API) clearSessionCookie(c *gin.Context) {
	http.SetCookie(c.Writer, &http.Cookie{
		Name: sessionCookie, Value: "", Path: "/", MaxAge: -1,
		HttpOnly: true, Secure: a.cfg.CookieSecure, SameSite: http.SameSiteLaxMode,
	})
}

func (a *API) setCSRFCookie(c *gin.Context, token string) {
	http.SetCookie(c.Writer, &http.Cookie{
		Name:     csrfCookie,
		Value:    token,
		Path:     "/",
		MaxAge:   2 * 60 * 60,
		HttpOnly: false,
		Secure:   a.cfg.CookieSecure,
		SameSite: http.SameSiteLaxMode,
	})
}

func currentUser(c *gin.Context) domain.User {
	v, _ := c.Get("user")
	u, _ := v.(domain.User)
	return u
}

func wantsJSON(c *gin.Context) bool {
	return strings.HasPrefix(c.Request.URL.Path, "/api/")
}
