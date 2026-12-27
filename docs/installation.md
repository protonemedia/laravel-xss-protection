---
title: Installation
description: Install Laravel XSS Protection with Composer for Laravel PHP, with Cargo for Laravel Rust, or with go get for Laravel Go, register it, and configure it.
---

# Installation

## Installing the Package {#laravel-php}

<a id="laravel-rust"></a>
<a id="laravel-go"></a>

For Laravel PHP, install the package with Composer:

```bash
composer require protonemedia/laravel-xss-protection
```

Laravel discovers the package's service provider automatically.

For Laravel Rust, install the crate with Cargo. Its library is named `xss_protection`:

```bash
cargo add laravel-xss-protection@0.4.0-beta.1
```

::: warning Laravel Rust Support Is in Beta
Laravel Rust support is in beta, like Laravel Rust itself. Its API and behavior may change in any 0.x release, so you should pin an exact version and test your application before you upgrade. The [beta section](/requirements#beta) explains what that means.
:::

Then register the service provider in the `configure` function of your application's `src/app.rs` file:

```rust
// src/app.rs
use laravel::Application;
use laravel::foundation::ApplicationBuilder;
use xss_protection::XssProtectionServiceProvider;

pub fn configure() -> ApplicationBuilder {
    Application::configure().with_providers(|providers| {
        providers.add(XssProtectionServiceProvider);
    })
}
```

For Laravel Go, add the module with `go get`, naming the version:

```bash
go get github.com/protonemedia/laravel-go-xss-protection@v0.1.0-beta.3
```

The module works with Laravel Go 0.4 through 0.7 and Go 1.27 or higher. Then list the package in the `Options` function of your application's `bootstrap/app.go` file, and run `go mod tidy`, because `go get` lists the module as `// indirect` in `go.mod` until your code imports it:

```go
package bootstrap

import (
	xssprotection "github.com/protonemedia/laravel-go-xss-protection"
	laravel "go.laravel.com"
)

func Options() laravel.Options {
	return laravel.Options{
		Packages: []laravel.Package{xssprotection.New()},
		// ...
	}
}
```

On every framework, the service provider or package registers the package's configuration and doesn't add the middleware to any route. The [middleware](/usage/middleware) page shows how to register it. On Laravel Rust, the middleware also works without the provider, using the default configuration. Without the provider, it ignores the `XSS_PROTECTION_*` environment variables, and `section_mut::<XssProtection>()` in `with_config` panics. On Laravel Go, the middleware works without the package too, using the default configuration, and ignores the `XSS_PROTECTION_*` environment variables.

### Where the Examples Go {#where-the-examples-go}

The Rust examples in these docs show `Application::configure()` with the callback they need, such as `with_config` or `with_middleware`. Add that callback to the existing `Application::configure()` chain in your application's `src/app.rs` file. The Go examples show the part of `bootstrap/app.go` or a route file they change, such as the `Packages` option or the `Middleware` option. The PHP examples that register callbacks, such as `skipWhen` or `Event::listen`, belong in the `boot` method of your application's `AppServiceProvider`.

### Faster Debug Builds {#faster-debug-builds}

On Laravel Rust, the cleaner compiles a set of large regular expressions the first time it cleans a string, and runs them on every string it cleans. In an unoptimized debug build, the first clean takes about a second and each later one tens of milliseconds, which slows down `cargo run` and your tests. To speed up debug builds, you may optimize the regex crates in your application's `Cargo.toml`. Release builds already optimize them:

```toml
# Cargo.toml
[profile.dev.package.regex-automata]
opt-level = 3

[profile.dev.package.regex-syntax]
opt-level = 3

[profile.dev.package.fancy-regex]
opt-level = 3
```

## Configuration

Each framework keeps the configuration in one place. On Laravel PHP, it's the `config/xss-protection.php` file, which you may publish with:

```bash
php artisan vendor:publish --tag="xss-protection-config"
```

On Laravel Rust, it's the `XssProtection` section, which the service provider registers. On Laravel Go, it's the `Config` struct, which `xssprotection.New` reads from the environment and passes to your configure functions. All three hold the same options with the same defaults, except for the template tags:

::: code-group

```php [Laravel PHP]
// config/xss-protection.php

return [
    'blade_echo_tags' => [
        ['{!!', '!!}'],
        ['{{', '}}'],
        ['{{{', '}}}'],
    ],

    'middleware' => [
        'allow_file_uploads' => true,

        'allow_blade_echoes' => false,

        'completely_replace_malicious_input' => true,

        'terminate_request_on_malicious_input' => false,

        'dispatch_event_on_malicious_input' => false,
    ],

    // Additional configuration for the underlying voku/anti-xss package
    // See: https://github.com/GrahamCampbell/Laravel-Security/blob/11.1/config/security.php
    'anti_xss' => [
        'evil' => [
            'attributes' => null,
            'tags' => null,
        ],

        'replacement' => null,
    ],
];
```

```rust [Laravel Rust]
// src/app.rs
use laravel::Application;
use xss_protection::{TemplateTags, XssProtection};

Application::configure().with_config(|config, _| {
    let xss = config.section_mut::<XssProtection>();

    xss.template_tags = TemplateTags::default();

    xss.allow_file_uploads = true;
    xss.allow_template_tags = false;
    xss.completely_replace_malicious_input = true;
    xss.terminate_request_on_malicious_input = false;
    xss.dispatch_event_on_malicious_input = false;

    xss.evil_attributes = vec![];
    xss.evil_tags = vec![];
    xss.replacement = String::new();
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
				cfg.TemplateTags = xssprotection.GoTags()

				cfg.AllowFileUploads = true
				cfg.AllowTemplateTags = false
				cfg.CompletelyReplaceMaliciousInput = true
				cfg.TerminateRequestOnMaliciousInput = false
				cfg.DispatchEventOnMaliciousInput = false

				cfg.EvilAttributes = nil
				cfg.EvilTags = nil
				cfg.Replacement = ""
			}),
		},
	}
}
```

:::

On Laravel PHP, Laravel merges the published file with the package's defaults one level deep. Edit the published file and keep every key of the array you change, because a `middleware` array with one key would drop the other four. You may also change a single value at runtime, such as in `AppServiceProvider::boot`:

```php
config(['xss-protection.middleware.terminate_request_on_malicious_input' => true]);
```

On Laravel Rust, the values you assign in `with_config` override the environment variables below. On Laravel Go, the functions you pass to `xssprotection.New` run after the package reads the environment variables, so their values win too.

### Environment Variables

On Laravel Rust and Laravel Go, every option except the template tags also reads an environment variable:

| Laravel Rust option | Laravel Go field | Environment variable | Default |
| --- | --- | --- | --- |
| `allow_file_uploads` | `AllowFileUploads` | `XSS_PROTECTION_ALLOW_FILE_UPLOADS` | `true` |
| `allow_template_tags` | `AllowTemplateTags` | `XSS_PROTECTION_ALLOW_TEMPLATE_TAGS` | `false` |
| `completely_replace_malicious_input` | `CompletelyReplaceMaliciousInput` | `XSS_PROTECTION_COMPLETELY_REPLACE_MALICIOUS_INPUT` | `true` |
| `terminate_request_on_malicious_input` | `TerminateRequestOnMaliciousInput` | `XSS_PROTECTION_TERMINATE_REQUEST_ON_MALICIOUS_INPUT` | `false` |
| `dispatch_event_on_malicious_input` | `DispatchEventOnMaliciousInput` | `XSS_PROTECTION_DISPATCH_EVENT_ON_MALICIOUS_INPUT` | `false` |
| `evil_attributes` | `EvilAttributes` | `XSS_PROTECTION_EVIL_ATTRIBUTES`, comma-separated | none |
| `evil_tags` | `EvilTags` | `XSS_PROTECTION_EVIL_TAGS`, comma-separated | none |
| `replacement` | `Replacement` | `XSS_PROTECTION_REPLACEMENT` | an empty string |

### Options for One Registration

On Laravel Rust, the [middleware](/usage/middleware) also takes the first five options as builder methods of the same name, such as `terminate_request_on_malicious_input(true)`. A builder method overrides the configuration for that registration only. On Laravel Go, the middleware's `Configure` field takes a function that changes any option for that registration only, such as `xssprotection.CleanInput{Configure: func(cfg *xssprotection.Config) { cfg.TerminateRequestOnMaliciousInput = true }}`.
