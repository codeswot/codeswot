package migrations

import (
	"github.com/pocketbase/pocketbase/core"
	m "github.com/pocketbase/pocketbase/migrations"
)

func init() {
	m.Register(createDeviceTokens, dropDeviceTokens)
}

func createDeviceTokens(app core.App) error {
	collection := core.NewBaseCollection("device_tokens")
	collection.Fields.Add(
		&core.TextField{Name: "token", Required: true, Max: 512},
		&core.SelectField{Name: "platform", Required: true, Values: []string{"android", "ios", "macos"}, MaxSelect: 1},
		&core.TextField{Name: "deviceName", Max: 120},
	)
	addTimestamps(collection)
	collection.AddIndex("idx_device_tokens_token", true, "token", "")
	return app.Save(collection)
}

func dropDeviceTokens(app core.App) error {
	collection, err := app.FindCollectionByNameOrId("device_tokens")
	if err != nil {
		return err
	}
	return app.Delete(collection)
}
