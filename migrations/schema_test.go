package migrations

import (
	"testing"

	"github.com/pocketbase/pocketbase/tests"
)

func TestEveryListedCollectionIsCreatedUnderItsName(t *testing.T) {
	app, err := tests.NewTestApp(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	defer app.Cleanup()

	for _, entry := range collectionsInCreationOrder {
		if _, err := app.FindCollectionByNameOrId(entry.name); err != nil {
			t.Errorf("collection %q listed but not created: %v", entry.name, err)
		}
	}
}

func TestSchemaCanBeDroppedAndRecreated(t *testing.T) {
	app, err := tests.NewTestApp(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	defer app.Cleanup()

	if err := dropSchema(app); err != nil {
		t.Fatalf("drop: %v", err)
	}
	if err := createSchema(app); err != nil {
		t.Fatalf("recreate: %v", err)
	}
}
