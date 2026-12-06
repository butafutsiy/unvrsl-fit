# UNVRSL FIT · Basecoat UI beta
Experimental branch only, based on v614. Main is not merged or redeployed.
- Official Basecoat CSS 1.0.2 (Vega) is vendored into the downloadable beta build by GitHub Actions; the source placeholder avoids a runtime CDN request. No Basecoat JavaScript is loaded.
- Existing native JS, workout logic, account sync, and eight accent choices (dark/light/system theme) are untouched. Basecoat tokens are mapped to the app theme; app-owned styles and safety rules take precedence.
- Download the `unvrsl-basecoat-beta` artifact from the branch Actions run, extract, serve it from a separate local origin (e.g. `python3 -m http.server 8081` from extracted folder) and open http://localhost:8081. Do not deploy it over the stable Pages site or use a shared origin with production. Use a test account or guest for functional testing; existing cloud configuration is unchanged.
- Source checkout can be previewed with fallback styling; run `npm install --prefix /tmp/unvrsl-basecoat --ignore-scripts --save-exact basecoat-css@1.0.2`, copy the package's `dist/basecoat.cdn.min.css` to `basecoat-vendor.css` locally for full Basecoat.
- This is a first-pass component skin, not a complete redesign. Device layout, offline usage and runtime visual regression need review before merging.
