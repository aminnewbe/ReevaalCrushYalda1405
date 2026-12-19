# Reevaal Crush Yalda v0.7.7 — test candidate
Run `python -m http.server 8000` in this directory and open localhost:8000. Add `?design` for design controls and `?debug` for local test records. Existing licensed fonts must be retained separately in assets/fonts. No real prizes or OTP; local storage is not secure. Do not deploy publicly.
Run `python tools/validate_release.py` and `python tests/rtl.py` (requires Playwright/Chromium). Build preview with `python tools/build_preview.py`.

For technical handoff: extract ZIP, preserve relative paths, copy licensed fonts, serve via HTTP. For browser RTL test run server on port 8765. Design settings export/import is experimental and positional; not a production build pipeline. Sara and technical lead must validate all controls before release. Music starts on first interaction; crossfade controls are experimental. See TEST-REPORT and RELEASE-CHECKLIST. Do not upload to public production.

Packaging: historical design references and reports retained in v0.7.6; excluded from this candidate. Fonts are copied separately on Drive.
