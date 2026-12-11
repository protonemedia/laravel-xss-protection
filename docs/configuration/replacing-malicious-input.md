---
title: Replacing Malicious Input
description: Replace malicious input with null, or remove only its malicious part, in Laravel PHP, Laravel Rust, and Laravel Go.
---

# Replacing Malicious Input

## Removing Only the Malicious Part {#removing-only-the-malicious-part}

By default, the middleware transforms malicious input to `null`. You may configure the middleware to only transform the malicious part by setting the `middleware.completely_replace_malicious_input` configuration key on Laravel PHP, the `completely_replace_malicious_input` option on Laravel Rust, or the `CompletelyReplaceMaliciousInput` field on Laravel Go, to `false`. That way, an input string like `hey <script>alert('laravel')</script>` will be transformed to `hey ` with its trailing space, instead of `null`:

::: code-group

```php [Laravel PHP]
// config/xss-protection.php

return [
    // ...

    'middleware' => [
        'allow_file_uploads' => true,

        'allow_blade_echoes' => false,

        'completely_replace_malicious_input' => false,

        'terminate_request_on_malicious_input' => false,

        'dispatch_event_on_malicious_input' => false,
    ],

    // ...
];
```

```rust [Laravel Rust]
// src/app.rs
use laravel::Application;
use xss_protection::XssProtection;

Application::configure().with_config(|config, _| {
    config.section_mut::<XssProtection>().completely_replace_malicious_input = false;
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
				cfg.CompletelyReplaceMaliciousInput = false
			}),
		},
		// ...
	}
}
```

:::

On Laravel Rust, you may also set the `XSS_PROTECTION_COMPLETELY_REPLACE_MALICIOUS_INPUT` environment variable to `false`, or change the option for a single registration with `XssCleanInput::new().completely_replace_malicious_input(false)`. On Laravel Go, the same environment variable applies, and the middleware's `Configure` field changes the option for a single registration.

## Validating Replaced Input {#validating-replaced-input}

The middleware runs before your validation, so a field it replaced with `null` reaches your rules as missing. A required field that held XSS therefore fails with the usual "required" message, such as "The body field is required.":

::: code-group

```php [Laravel PHP]
// app/Http/Controllers/CommentController.php, where $request is the incoming request...
$request->validate([
    'body' => 'required',
]);
```

```rust [Laravel Rust]
// src/http/handlers/comments.rs
use laravel::prelude::*;

#[laravel::input]
#[validate(anyone)]
pub struct StoreComment {
    #[validate(required)]
    pub body: String,
}
```

```go [Laravel Go]
package comments

import (
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
)

type StoreComment struct {
	Body string `json:"body"`
}

func (f *StoreComment) Rules() validation.Rules {
	return validation.For(f, rule.Field(&f.Body, rule.Required))
}
```

:::

To give the user a clearer outcome, you may remove only the malicious part as described above, so the field keeps its clean text. You may also [terminate the request](/configuration/terminating-the-request) with a `403` response instead.

## The Cleaned String {#the-cleaned-string}

The cleaner decodes URL escapes and HTML entities before it cleans. For example, `%3Cb%3Ehi%3C/b%3E<script>x</script>` becomes `<b>hi</b>`. To choose what takes the place of the removed parts, set a [replacement string](/configuration/anti-xss-options).
