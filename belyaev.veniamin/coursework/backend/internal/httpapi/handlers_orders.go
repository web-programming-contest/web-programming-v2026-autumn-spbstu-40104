package httpapi

import (
	"errors"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"

	"gadgethub/backend/internal/domain"
	"gadgethub/backend/internal/service"
	"gadgethub/backend/internal/store"
)

func (a *API) listOrders(c *gin.Context) {
	user := currentUser(c)
	orders, err := a.store.ListOrders(c.Request.Context(), user.ID)
	if err != nil {
		a.log.Error("list orders", "error", err, "user_id", user.ID, "request_id", requestID(c))
		writeError(c, http.StatusInternalServerError, "internal_error", "Не удалось загрузить историю заказов", nil)
		return
	}
	c.JSON(http.StatusOK, gin.H{"orders": orders})
}

func (a *API) getOrder(c *gin.Context) {
	user := currentUser(c)
	number, err := service.ParseID(c.Param("number"))
	if err != nil {
		writeError(c, http.StatusNotFound, "order_not_found", "Заказ не найден", nil)
		return
	}
	order, err := a.store.GetOrderByNumber(c.Request.Context(), user.ID, number)
	if errors.Is(err, store.ErrNotFound) {
		writeError(c, http.StatusNotFound, "order_not_found", "Заказ не найден", nil)
		return
	}
	if err != nil {
		a.log.Error("get order", "error", err, "user_id", user.ID, "number", number, "request_id", requestID(c))
		writeError(c, http.StatusInternalServerError, "internal_error", "Не удалось загрузить заказ", nil)
		return
	}
	c.JSON(http.StatusOK, gin.H{"order": order})
}

func (a *API) createOrder(c *gin.Context) {
	user := currentUser(c)
	key := strings.TrimSpace(c.GetHeader("Idempotency-Key"))
	if key == "" {
		writeError(c, http.StatusBadRequest, "missing_idempotency_key", "Не передан ключ идемпотентности", nil)
		return
	}
	var req domain.CreateOrder
	if !bindJSON(c, &req) {
		return
	}
	req.IdempotencyKey = key
	normalized, err := a.orders.Normalize(req)
	if err != nil {
		var validation *service.ValidationError
		if errors.As(err, &validation) {
			writeError(c, http.StatusBadRequest, "validation_failed", "Проверьте данные заказа", validation.Fields)
			return
		}
		writeError(c, http.StatusBadRequest, "invalid_order", "Некорректные данные заказа", nil)
		return
	}
	order, created, err := a.store.CreateOrder(c.Request.Context(), user.ID, normalized)
	if errors.Is(err, store.ErrNotFound) {
		writeError(c, http.StatusBadRequest, "invalid_cart", "Некоторые товары больше недоступны. Обновите корзину.", nil)
		return
	}
	if err != nil {
		a.log.Error("create order", "error", err, "user_id", user.ID, "request_id", requestID(c))
		writeError(c, http.StatusInternalServerError, "internal_error", "Не удалось оформить заказ. Попробуйте ещё раз.", nil)
		return
	}
	status := http.StatusOK
	if created {
		status = http.StatusCreated
	}
	c.JSON(status, gin.H{"order": order})
}
