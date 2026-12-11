---
title: File Uploads
description: Allow or disallow file uploads in requests that pass through the XSS protection middleware, in Laravel PHP, Laravel Rust, and Laravel Go.
---

# File Uploads

## Disallowing Uploads {#disallowing-uploads}

By default, the middleware allows file uploads. However, you may disallow file uploads by setting the `middleware.allow_file_uploads` configuration key on Laravel PHP, the `allow_file_uploads` option on Laravel Rust, or the `AllowFileUploads` field on Laravel Go, to `false`:

::: code-group

```php [Laravel PHP]
// config/xss-protection.php

return [
    // ...

    'middleware' => [
        'allow_file_uploads' => false,

        'allow_blade_echoes' => false,

        'completely_replace_malicious_input' => true,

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
    config.section_mut::<XssProtection>().allow_file_uploads = false;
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
				cfg.AllowFileUploads = false
			}),
		},
		// ...
	}
}
```

:::

On Laravel Rust, you may also set the `XSS_PROTECTION_ALLOW_FILE_UPLOADS` environment variable to `false`, or disallow uploads for a single registration with `XssCleanInput::new().allow_file_uploads(false)`. On Laravel Go, the same environment variable applies, and the middleware's `Configure` field changes the option for a single registration.

## What Happens to an Upload {#what-happens-to-an-upload}

The frameworks keep uploads in different places, so the option covers different files on each.

### On Laravel PHP {#on-laravel-php}

The middleware turns an `UploadedFile` in the input it cleans into `null`, and records its key. Laravel keeps ordinary multipart uploads in a separate file bag, which the middleware doesn't clean, so your controller still receives them. To refuse those uploads, validate the request in your application.

### On Laravel Rust and Laravel Go {#on-laravel-rust}

<a id="on-laravel-go"></a>

On both, the middleware looks for files in the multipart body before your handler runs. On Laravel Rust, register it before any middleware that reads multipart input. A request with a file is rejected with a `403 Forbidden` response and the message "File uploads are not allowed.", even when [terminating the request](/configuration/terminating-the-request) is off. A request that is terminated because it also holds XSS gets the message "Malicious input found." instead. A file whose key you [skip](/usage/skipping) is allowed. With the [event](/configuration/events) enabled, it lists the rejected keys. A form with only text fields goes through, and so does a file input that the user left empty.

On Laravel Rust, the check reads at most 16 MiB of the multipart body, boundaries included, which matches the default of the framework's `LimitUploads` middleware. A larger body gets a `413 Content Too Large` response, even on a route whose `LimitUploads` middleware allows more. The framework's own limits may reject a request first.

On Laravel Go, the check reads the multipart body with the framework's own parser, so the route's request limits apply: by default 16 MiB and 20 files, and a larger form gets a `413` response. Registered in `m.Global`, the middleware reads the body before a route's own `Limits` apply, so the default limits hold for every route.
