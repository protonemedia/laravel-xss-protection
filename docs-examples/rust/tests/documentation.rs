//! Compiles every Rust example in the repository's `docs/`, which `build.rs` extracts.

// `#[laravel::test]` calls `app::testing::create`, as the application skeleton's crate is named `app`.
extern crate self as app;

include!(concat!(env!("OUT_DIR"), "/documentation.rs"));

// The application's handlers and test factory, which the examples import from `crate`.

mod http {
    pub mod accounts {
        pub async fn store() -> &'static str {
            "stored"
        }
    }
}

/// The application factory that `#[laravel::test]` calls, as in the application skeleton.
mod testing {
    pub fn create() -> laravel::Application {
        laravel::Application::configure()
            .for_testing(env!("CARGO_MANIFEST_DIR"))
            .create()
    }
}
