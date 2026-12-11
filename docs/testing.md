---
title: Testing
description: Run the test suites of Laravel XSS Protection for Laravel PHP, Laravel Rust, and Laravel Go.
---

# Testing

## Running the Package's Tests {#running-the-tests}

For Laravel PHP, run the package's Pest tests with Composer:

```bash
composer test
```

For Laravel Rust, run the crate's tests with Cargo:

```bash
cargo test
```

For Laravel Go, run the module's tests with Go:

```bash
go test ./...
```

The PHP suite runs the middleware's `handle` method on requests it builds. The Rust suite sends requests through the middleware of a test application, and it also checks the cleaner against the test cases of voku/anti-xss, and against the output of voku/anti-xss for benign text. The Go suite does the same through test applications, and it also replays requests recorded from the Laravel PHP middleware.

To assert on the middleware in your own application's tests, see [testing the event](/configuration/events#testing-the-event).
