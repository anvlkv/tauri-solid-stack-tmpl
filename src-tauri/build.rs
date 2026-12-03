fn main() {
    // The template cannot be built before `scripts/init-template.mjs` runs. The
    // frontend already fails to typecheck (a missing generated module); this gives
    // the Rust side an equally explicit message.
    let config = std::fs::read_to_string("tauri.conf.json").unwrap_or_default();
    if config.contains("__APP_") {
        panic!("This is an uninitialised template. Run `node scripts/init-template.mjs` first.");
    }
    tauri_build::build();
}
