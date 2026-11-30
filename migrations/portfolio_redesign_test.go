package migrations_test

import "testing"

func TestPortfolioRedesignFieldsExist(t *testing.T) {
	f := newFixture(t)
	defer f.app.Cleanup()

	want := map[string][]string{
		"projects": {"featured", "kicker", "pitch", "problem", "built", "role", "year", "team", "industries", "diagram"},
		"profile":  {"headline", "tagline", "aboutHeadline", "location"},
	}
	for name, fields := range want {
		collection, err := f.app.FindCollectionByNameOrId(name)
		if err != nil {
			t.Fatalf("find %s: %v", name, err)
		}
		for _, field := range fields {
			if collection.Fields.GetByName(field) == nil {
				t.Errorf("expected %s.%s field to exist", name, field)
			}
		}
	}
}
