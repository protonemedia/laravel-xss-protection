---
title: Introduction
description: Laravel XSS Protection is middleware for Laravel PHP, Laravel Rust, and Laravel Go that removes cross-site scripting (XSS) from request input and strips template echoes from it.
---

# Introduction

Laravel XSS Protection is middleware that protects your application against cross-site scripting (XSS). It sanitizes request input with the cleaning rules of the [voku/anti-xss](https://github.com/voku/anti-xss) package, and it strips [template echoes](/configuration/template-echoes) such as <code v-pre>{{ $name }}</code> as well. The package was inspired by the [Security Core](https://github.com/GrahamCampbell/Security-Core) package.

::: warning Laravel Rust and Laravel Go Support Is in Beta
Laravel Rust and Laravel Go support is in beta, like the frameworks themselves. Its API and behavior may change in any 0.x release, so you should pin an exact version and test your application before you upgrade. [Read more about the beta](/requirements#beta).
:::

The package supports Laravel PHP, Laravel Rust, and Laravel Go, and every backend cleans input with the rules of voku/anti-xss. The package offers:

- [Middleware](/usage/middleware) for a single route or for every request
- [Callbacks and key lists](/usage/skipping) to skip requests and keys
- [File upload handling](/configuration/file-uploads), with uploads allowed by default
- [Template echoes](/configuration/template-echoes), which are stripped from input
- Malicious input that becomes `null`, or input that [only loses its malicious part](/configuration/replacing-malicious-input)
- [Terminating the request](/configuration/terminating-the-request) with a `403` instead
- An [event](/configuration/events) whenever malicious input is found
- [Extra evil attributes and tags](/configuration/anti-xss-options), and a replacement string for the cleaner

## Quick Example

Add the middleware to the route that handles a form, in `routes/web.php` on Laravel PHP, `src/routes/web.rs` on Laravel Rust, or `routes/web.go` on Laravel Go. With the default settings, posting a `bio` field of `hey <script>alert('laravel')</script>` to any of these routes returns `{"bio":null}`:

::: code-group

```php [Laravel PHP]
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use ProtoneMedia\LaravelXssProtection\Middleware\XssCleanInput;

Route::post('/account', function (Request $request) {
    return ['bio' => $request->input('bio')];
})->middleware(XssCleanInput::class);
```

```rust [Laravel Rust]
use laravel::prelude::*;
use xss_protection::XssCleanInput;

#[laravel::input]
#[validate(anyone)]
#[derive(serde::Serialize)]
struct Account {
    bio: Option<String>,
}

pub fn routes(route: &mut Router) {
    route.post("/account", create_account).middleware(XssCleanInput::new());
}

async fn create_account(Valid(account): Valid<Account>) -> Json<Account> {
    Json(account)
}
```

```go [Laravel Go]
package routes

import (
	xssprotection "github.com/protonemedia/laravel-go-xss-protection"
	"go.laravel.com/config"
	"go.laravel.com/routing"
	"go.laravel.com/web"
)

type account struct {
	Bio *string `json:"bio"`
}

func Web(route *routing.Router, cfg *config.Config) {
	route.Post("/account", func(r *web.Request) *web.Response {
		form, err := r.Bind[account]()
		if err != nil {
			return web.Fail(err)
		}

		return web.JSON(form)
	}).Middleware(xssprotection.CleanInput{})
}
```

:::

Benign text such as `Tom & Jerry` or `5 > 3` comes back exactly as it was.

## Why Use It

Blade's <code v-pre>{{ }}</code> echoes, MiniJinja's HTML views, Go's `html/template`, and text interpolation in Vue and React escape values by default, and your output should stay escaped for where it goes. Cleaning input adds a layer for the places that don't escape, such as `{!! !!}`, `Html::raw`, `template.HTML`, `v-html`, and `dangerouslySetInnerHTML`, and for data you reuse in emails and exports. Nothing is cleaned until you register the middleware.

Continue with the [requirements](/requirements) and the [installation](/installation). The [Laravel PHP, Rust, and Go](/laravel-php-rust-and-go) page lists how the three frameworks differ.
