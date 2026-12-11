---
title: Anti-XSS Options
description: Remove extra attributes, neutralize extra tags, and choose the replacement string of the XSS cleaner, in Laravel PHP, Laravel Rust, and Laravel Go.
---

# Anti-XSS Options

## Configuring the Cleaner {#configuring-the-cleaner}

You may provide additional configuration for the voku/anti-xss cleaning rules: attributes to remove and tags to neutralize besides the cleaner's own lists, and the string that takes the place of what's removed:

::: code-group

```php [Laravel PHP]
// config/xss-protection.php

return [
    // ...

    'anti_xss' => [
        'evil' => [
            'attributes' => ['href'],
            'tags' => ['video'],
        ],

        'replacement' => '*redacted*',
    ],
];
```

```rust [Laravel Rust]
// src/app.rs
use laravel::Application;
use xss_protection::XssProtection;

Application::configure().with_config(|config, _| {
    let xss = config.section_mut::<XssProtection>();

    xss.evil_attributes = vec!["href".into()];
    xss.evil_tags = vec!["video".into()];
    xss.replacement = "*redacted*".into();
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
				cfg.EvilAttributes = []string{"href"}
				cfg.EvilTags = []string{"video"}
				cfg.Replacement = "*redacted*"
			}),
		},
		// ...
	}
}
```

:::

With this configuration, the cleaner turns `<a href="/">x</a>` into `<a *redacted*>x</a>`. The middleware still turns the whole field into `null` by default, so turn off [complete replacement](/configuration/replacing-malicious-input) to receive the cleaned string. The `video` tag is on the cleaner's own list already, so `<video>` tags are encoded as text either way.

On Laravel PHP, these options are available as of version 1.6.0, and `evil` may also be a plain list, which the package treats as attributes, such as `'evil' => ['href']`.

On Laravel Rust and Laravel Go, you may also set these options from the environment:

```ini
XSS_PROTECTION_EVIL_ATTRIBUTES=href
XSS_PROTECTION_EVIL_TAGS=video
XSS_PROTECTION_REPLACEMENT=*redacted*
```

## How the Options Are Applied {#how-the-options-are-applied}

On Laravel PHP, the attribute and tag names are used in the cleaner's patterns as they are, and `preg_replace` interprets `$1` or `\1` in the replacement string. On Laravel Rust and Laravel Go, the names are escaped, so they always match as plain names, and the replacement string is inserted as it is.

To configure a cleaner for a single registration on Laravel Rust, pass one to the middleware, such as `XssCleanInput::new().anti_xss(AntiXss::new().evil_attributes(["href"]))`. On Laravel Go, set the middleware's `AntiXSS` field, such as `xssprotection.CleanInput{AntiXSS: xssprotection.NewAntiXSS().EvilAttributes("href")}`. The [cleaning strings](/usage/cleaning-strings) page shows the cleaner's methods.
