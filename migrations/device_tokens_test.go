package migrations_test

import (
	"net/http"
	"strings"
	"testing"

	"github.com/pocketbase/pocketbase/tests"
)

func TestDeviceTokensCollectionIsOwnerOnly(t *testing.T) {
	f := newFixture(t)
	defer f.app.Cleanup()

	if _, err := f.app.FindCollectionByNameOrId("device_tokens"); err != nil {
		t.Fatalf("expected device_tokens collection: %v", err)
	}

	f.run(t, tests.ApiScenario{
		Name:            "visitors cannot list device tokens",
		Method:          http.MethodGet,
		URL:             "/api/collections/device_tokens/records",
		Headers:         auth(f.aliceToken),
		ExpectedStatus:  http.StatusForbidden,
		ExpectedContent: []string{`"data":{}`},
	})
	f.run(t, tests.ApiScenario{
		Name:            "visitors cannot register device tokens",
		Method:          http.MethodPost,
		URL:             "/api/collections/device_tokens/records",
		Headers:         auth(f.aliceToken),
		Body:            strings.NewReader(`{"token":"tok-1","platform":"android"}`),
		ExpectedStatus:  http.StatusForbidden,
		ExpectedContent: []string{`"data":{}`},
	})
}
