//! App identity.
//!
//! `identity.generated.rs` is written by `scripts/init-template.mjs`. While it is
//! missing, `cargo` fails to compile — deliberately: an uninitialised template
//! must not look like a working app.
include!("identity.generated.rs");
