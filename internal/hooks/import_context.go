package hooks

import "context"

type skipGreetingKey struct{}

func WithoutGreeting(ctx context.Context) context.Context {
	return context.WithValue(ctx, skipGreetingKey{}, true)
}

func greetingSkipped(ctx context.Context) bool {
	skip, _ := ctx.Value(skipGreetingKey{}).(bool)
	return skip
}
