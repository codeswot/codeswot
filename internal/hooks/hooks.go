package hooks

import "github.com/pocketbase/pocketbase/core"

func Register(app core.App, config Config) {
	bindSettings(app, config)
	bindGreeting(app)
	bindVisitorEmailBlock(app)
}
