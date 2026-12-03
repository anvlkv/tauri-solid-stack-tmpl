/*
 * Normalize `navigator.language` before the app's module graph is evaluated.
 * A `C` / `C.UTF-8` locale (common on headless CI) makes the WebView report a
 * non-BCP-47 tag; `new Intl.NumberFormat("C")` then throws. This must be a
 * classic script in <head>, not an import, because the module graph is deferred.
 */
(function () {
  try {
    Intl.NumberFormat.supportedLocalesOf([navigator.language]);
  } catch {
    Object.defineProperty(navigator, "language", {
      configurable: true,
      get: function () {
        return "en-US";
      },
    });
  }
})();
