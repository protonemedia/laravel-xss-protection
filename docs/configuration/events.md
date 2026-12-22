---
title: Events
description: Dispatch an event with the sanitized keys and input whenever the XSS protection middleware finds malicious input, in Laravel PHP, Laravel Rust, and Laravel Go.
---

# Events

## Dispatching the Event {#dispatching-the-event}

You may configure the middleware to dispatch a `MaliciousInputFound` event whenever malicious input has been found, by setting the `middleware.dispatch_event_on_malicious_input` configuration key on Laravel PHP, the `dispatch_event_on_malicious_input` option on Laravel Rust, or the `DispatchEventOnMaliciousInput` field on Laravel Go, to `true`:

::: code-group

```php [Laravel PHP]
// config/xss-protection.php

return [
    // ...

    'middleware' => [
        'allow_file_uploads' => true,

        'allow_blade_echoes' => false,

        'completely_replace_malicious_input' => true,

        'terminate_request_on_malicious_input' => false,

        'dispatch_event_on_malicious_input' => true,
    ],

    // ...
];
```

```rust [Laravel Rust]
// src/app.rs
use laravel::Application;
use xss_protection::XssProtection;

Application::configure().with_config(|config, _| {
    config.section_mut::<XssProtection>().dispatch_event_on_malicious_input = true;
})
```

```go [Laravel Go]
# package bootstrap
#
# import (
# 	xssprotection "github.com/protonemedia/laravel-go-xss-protection"
# 	laravel "go.laravel.com"
# )
#
// bootstrap/app.go
func Options() laravel.Options {
	return laravel.Options{
		Packages: []laravel.Package{
			xssprotection.New(func(cfg *xssprotection.Config) {
				cfg.DispatchEventOnMaliciousInput = true
			}),
		},
		// ...
	}
}
```

:::

On Laravel Rust, you may also set the `XSS_PROTECTION_DISPATCH_EVENT_ON_MALICIOUS_INPUT` environment variable to `true`, or dispatch the event for a single registration with `XssCleanInput::new().dispatch_event_on_malicious_input(true)`. On Laravel Go, the same environment variable applies, and the middleware's `Configure` field changes the option for a single registration.

The middleware dispatches the event after cleaning the input and before your controller or handler runs. On Laravel Rust and Laravel Go, the middleware therefore reads the request's body before your handler does.

## Listening for the Event {#listening-for-the-event}

The event names the fields that changed. You may listen for it like any other event:

::: code-group

```php [Laravel PHP]
use Illuminate\Support\Facades\Event;
use ProtoneMedia\LaravelXssProtection\Events\MaliciousInputFound;

Event::listen(function (MaliciousInputFound $event) {
    $event->sanitizedKeys;
    $event->originalRequest;
    $event->sanitizedRequest;
});
```

```rust [Laravel Rust]
// src/app.rs
use laravel::Application;
use laravel::event::Event;
use xss_protection::MaliciousInputFound;

Application::configure().with_events(|events, _| {
    events.listen(async |event: Event<MaliciousInputFound>| {
        let _keys = &event.sanitized_keys;
        let _original = &event.original_input;
        let _sanitized = &event.sanitized_input;
    });
})
```

```go [Laravel Go]
package listeners

import (
	"context"
	"log/slog"

	xssprotection "github.com/protonemedia/laravel-go-xss-protection"
	laravel "go.laravel.com"
)

var All = []laravel.Listener{
	laravel.Listen(ReportAttack),
}

func ReportAttack(ctx context.Context, e xssprotection.MaliciousInputFound) error {
	slog.WarnContext(ctx, "Malicious input found.", "keys", e.SanitizedKeys, "path", e.Path)

	return nil
}
```

:::

These listeners run as the event is dispatched. On Laravel Rust, the event is queueable, so a named listener marked `#[listener(queued)]` may run on the queue instead. On Laravel Go, register a queued listener with `laravel.ListenQueued`. Its function builds a job from the event, and the queue stores the job's fields as JSON, so copy the values the work needs out of the event:

```go
package listeners

import (
	"context"
	"log/slog"

	xssprotection "github.com/protonemedia/laravel-go-xss-protection"
	laravel "go.laravel.com"
)

var All = []laravel.Listener{
	laravel.ListenQueued(QueueAttackReport),
}

type ReportAttack struct {
	Keys []string
	Path string
	IP   string
}

func QueueAttackReport(e xssprotection.MaliciousInputFound) ReportAttack {
	return ReportAttack{Keys: e.SanitizedKeys, Path: e.Path, IP: e.IP}
}

func (j ReportAttack) Handle(ctx context.Context) error {
	slog.WarnContext(ctx, "Malicious input found.", "keys", j.Keys, "path", j.Path, "ip", j.IP)

	return nil
}
```

Copy the input maps into the job only when the work needs them, because they hold the password fields as the request sent them.

### What the Event Holds {#what-the-event-holds}

On Laravel PHP, the event holds a clone of the request taken before cleaning, and the request the middleware passes on. The clone may share a JSON body that Laravel already decoded, so it doesn't always hold the original JSON.

On Laravel Rust, the event holds the input before and after cleaning, without files, and details of the request. The input combines the query string and the body, and a body field wins over a query parameter with the same top-level key. The middleware reads the query string on its own, so for nested query arrays its snapshot may differ from the query your handler reads.

| Field | Type | Holds |
| --- | --- | --- |
| `sanitized_keys` | `Vec<String>` | The dot-notation keys of the changed fields and the [rejected uploads](/configuration/file-uploads) |
| `original_input` | `Map<String, Value>` | The input before cleaning |
| `sanitized_input` | `Map<String, Value>` | The input after cleaning |
| `method` | `String` | The request method, such as `POST` |
| `path` | `String` | The request path, such as `/comments` |
| `ip` | `IpAddr` | The client's IP address, or `0.0.0.0` when it's unknown |

On Laravel Go, the event holds the same input and request details, in the fields `SanitizedKeys`, `OriginalInput`, `SanitizedInput`, `Method`, `Path`, and `IP`. The input maps are `map[string]any`, the IP address is a `string`, and the sanitized keys are sorted, because Go's maps have no order. A JSON body that's a list or a single value sits in the input maps under the keys `0`, `1`, and so on.

Both input maps hold the password fields as the request sent them. The event's `Debug` output prints the top-level `password`, `password_confirmation`, and `current_password` values as `[redacted]`, so logging the event with `{:?}` keeps them out of your logs. On Laravel Go, the event's `String` and `LogValue` methods do the same for `fmt` and `log/slog`.

## Testing the Event

To assert that the event was dispatched, fake events and send a request with malicious input. Every example assumes a `POST /comments` route behind the middleware, with the event enabled. On Laravel PHP, the test is a Pest feature test that uses your application's test case. On Laravel Rust, it's an integration test in `tests/`, and `#[laravel::test]` boots your application with its routes through the skeleton's `app::testing::create` function. On Laravel Go, it's a test in `tests/feature` that builds your application with the skeleton's `tests.New` function and fakes events with `eventtest.New`:

::: code-group

```php [Laravel PHP]
use Illuminate\Support\Facades\Event;
use ProtoneMedia\LaravelXssProtection\Events\MaliciousInputFound;

it('reports malicious comments', function () {
    Event::fake();

    $this->post('/comments', ['body' => "hey <script>alert('laravel')</script>"]);

    Event::assertDispatched(fn (MaliciousInputFound $event) => $event->sanitizedKeys === ['body']);
});
```

```rust [Laravel Rust]
use laravel::event;
use laravel::testing::prelude::*;
use xss_protection::MaliciousInputFound;

#[laravel::test]
async fn malicious_comments_are_reported(app: Application) {
    let events = event::fake();

    app.post("/comments")
        .form([("body", "hey <script>alert('laravel')</script>")])
        .await;

    events.assert_dispatched_where::<MaliciousInputFound>(|event| event.sanitized_keys == ["body"]);
}
```

```go [Laravel Go]
package feature_test

import (
	"net/url"
	"slices"
	"testing"

	xssprotection "github.com/protonemedia/laravel-go-xss-protection"
	"go.laravel.com/eventtest"

	"app/tests"
)

func TestMaliciousCommentsAreReported(t *testing.T) {
	client := tests.New(t)
	dispatched := eventtest.New(client)

	client.Post("/comments", url.Values{"body": {"hey <script>alert('laravel')</script>"}})

	dispatched.AssertDispatched(func(e xssprotection.MaliciousInputFound) bool {
		return slices.Equal(e.SanitizedKeys, []string{"body"})
	})
}
```

:::
