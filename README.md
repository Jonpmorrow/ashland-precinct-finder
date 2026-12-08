# Ashland County precinct finder

An embeddable Leaflet map for Ashland County, Ohio. Search an address, hover/tap a precinct, or choose one from the keyboard-accessible selector to see Republican and Democratic **county central committee** members and published contacts.

Live URL: https://jonpmorrow.github.io/ashland-precinct-finder/

## Coverage

- 39 precinct polygons from the **2024 general-election reference boundary** dataset. Post-2024 changes are unverified; the app clearly labels this limitation and links the official BOE address lookup.
- December 1, 2026 Ashland BOE production, **2026 sheets only**: 39 Republican members, 15 Democratic members, 25 direct telephone numbers. Both rosters identify terms ending in 2030.
- Blank names mean **no member listed**, not a confirmed vacancy. Direct emails were not supplied. Separate, labeled county-party fallback contacts are provided.
- Residential addresses are excluded. No political inference about visitors is made.
- All 39 source labels match each party’s roster. The source spelling `Suliivan 2` is explicitly matched to `Sullivan 2`.

The site’s `sources.html` gives the full provenance and qualifications. Official lookup: https://lookup.boe.ohio.gov/vtrapp/ashland/pollfinder.aspx

## Hostinger embed

Add an **Embed code** element in Hostinger Website Builder (or a **Custom HTML** block in WordPress):

```html
<iframe
  src="https://jonpmorrow.github.io/ashland-precinct-finder/"
  title="Ashland County precinct and party representative finder"
  width="100%" height="1050"
  style="width:100%;border:0;border-radius:12px;"
  loading="lazy" referrerpolicy="strict-origin-when-cross-origin">
</iframe>
```

No account token or API key is needed. No iframe location permission is requested. The iframe scrolls for longer mobile layouts.

## Hosting

GitHub: Settings → Pages → Deploy from a branch → **main** → **/(root)** → Save.

Hostinger direct hosting: upload all site files, keeping `vendor/` and `data/`, to a folder in your website’s public directory and visit that folder URL. No npm/build step is needed. HTTPS is required for external services. Do not apply a response header that blocks iframe embedding if you intend to embed the app.

Local preview: `python3 -m http.server 8765` from this directory, then open http://localhost:8765/.

## Address matching and privacy

Search uses the official Census API’s documented **JSONP** interface because the service does not support CORS. Address coordinates are estimates along street ranges, not guaranteed rooftop locations. The app applies local point-in-polygon tests including holes and multipart geometries. Out-of-county results are rejected; ambiguous boundary matches are not assigned automatically; a 50-metre boundary proximity check adds a verification notice.

Input is submitted only on explicit search. No address is written to browser storage, query strings, analytics or a database. OSM tiles use normal browser caching and attribution; no bulk downloads. Provider endpoints may become unavailable, in which case the selector/map and official lookup remain available where possible.

## Update data

Edit `data/precincts.geojson`. A feature’s properties include `republican` and `democratic` records with `name`, `phone`, `email`, `status`, and source sheet/row. Keep null fields null. Add new appointments only from an identified source and update metadata. Replace geometry only with an identified countywide boundary source and update the visible year/qualification in `index.html`, source notes and tests. Do not treat matching names as proof of unchanged geography.

The original workbooks are `Republican Central Committee Members.xls` and `2026 DEM CENTRAL COMMITTEE.xls`, supplied by Ashland BOE on December 1, 2026. Public party fallback sources are listed in metadata and `sources.html`.

## Verification

Run `node tests/core.test.cjs` for geometry, privacy, counts and roster joins. Live browser checks cover address lookup, outside-county behavior, selector, map interaction and mobile layout. An initial “live URL” in this README is not itself proof that Pages has finished deploying.

## Licenses

App code: MIT (`LICENSE`). Leaflet 1.9.4: BSD-2-Clause (`vendor/LEAFLET-LICENSE.txt`). Precinct geometry and underlying public records retain their upstream terms; this code license does not relicense third-party data. Basemap attribution: © OpenStreetMap contributors.
