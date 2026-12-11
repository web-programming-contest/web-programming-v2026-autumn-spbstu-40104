package httpapi

import (
	"fmt"
	"log/slog"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"

	"gadgethub/backend/internal/config"
	"gadgethub/backend/internal/service"
	"gadgethub/backend/internal/store"
)

type API struct {
	cfg    config.Config
	store  *store.Store
	auth   *service.Auth
	orders *service.Orders
	log    *slog.Logger
}

func NewRouter(cfg config.Config, st *store.Store, auth *service.Auth, orders *service.Orders, log *slog.Logger) (*gin.Engine, error) {
	gin.SetMode(gin.ReleaseMode)
	r := gin.New()
	if err := r.SetTrustedProxies(cfg.TrustedProxies); err != nil {
		return nil, fmt.Errorf("configure trusted proxies: %w", err)
	}
	r.MaxMultipartMemory = 1 << 20
	r.Use(requestIDMiddleware(), loggingMiddleware(log), recoveryMiddleware(log), securityHeaders(cfg), bodyLimit(1<<20))

	api := &API{cfg: cfg, store: st, auth: auth, orders: orders, log: log}

	r.GET("/health/live", api.live)
	r.GET("/health/ready", api.ready)

	v1 := r.Group("/api/v1")
	v1.Use(api.csrfGuard())
	v1.GET("/auth/csrf", api.csrf)
	v1.POST("/auth/login", api.login)
	v1.GET("/showcase", api.showcase)

	protected := v1.Group("")
	protected.Use(api.requireSession())
	protected.GET("/auth/me", api.me)
	protected.POST("/auth/logout", api.logout)
	protected.GET("/goods", api.listGoods)
	protected.GET("/goods/:id", api.getGood)
	protected.GET("/catalog/facets", api.facets)
	protected.GET("/orders", api.listOrders)
	protected.GET("/orders/:number", api.getOrder)
	protected.POST("/orders", api.createOrder)

	r.NoRoute(func(c *gin.Context) {
		if wantsJSON(c) {
			writeError(c, http.StatusNotFound, "not_found", "Маршрут не найден", nil)
			return
		}
		c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
	})
	return r, nil
}

func (a *API) live(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{"status": "ok"})
}

func (a *API) ready(c *gin.Context) {
	ctx, cancel := contextWithTimeout(c, 2*time.Second)
	defer cancel()
	if err := a.store.Ping(ctx); err != nil {
		c.JSON(http.StatusServiceUnavailable, gin.H{"status": "unavailable"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"status": "ready"})
}
