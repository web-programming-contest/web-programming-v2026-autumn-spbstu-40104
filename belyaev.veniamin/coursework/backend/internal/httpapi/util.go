package httpapi

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

func contextWithTimeout(c *gin.Context, d time.Duration) (context.Context, context.CancelFunc) {
	return context.WithTimeout(c.Request.Context(), d)
}

func bindJSON(c *gin.Context, dst any) bool {
	decoder := json.NewDecoder(c.Request.Body)
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(dst); err != nil {
		if errors.Is(err, io.EOF) {
			writeError(c, http.StatusBadRequest, "invalid_json", "Тело запроса пустое", nil)
			return false
		}
		writeError(c, http.StatusBadRequest, "invalid_json", "Некорректный JSON в запросе", nil)
		return false
	}
	if err := decoder.Decode(&struct{}{}); !errors.Is(err, io.EOF) {
		writeError(c, http.StatusBadRequest, "invalid_json", "В запросе должен быть один JSON-объект", nil)
		return false
	}
	return true
}

func queryInt(c *gin.Context, name string, fallback int, min, max int) (int, bool) {
	raw := strings.TrimSpace(c.Query(name))
	if raw == "" {
		return fallback, true
	}
	v, err := strconv.Atoi(raw)
	if err != nil || v < min || v > max {
		writeError(c, http.StatusBadRequest, "invalid_query", "Некорректное значение параметра "+name, map[string]string{name: "Некорректное значение"})
		return 0, false
	}
	return v, true
}

func queryInt64(c *gin.Context, name string) (*int64, bool) {
	raw := strings.TrimSpace(c.Query(name))
	if raw == "" {
		return nil, true
	}
	v, err := strconv.ParseInt(raw, 10, 64)
	if err != nil || v < 0 {
		writeError(c, http.StatusBadRequest, "invalid_query", "Некорректное значение параметра "+name, map[string]string{name: "Ожидается неотрицательное целое число"})
		return nil, false
	}
	return &v, true
}

func queryValues(c *gin.Context, name string) ([]string, bool) {
	raw := c.QueryArray(name)
	if len(raw) == 0 {
		return nil, true
	}
	if len(raw) > 20 {
		writeError(c, http.StatusBadRequest, "invalid_query", "Слишком много значений фильтра", map[string]string{name: "Не более 20 значений"})
		return nil, false
	}
	seen := make(map[string]struct{}, len(raw))
	values := make([]string, 0, len(raw))
	for _, value := range raw {
		value = strings.TrimSpace(value)
		if value == "" {
			continue
		}
		if len(value) > 80 {
			writeError(c, http.StatusBadRequest, "invalid_query", "Слишком длинное значение фильтра", nil)
			return nil, false
		}
		if _, ok := seen[value]; ok {
			continue
		}
		seen[value] = struct{}{}
		values = append(values, value)
	}
	return values, true
}
