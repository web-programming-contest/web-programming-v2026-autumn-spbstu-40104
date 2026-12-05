package httpapi

import "github.com/gin-gonic/gin"

type apiError struct {
	Code      string            `json:"code"`
	Message   string            `json:"message"`
	Fields    map[string]string `json:"fields,omitempty"`
	RequestID string            `json:"requestId,omitempty"`
}

type errorEnvelope struct {
	Error apiError `json:"error"`
}

func requestID(c *gin.Context) string {
	id, _ := c.Get("requestID")
	if s, ok := id.(string); ok {
		return s
	}
	return ""
}

func writeError(c *gin.Context, status int, code, message string, fields map[string]string) {
	c.AbortWithStatusJSON(status, errorEnvelope{Error: apiError{
		Code: code, Message: message, Fields: fields, RequestID: requestID(c),
	}})
}
