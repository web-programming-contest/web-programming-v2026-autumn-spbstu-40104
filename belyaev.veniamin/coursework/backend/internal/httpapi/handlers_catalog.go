package httpapi

import (
	"errors"
	"net/http"

	"github.com/gin-gonic/gin"

	"gadgethub/backend/internal/domain"
	"gadgethub/backend/internal/service"
	"gadgethub/backend/internal/store"
)

func (a *API) showcase(c *gin.Context) {
	showcase, err := a.store.Showcase(c.Request.Context())
	if err != nil {
		a.log.Error("load showcase", "error", err, "request_id", requestID(c))
		writeError(c, http.StatusInternalServerError, "internal_error", "Не удалось загрузить товары", nil)
		return
	}
	c.JSON(http.StatusOK, showcase)
}

func (a *API) listGoods(c *gin.Context) {
	categories, ok := queryValues(c, "category")
	if !ok {
		return
	}
	colors, ok := queryValues(c, "color")
	if !ok {
		return
	}
	priceMin, ok := queryInt64(c, "price_min")
	if !ok {
		return
	}
	priceMax, ok := queryInt64(c, "price_max")
	if !ok {
		return
	}
	if priceMin != nil && priceMax != nil && *priceMin > *priceMax {
		writeError(c, http.StatusBadRequest, "invalid_query", "Минимальная цена больше максимальной", map[string]string{"price": "Проверьте диапазон цен"})
		return
	}
	page, ok := queryInt(c, "page", 1, 1, 100000)
	if !ok {
		return
	}
	pageSize, ok := queryInt(c, "page_size", 9, 1, 100)
	if !ok {
		return
	}
	sortBy := c.Query("sort")
	switch sortBy {
	case "", "new", "popularity", "price":
	default:
		writeError(c, http.StatusBadRequest, "invalid_query", "Некорректный тип сортировки", nil)
		return
	}
	order := c.Query("order")
	switch order {
	case "", "asc", "desc":
	default:
		writeError(c, http.StatusBadRequest, "invalid_query", "Некорректное направление сортировки", nil)
		return
	}

	result, err := a.store.ListGoods(c.Request.Context(), domain.GoodFilter{
		Categories: categories, Colors: colors, PriceMin: priceMin, PriceMax: priceMax,
		Sort: sortBy, Order: order, Page: page, PageSize: pageSize,
	})
	if err != nil {
		a.log.Error("list goods", "error", err, "request_id", requestID(c))
		writeError(c, http.StatusInternalServerError, "internal_error", "Не удалось загрузить каталог", nil)
		return
	}
	c.JSON(http.StatusOK, result)
}

func (a *API) getGood(c *gin.Context) {
	id, err := service.ParseID(c.Param("id"))
	if err != nil {
		writeError(c, http.StatusBadRequest, "invalid_id", "Некорректный идентификатор товара", nil)
		return
	}
	good, err := a.store.GetGood(c.Request.Context(), id)
	if errors.Is(err, store.ErrNotFound) {
		writeError(c, http.StatusNotFound, "not_found", "Товар не найден", nil)
		return
	}
	if err != nil {
		a.log.Error("get good", "error", err, "id", id, "request_id", requestID(c))
		writeError(c, http.StatusInternalServerError, "internal_error", "Не удалось загрузить товар", nil)
		return
	}
	c.JSON(http.StatusOK, good)
}

func (a *API) facets(c *gin.Context) {
	facets, err := a.store.Facets(c.Request.Context())
	if err != nil {
		a.log.Error("load facets", "error", err, "request_id", requestID(c))
		writeError(c, http.StatusInternalServerError, "internal_error", "Не удалось загрузить фильтры", nil)
		return
	}
	c.JSON(http.StatusOK, facets)
}
