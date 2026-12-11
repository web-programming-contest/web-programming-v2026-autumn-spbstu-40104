package httpapi

import (
	"errors"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"

	"gadgethub/backend/internal/security"
	"gadgethub/backend/internal/service"
	"gadgethub/backend/internal/store"
)

type loginRequest struct {
	Username string `json:"username"`
	Password string `json:"password"`
}

type userPayload struct {
	ID       int64  `json:"id"`
	Username string `json:"username"`
}

func (a *API) csrf(c *gin.Context) {
	token, err := security.NewToken(32)
	if err != nil {
		writeError(c, http.StatusInternalServerError, "internal_error", "Не удалось выдать CSRF-токен", nil)
		return
	}
	a.setCSRFCookie(c, token)
	c.JSON(http.StatusOK, gin.H{"token": token})
}

func (a *API) login(c *gin.Context) {
	var req loginRequest
	if !bindJSON(c, &req) {
		return
	}
	fields := make(map[string]string)
	req.Username = strings.TrimSpace(req.Username)
	if req.Username == "" {
		fields["username"] = "Заполните обязательное поле"
	} else if len(req.Username) > 64 {
		fields["username"] = "Слишком длинное имя пользователя"
	}
	if req.Password == "" {
		fields["password"] = "Заполните обязательное поле"
	} else if len(req.Password) > 512 {
		fields["password"] = "Слишком длинный пароль"
	}
	if len(fields) > 0 {
		writeError(c, http.StatusBadRequest, "validation_failed", "Проверьте заполнение полей", fields)
		return
	}

	user, token, _, err := a.auth.Login(c.Request.Context(), req.Username, req.Password, c.ClientIP())
	switch {
	case errors.Is(err, service.ErrRateLimited):
		c.Header("Retry-After", "60")
		writeError(c, http.StatusTooManyRequests, "rate_limited", "Слишком много попыток входа. Попробуйте позже.", nil)
		return
	case errors.Is(err, service.ErrInvalidCredentials):
		writeError(c, http.StatusUnauthorized, "invalid_credentials",
			"Такого пользователя нет, возможно неправильный логин или пароль — проверьте данные", nil)
		return
	case err != nil:
		a.log.Error("login failed", "error", err, "request_id", requestID(c))
		writeError(c, http.StatusInternalServerError, "internal_error", "Не удалось выполнить вход", nil)
		return
	}

	if oldToken, cookieErr := c.Cookie(sessionCookie); cookieErr == nil && oldToken != "" {
		_ = a.auth.Logout(c.Request.Context(), oldToken)
	}
	a.setSessionCookie(c, token)
	c.JSON(http.StatusOK, gin.H{"user": userPayload{ID: user.ID, Username: user.Username}})
}

func (a *API) logout(c *gin.Context) {
	token, _ := c.Cookie(sessionCookie)
	if err := a.auth.Logout(c.Request.Context(), token); err != nil && !errors.Is(err, store.ErrNotFound) {
		a.log.Error("logout failed", "error", err, "request_id", requestID(c))
		writeError(c, http.StatusInternalServerError, "internal_error", "Не удалось завершить сессию", nil)
		return
	}
	a.clearSessionCookie(c)
	c.Status(http.StatusNoContent)
}

func (a *API) me(c *gin.Context) {
	user := currentUser(c)
	c.JSON(http.StatusOK, gin.H{"user": userPayload{ID: user.ID, Username: user.Username}})
}
