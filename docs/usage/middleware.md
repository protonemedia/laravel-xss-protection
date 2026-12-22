---
title: Middleware
description: Add the XssCleanInput middleware to the routes that handle forms, or register it for every request, in Laravel PHP, Laravel Rust, or Laravel Go.
---

# Middleware

## Registering the Middleware

The `XssCleanInput` middleware cleans the input of every request it runs on. You may attach it to a single route, or register it for every request your application receives.

### Route Middleware

You may use the `XssCleanInput` middleware in the route that handles the form submission:

::: code-group

```php [Laravel PHP]
use App\Http\Controllers\CreateAccountController;
use Illuminate\Support\Facades\Route;
use ProtoneMedia\LaravelXssProtection\Middleware\XssCleanInput;

Route::post('/account', CreateAccountController::class)->middleware(XssCleanInput::class);
```

```rust [Laravel Rust]
// src/routes/web.rs
use laravel::routing::Router;
use xss_protection::XssCleanInput;

use crate::http::accounts;

pub fn routes(route: &mut Router) {
    route.post("/account", accounts::store).middleware(XssCleanInput::new());
}
```

```go [Laravel Go]
package routes

import (
	xssprotection "github.com/protonemedia/laravel-go-xss-protection"
	"go.laravel.com/config"
	"go.laravel.com/routing"

	"app/handlers/accounts"
)

func Web(route *routing.Router, cfg *config.Config) {
	route.Post("/account", accounts.Store).Middleware(xssprotection.CleanInput{})
}
```

:::

The PHP route assumes an invokable `CreateAccountController`. The Rust route assumes a `store` handler in `src/http/accounts.rs`, with `pub mod accounts;` in `src/http/mod.rs`. The Go route assumes a `Store` handler in the `handlers/accounts` package. Laravel Rust attaches middleware by value, so `XssCleanInput::new()` is also where you [skip keys](/usage/skipping) or override an [option](/installation#options-for-one-registration) for this route. Laravel Go attaches middleware by value too, so the fields of `xssprotection.CleanInput` hold those settings.

### Global Middleware

An application with many forms may register the middleware for every request instead. On Laravel PHP, append it in `bootstrap/app.php`. On Laravel Rust, append it in `src/app.rs`. On Laravel Go, append it to the `web` and `api` groups in the `Middleware` option of `bootstrap/app.go`:

::: code-group

```php [Laravel PHP]
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Middleware;
use ProtoneMedia\LaravelXssProtection\Middleware\XssCleanInput;

return Application::configure(basePath: dirname(__DIR__))
    ->withMiddleware(function (Middleware $middleware) {
        $middleware->append(XssCleanInput::class);
    })
    ->create();
```

```rust [Laravel Rust]
// src/app.rs
use laravel::Application;
use xss_protection::XssCleanInput;

Application::configure().with_middleware(|middleware, _| {
    middleware.append(XssCleanInput::new());
})
```

```go [Laravel Go]
# package bootstrap
#
# import (
# 	xssprotection "github.com/protonemedia/laravel-go-xss-protection"
# 	laravel "go.laravel.com"
# 	"go.laravel.com/config"
# )
#
// bootstrap/app.go
func Options() laravel.Options {
	return laravel.Options{
		Middleware: func(m *laravel.Middleware, cfg *config.Config) {
			m.Web.Append(xssprotection.CleanInput{})
			m.API.Append(xssprotection.CleanInput{})
		},
		// ...
	}
}
```

:::

An application with an `app/Http/Kernel.php` file appends the middleware class to its `$middleware` array instead.

On Laravel Rust, you may also add the middleware to the `web` or `api` group with `middleware.web(|web| { web.append(XssCleanInput::new()); })`. Your `with_middleware` callback runs after every package's, so you may replace an existing global or group registration with one that's configured differently:

```rust
// src/app.rs
use laravel::Application;
use xss_protection::XssCleanInput;

Application::configure().with_middleware(|middleware, _| {
    middleware.replace(XssCleanInput::except(["bio"]));
})
```

To take the registration out instead, call `middleware.remove::<XssCleanInput>()` in the same callback.

On Laravel Go, the `web` and `api` groups run after Laravel matches a route, so the middleware reads the body under the route's own `Limits`, and a [route's own registration](#combining-registrations) replaces the group's. You may also append it to `m.Global`, which runs before Laravel matches a route, also for requests that match no route. The `Middleware` option runs after every package's, so `m.Replace` swaps an existing registration for one that's configured differently, and `m.Remove(xssprotection.CleanInput{})` takes it out:

```go
# package bootstrap
#
# import (
# 	xssprotection "github.com/protonemedia/laravel-go-xss-protection"
# 	laravel "go.laravel.com"
# 	"go.laravel.com/config"
# )
#
// bootstrap/app.go
func Options() laravel.Options {
	return laravel.Options{
		Middleware: func(m *laravel.Middleware, cfg *config.Config) {
			m.Replace(xssprotection.CleanInput{Except: []string{"bio"}})
		},
		// ...
	}
}
```

### Combining Registrations {#combining-registrations}

A route may need other settings than the rest of the application, such as a field that holds code, or a stricter response to malicious input. On Laravel PHP and Laravel Rust, a registration on the route runs after a global or group registration, on input that one already cleaned. So the route's registration can't keep a field that the earlier one replaced, and it doesn't see the XSS that the earlier one removed.

On Laravel PHP, register the middleware only on the routes that need it, or give the route a subclass with its own `$exceptKeys` instead of the global registration.

On Laravel Rust, register the middleware in the `web` or `api` group, and exclude the group's registration from a route with `without_middleware` before you add the route's own. The route's registration doesn't inherit the group's settings, so give it every setting the route needs:

```rust
// src/routes/web.rs
use laravel::routing::Router;
use xss_protection::XssCleanInput;

# async fn store() {}
pub fn routes(route: &mut Router) {
    route
        .post("/snippets", store)
        .without_middleware::<XssCleanInput>()
        .middleware(XssCleanInput::except(["code"]));
}
```

On Laravel Go, the registration closest to the handler replaces the others of the route: a registration on the route replaces the one of its router, and both replace the one of the `web` or `api` group. Give the route's registration every setting the route needs, because it doesn't inherit the group's:

```go
package routes

import (
	xssprotection "github.com/protonemedia/laravel-go-xss-protection"
	"go.laravel.com/config"
	"go.laravel.com/routing"

	"app/handlers/snippets"
)

func Web(route *routing.Router, cfg *config.Config) {
	route.Post("/snippets", snippets.Store).Middleware(xssprotection.CleanInput{
		Except: []string{"code"},
	})
}
```

On both frameworks, a global registration runs before Laravel matches a route, so a route can't exclude it or replace it. It cleans the input first, and the middleware logs a warning the first time a route's own registration runs after it, once per route. Register the middleware in the groups when some routes need settings of their own.

## What the Middleware Cleans

The middleware cleans every string in the input, including strings in arrays and nested objects. Booleans, numbers, and `null` are left alone. On Laravel PHP and Laravel Go, a JSON body that's a list or a single value is cleaned too, and its items have the keys `0`, `1`, and so on, so the title of the first item is `0.title`. On Laravel Rust, the input must be an object, such as a form or a JSON object, so a JSON body that's a list or a single value isn't cleaned.

A string that holds XSS becomes `null`. The middleware also strips [template echoes](/configuration/template-echoes) and removes control characters, such as NUL or its encoded form `%00`. Any of these changes makes the whole field `null`. To keep the cleaned string instead, turn off [complete replacement](/configuration/replacing-malicious-input).

On Laravel PHP, the password fields are cleaned like any other field. On Laravel Rust and Laravel Go, the top-level `password`, `password_confirmation`, and `current_password` fields are left alone. A nested field such as `account.password` is cleaned on both. The [skipping](/usage/skipping) page shows how to leave other fields alone.

::: warning Text that looks like a tag
The cleaner treats a `<` followed by a letter, and some other characters, as the start of a tag. Text such as `a<b`, `Option<&str>`, `a < b & c`, or `<?php` counts as XSS on every framework, and becomes `null`. Plain text such as `a < b`, `5 > 3`, and `Tom & Jerry` is left alone. You may [skip](/usage/skipping) fields that hold code or similar text.
:::

### Reading the Body

On Laravel PHP, the middleware cleans the query string and the form or JSON input before it passes the request on.

On Laravel Rust, the middleware cleans the input as it's read, as the framework's `TrimStrings` middleware does. Input that's already loaded is cleaned right away, and the query string and body are cleaned once they're read. The middleware reads the body before your handler only to [terminate the request](/configuration/terminating-the-request), [dispatch the event](/configuration/events), run a [`skip_key_when`](/usage/skipping#skipping-keys) callback, or [look for uploads](/configuration/file-uploads) that aren't allowed. A global middleware that reads the body does so under the global body limits, before a route's own `LimitUploads` or `LimitBody` middleware applies.

On Laravel Go, the middleware works the same way, with the request's `Transform` method that the framework's `TrimStrings` middleware uses. It reads the body early in the same four cases. In the `web` or `api` group, or on a route, it then reads the body under the route's `Limits`. Registered in `m.Global`, it reads the body under the default request limits, before a route's own `Limits` apply. The input that `r.Bind`, `r.Validate`, `r.Query`, and `r.JSON` return is cleaned. The raw body, which `r.Body` reads, stays as the client sent it.
