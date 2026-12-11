---
title: Terminating the Request
description: Reject requests that hold malicious input with a 403 response in Laravel PHP, Laravel Rust, and Laravel Go.
---

# Terminating the Request

## Rejecting Malicious Requests {#rejecting-malicious-requests}

Instead of passing on cleaned input, you may configure the middleware to reject the request whenever a field changes. You may do this by setting the `middleware.terminate_request_on_malicious_input` configuration key on Laravel PHP, the `terminate_request_on_malicious_input` option on Laravel Rust, or the `TerminateRequestOnMaliciousInput` field on Laravel Go, to `true`:

::: code-group

```php [Laravel PHP]
// config/xss-protection.php

return [
    // ...

    'middleware' => [
        'allow_file_uploads' => true,

        'allow_blade_echoes' => false,

        'completely_replace_malicious_input' => true,

        'terminate_request_on_malicious_input' => true,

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
    config.section_mut::<XssProtection>().terminate_request_on_malicious_input = true;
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
				cfg.TerminateRequestOnMaliciousInput = true
			}),
		},
		// ...
	}
}
```

:::

On Laravel Rust, you may also set the `XSS_PROTECTION_TERMINATE_REQUEST_ON_MALICIOUS_INPUT` environment variable to `true`, or terminate requests for a single registration with `XssCleanInput::new().terminate_request_on_malicious_input(true)`. On Laravel Go, the same environment variable applies, and the middleware's `Configure` field changes the option for a single registration.

## The Response {#the-response}

Every framework responds with `403 Forbidden` and the message "Malicious input found.". On Laravel Rust and Laravel Go, a request rejected only for its [uploads](/configuration/file-uploads#on-laravel-rust) gets the message "File uploads are not allowed." instead. Laravel PHP throws an `HttpException`. Laravel Rust and Laravel Go render their usual HTML or JSON error response.

The middleware cleans the input before it rejects the request. With [the event](/configuration/events) enabled, it dispatches the event first, so you may reject the request and still report it.
