package hooks

import "testing"

func TestGreetingPicksFromTheFullList(t *testing.T) {
	cases := []struct {
		name  string
		index int
		want  string
	}{
		{name: "first", index: 0, want: "Hello 👋 How may I be of help?"},
		{name: "last", index: len(greetings) - 1, want: "Hello there! How can I be of service?"},
	}
	for _, testCase := range cases {
		t.Run(testCase.name, func(t *testing.T) {
			got := Greeting(func(count int) int {
				if count != len(greetings) {
					t.Errorf("picked from %d greetings, want %d", count, len(greetings))
				}
				return testCase.index
			})
			if got != testCase.want {
				t.Errorf("got %q, want %q", got, testCase.want)
			}
		})
	}
}
