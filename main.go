package main

import (
	"log"

	"github.com/pocketbase/pocketbase"
	"github.com/pocketbase/pocketbase/plugins/migratecmd"

	"github.com/codeswot/codeswot/internal/calls"
	"github.com/codeswot/codeswot/internal/firebaseimport"
	"github.com/codeswot/codeswot/internal/hooks"
	"github.com/codeswot/codeswot/internal/mail"
	"github.com/codeswot/codeswot/internal/push"
	_ "github.com/codeswot/codeswot/migrations"
)

func main() {
	app := pocketbase.New()
	migratecmd.MustRegister(app, app.RootCmd, migratecmd.Config{Automigrate: false})
	hooks.Register(app, hooks.ConfigFromEnv())
	calls.Bind(app, calls.NewSFU(calls.ConfigFromEnv()))
	push.Bind(app, push.NewClient(push.ConfigFromEnv()))
	mail.Bind(app, mail.ConfigFromEnv())
	app.RootCmd.AddCommand(firebaseimport.Command(app))

	if err := app.Start(); err != nil {
		log.Fatal(err)
	}
}
