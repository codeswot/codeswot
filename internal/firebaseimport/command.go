package firebaseimport

import (
	"errors"
	"fmt"
	"os"

	"github.com/pocketbase/pocketbase/core"
	"github.com/spf13/cobra"
)

func Command(app core.App) *cobra.Command {
	var project, apiKey string
	command := &cobra.Command{
		Use:   "import-firebase",
		Short: "Copy the portfolio content from the old Firebase project into this backend",
		RunE: func(command *cobra.Command, _ []string) error {
			if project == "" || apiKey == "" {
				return errors.New("set --project and --api-key (or FIREBASE_PROJECT_ID and FIREBASE_API_KEY)")
			}
			if err := app.RunAllMigrations(); err != nil {
				return fmt.Errorf("prepare database: %w", err)
			}
			summary, err := NewImporter(app, NewFirestore(project, apiKey)).Run(command.Context())
			fmt.Fprintf(command.OutOrStdout(), "imported %s\n", summary)
			return err
		},
	}
	command.Flags().StringVar(&project, "project", os.Getenv("FIREBASE_PROJECT_ID"), "Firebase project id")
	command.Flags().StringVar(&apiKey, "api-key", os.Getenv("FIREBASE_API_KEY"), "Firebase web API key")
	return command
}
