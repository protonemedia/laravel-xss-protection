---
title: Skipping Requests and Keys
description: Exclude requests and input keys from XSS cleaning with callbacks, or list the keys to leave alone, in Laravel PHP, Laravel Rust, and Laravel Go.
---

# Skipping Requests and Keys

## Skipping Requests

A global middleware runs on every request, including the ones that should keep their input as it is. You may exclude requests with a callback that receives the request. On Laravel PHP, pass it to the static `skipWhen` method in `AppServiceProvider::boot`. On Laravel Rust, pass it to the `skip_when` method of the registration. On Laravel Go, set the middleware's `SkipWhen` field:

::: code-group

```php [Laravel PHP]
use Illuminate\Http\Request;
use ProtoneMedia\LaravelXssProtection\Middleware\XssCleanInput;

XssCleanInput::skipWhen(function (Request $request) {
    return $request->is('admin/*');
});
```

```rust [Laravel Rust]
// src/app.rs
use laravel::Application;
use xss_protection::XssCleanInput;

Application::configure().with_middleware(|middleware, _| {
    middleware.append(XssCleanInput::new().skip_when(|request| request.resembles("admin/*")));
})
```

```go [Laravel Go]
# package bootstrap
#
# import (
# 	xssprotection "github.com/protonemedia/laravel-go-xss-protection"
# 	laravel "go.laravel.com"
# 	"go.laravel.com/config"
# 	"go.laravel.com/web"
# )
#
// bootstrap/app.go
func Options() laravel.Options {
	return laravel.Options{
		Middleware: func(m *laravel.Middleware, cfg *config.Config) {
			m.Web.Append(xssprotection.CleanInput{
				SkipWhen: func(r *web.Request) bool {
					return r.Is("admin/*")
				},
			})
		},
		// ...
	}
}
```

:::

The PHP callback applies to every `XssCleanInput` in the application. The Rust and Go callbacks apply to the registration they're given to. All three match a path such as `/admin/users`.

## Skipping Keys

Keys use "dot" notation for nested input, such as `address.line_1`, or `tags.0` for the first item of `tags[]`. You may skip keys with a callback, or list them.

### Password Fields

On Laravel PHP, the password fields are cleaned like any other field. To leave them alone, exclude their keys with the static `skipKeyWhen` method, which receives the key, the value, and the request. On Laravel Rust and Laravel Go, the top-level `password`, `password_confirmation`, and `current_password` fields are already left alone. A nested field such as `account.password` is cleaned on every framework unless you skip it.

::: code-group

```php [Laravel PHP]
use Illuminate\Http\Request;
use ProtoneMedia\LaravelXssProtection\Middleware\XssCleanInput;

XssCleanInput::skipKeyWhen(function (string $key, $value, Request $request) {
    return in_array($key, [
        'current_password',
        'password',
        'password_confirmation',
    ], true);
});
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
		},
		// ...
	}
}
```

:::

### Skipping Keys by Callback {#skipping-keys-by-callback}

To decide per key, pass a callback that receives the key, the value, and the request. For example, this callback leaves every field whose key ends in `_html` alone:

::: code-group

```php [Laravel PHP]
use Illuminate\Http\Request;
use ProtoneMedia\LaravelXssProtection\Middleware\XssCleanInput;

XssCleanInput::skipKeyWhen(function (string $key, $value, Request $request) {
    return str_ends_with($key, '_html');
});
```

```rust [Laravel Rust]
// src/app.rs
use laravel::Application;
use xss_protection::XssCleanInput;

Application::configure().with_middleware(|middleware, _| {
    middleware.append(XssCleanInput::new().skip_key_when(|key, _value, _request| key.ends_with("_html")));
})
```

```go [Laravel Go]
# package bootstrap
#
# import (
# 	"strings"
#
# 	xssprotection "github.com/protonemedia/laravel-go-xss-protection"
# 	laravel "go.laravel.com"
# 	"go.laravel.com/config"
# 	"go.laravel.com/web"
# )
#
// bootstrap/app.go
func Options() laravel.Options {
	return laravel.Options{
		Middleware: func(m *laravel.Middleware, cfg *config.Config) {
			m.Web.Append(xssprotection.CleanInput{
				SkipKeyWhen: func(key string, value any, r *web.Request) bool {
					return strings.HasSuffix(key, "_html")
				},
			})
		},
		// ...
	}
}
```

:::

On Laravel Rust, the callback receives the value as a `serde_json::Value`. On Laravel Go, it receives the value as an `any`, such as a `string` or a `float64`. On both, a file that the [upload check](/configuration/file-uploads) finds has the value `null` or `nil`. The callback needs every value before your handler runs, so the middleware reads the request's body first.

### Listing Keys

You don't need a callback for a fixed set of keys. On Laravel PHP, extend the middleware and list the keys in its `$exceptKeys` property. On Laravel Rust, pass them to the `except` constructor, as you would to the framework's `TrimStrings::except`. On Laravel Go, list them in the middleware's `Except` field, as you would in the framework's `middleware.TrimStrings`:

::: code-group

```php [Laravel PHP]
namespace App\Http\Middleware;

use ProtoneMedia\LaravelXssProtection\Middleware\XssCleanInput;

class CleanInput extends XssCleanInput
{
    protected $exceptKeys = [
        'bio',
        'post.body',
    ];
}
```

```rust [Laravel Rust]
// src/routes/web.rs
use laravel::routing::Router;
use xss_protection::XssCleanInput;

use crate::http::accounts;

pub fn routes(route: &mut Router) {
    route.post("/account", accounts::store).middleware(XssCleanInput::except(["bio", "post.body"]));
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
	route.Post("/account", accounts.Store).Middleware(xssprotection.CleanInput{
		Except: []string{"bio", "post.body"},
	})
}
```

:::

On Laravel PHP, register the `App\Http\Middleware\CleanInput` class wherever you'd register `XssCleanInput`. On Laravel Rust, `XssCleanInput::except` returns the middleware itself, so you may register it on a route or globally. On a route in a group that already runs the middleware, exclude the group's registration with `without_middleware::<XssCleanInput>()`, as [combining registrations](/usage/middleware#combining-registrations) shows. On Laravel Go, `xssprotection.CleanInput` with its `Except` field is the middleware too, and on a route it [replaces](/usage/middleware#combining-registrations) the registration of the route's group, so give it the group's other settings as well. A key in the list must match the full dot-notation key, so `post` doesn't skip `post.body`.
