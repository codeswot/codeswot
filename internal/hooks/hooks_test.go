package hooks

import (
	"testing"

	"github.com/pocketbase/pocketbase/tests"
)

func TestRegisterAppliesSettingsOnEveryBoot(t *testing.T) {
	app, err := tests.NewTestApp(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	defer app.Cleanup()

	Register(app, r2Config())
	if err := app.Bootstrap(); err != nil {
		t.Fatal(err)
	}

	if err := app.ReloadSettings(); err != nil {
		t.Fatal(err)
	}
	settings := app.Settings()
	if !settings.S3.Enabled || settings.Meta.AppURL != "https://api.codeswot.dev" || !settings.RateLimits.Enabled {
		t.Errorf("settings not persisted: s3=%v url=%q rateLimits=%v",
			settings.S3.Enabled, settings.Meta.AppURL, settings.RateLimits.Enabled)
	}
}
