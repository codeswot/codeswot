package push

import (
	"context"
	"encoding/base64"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"

	"golang.org/x/oauth2"
)

func TestConfigFromEnvSupportsBase64AndRawJSON(t *testing.T) {
	raw := `{"project_id":"codeswot-test","client_email":"bot@codeswot.iam.gserviceaccount.com"}`
	t.Setenv("FIREBASE_SERVICE_ACCOUNT_JSON", "")
	t.Setenv("FIREBASE_SERVICE_ACCOUNT_BASE64", base64.StdEncoding.EncodeToString([]byte(raw)))

	cfg := ConfigFromEnv()
	if !cfg.Enabled() || cfg.ProjectID != "codeswot-test" {
		t.Fatalf("expected enabled config with project_id codeswot-test, got %+v", cfg)
	}

	t.Setenv("FIREBASE_SERVICE_ACCOUNT_JSON", raw)
	t.Setenv("FIREBASE_SERVICE_ACCOUNT_BASE64", "")
	cfgRaw := ConfigFromEnv()
	if !cfgRaw.Enabled() || cfgRaw.ProjectID != "codeswot-test" {
		t.Fatalf("expected raw json config enabled, got %+v", cfgRaw)
	}
}

func TestClientSendBuildsHighPriorityCallPayloadAndDetectsUnregisteredToken(t *testing.T) {
	var captured map[string]any
	var authHeader string
	status := http.StatusOK
	body := `{"name":"projects/codeswot/messages/1"}`

	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		authHeader = r.Header.Get("Authorization")
		if err := json.NewDecoder(r.Body).Decode(&captured); err != nil {
			t.Fatalf("decode body: %v", err)
		}
		w.WriteHeader(status)
		_, _ = w.Write([]byte(body))
	}))
	defer server.Close()

	client := NewClientWithTokenSource(
		Config{ProjectID: "codeswot", BaseURL: server.URL},
		oauth2.StaticTokenSource(&oauth2.Token{AccessToken: "test-token"}),
		server.Client(),
	)

	err := client.Send(context.Background(), Notification{
		Token:        "c1234567890abcdef12345",
		Title:        "Incoming voice call",
		Body:         "Visitor abcdef is calling",
		Channel:      "calls",
		HighPriority: true,
		TTLSeconds:   60,
		Data:         map[string]string{"type": "call", "callId": "c1", "chatId": "abcdef"},
	})
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if authHeader != "Bearer test-token" {
		t.Fatalf("expected Bearer test-token, got %q", authHeader)
	}

	msg := captured["message"].(map[string]any)
	if msg["fid"] != "c1234567890abcdef12345" {
		t.Fatalf("unexpected fid: %v", msg["fid"])
	}
	if _, hasToken := msg["token"]; hasToken {
		t.Fatalf("expected fid-targeted message not to set token: %v", msg)
	}
	android := msg["android"].(map[string]any)
	if android["ttl"] != "60s" || android["priority"] != "HIGH" {
		t.Fatalf("unexpected android payload: %v", android)
	}
	apns := msg["apns"].(map[string]any)
	aps := apns["payload"].(map[string]any)["aps"].(map[string]any)
	if aps["interruption-level"] != "time-sensitive" {
		t.Fatalf("expected time-sensitive interruption-level, got %v", aps)
	}

	if err := client.Send(context.Background(), Notification{Token: "bk3RNwTe3H0:APA91bLegacyToken", Title: "Hi", Body: "Legacy"}); err != nil {
		t.Fatalf("unexpected legacy token error: %v", err)
	}
	legacyMsg := captured["message"].(map[string]any)
	if legacyMsg["token"] != "bk3RNwTe3H0:APA91bLegacyToken" {
		t.Fatalf("unexpected legacy token: %v", legacyMsg["token"])
	}
	if _, hasFid := legacyMsg["fid"]; hasFid {
		t.Fatalf("expected token-targeted message not to set fid: %v", legacyMsg)
	}

	status = http.StatusNotFound
	body = `{"error":{"status":"NOT_FOUND","details":[{"errorCode":"UNREGISTERED"}]}}`
	err = client.Send(context.Background(), Notification{Token: "stale-token", Title: "Hi", Body: "Test"})
	if !errors.Is(err, ErrInvalidToken) {
		t.Fatalf("expected ErrInvalidToken, got %v", err)
	}
}
