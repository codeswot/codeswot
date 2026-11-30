package migrations

import (
	"fmt"

	"github.com/pocketbase/pocketbase/core"
	m "github.com/pocketbase/pocketbase/migrations"
)

func init() {
	m.Register(addPortfolioRedesign, removePortfolioRedesign)
}

func addPortfolioRedesign(app core.App) error {
	if err := ensureFields(app, "projects",
		&core.BoolField{Name: "featured"},
		&core.TextField{Name: "kicker", Max: 120},
		&core.TextField{Name: "pitch", Max: 300},
		&core.TextField{Name: "problem", Max: 2000},
		&core.TextField{Name: "built", Max: 3000},
		&core.TextField{Name: "role", Max: 120},
		&core.TextField{Name: "year", Max: 120},
		&core.TextField{Name: "team", Max: 120},
		&core.JSONField{Name: "industries", MaxSize: 2000},
		&core.TextField{Name: "diagram", Max: 60},
	); err != nil {
		return err
	}
	return ensureFields(app, "profile",
		&core.TextField{Name: "headline", Max: 120},
		&core.TextField{Name: "tagline", Max: 200},
		&core.TextField{Name: "aboutHeadline", Max: 300},
		&core.TextField{Name: "location", Max: 120},
	)
}

func removePortfolioRedesign(app core.App) error {
	if err := removeFields(app, "profile", "headline", "tagline", "aboutHeadline", "location"); err != nil {
		return err
	}
	return removeFields(app, "projects", "featured", "kicker", "pitch", "problem", "built",
		"role", "year", "team", "industries", "diagram")
}

// ensureFields adds each field to the collection unless one with the same name exists.
func ensureFields(app core.App, collection string, fields ...core.Field) error {
	c, err := findCollection(app, collection)
	if err != nil {
		return err
	}
	changed := false
	for _, f := range fields {
		if c.Fields.GetByName(f.GetName()) == nil {
			c.Fields.Add(f)
			changed = true
		}
	}
	if !changed {
		return nil
	}
	if err := app.Save(c); err != nil {
		return fmt.Errorf("save %s: %w", collection, err)
	}
	return nil
}

func removeFields(app core.App, collection string, names ...string) error {
	c, err := findCollection(app, collection)
	if err != nil {
		return nil
	}
	changed := false
	for _, n := range names {
		if c.Fields.GetByName(n) != nil {
			c.Fields.RemoveByName(n)
			changed = true
		}
	}
	if !changed {
		return nil
	}
	if err := app.Save(c); err != nil {
		return fmt.Errorf("revert %s: %w", collection, err)
	}
	return nil
}
