package hooks

import (
	"github.com/pocketbase/pocketbase/apis"
	"github.com/pocketbase/pocketbase/core"
)

const visitorsCollection = "visitors"

var errVisitorEmailDisabled = apis.NewForbiddenError("Visitor accounts cannot receive email.", nil)

func bindVisitorEmailBlock(app core.App) {
	app.OnRecordRequestPasswordResetRequest(visitorsCollection).BindFunc(
		func(*core.RecordRequestPasswordResetRequestEvent) error { return errVisitorEmailDisabled },
	)
	app.OnRecordRequestVerificationRequest(visitorsCollection).BindFunc(
		func(*core.RecordRequestVerificationRequestEvent) error { return errVisitorEmailDisabled },
	)
	app.OnRecordRequestEmailChangeRequest(visitorsCollection).BindFunc(
		func(*core.RecordRequestEmailChangeRequestEvent) error { return errVisitorEmailDisabled },
	)
}
