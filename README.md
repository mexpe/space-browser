# Space Browser
Independent experimental 3D space-sector simulator using Three.js, TypeScript and Vite. No backend or runtime dependency on another repository.

## Run and verify
Use Node.js 24: `npm ci`, `npm run dev`. `npm run build` checks TypeScript and builds `dist/`; `npm run preview` serves it. `npm test` executes every JavaScript/TypeScript regression suite. Optional legacy geographic validation requires Python and `python3 -m pip install -r scripts/requirements.txt`, then `python3 scripts/test-geography.py`.

## Sector and controls
Defaults: five different geometric stations, 100 irregular instanced asteroids and 500 point ships. Deterministic XYZ station transit uses local spherical avoidance and swept movement checks. Rendering is aggregated; simulation runs fixed steps and points are interpolated. No terrain, combat, economy or ship collisions. Local avoidance can stall in crowded sectors; high entity counts can be expensive.

Mouse drag pans, right drag rotates/tilts, wheel zooms around the pointer. WASD pan, Q/E yaw, R/F tilt, +/- zoom, Home resets. Android touch: one-finger pan, two-finger pinch/twist and parallel vertical tilt. The top-right Settings gear opens a bottom sheet on compact screens. Controls include entity counts, seed, regeneration, pause/reset/time speed, colors and Eco/Balanced/Ultra profiles. Settings use project-specific `space-browser.*` localStorage keys. Ultra uses native DPR; Eco limits rendering to 30 FPS. Simulation logic remains independent of render profile.

## Architecture
`src/space.ts`: synthetic sector and TypedArray simulation. `src/space-renderer.ts`: merged stations and instanced rocks. `src/population-renderer.ts`: shared circular point rendering. `src/orbit.ts`, `src/zoom.ts`, `src/touch.ts`: camera and input. `src/quality.ts`, `src/visual-settings.ts`: validated persistent preferences. `src/main.ts`: integration/UI.

Urban modules and local OSM datasets are retained solely for inherited regression tests; the space runtime does not load them. Their provenance/license and upstream implementation history are recorded in [docs/upstream-history.md](docs/upstream-history.md). OSM fixtures remain © OpenStreetMap contributors, ODbL 1.0, https://www.openstreetmap.org/copyright. Synthetic space data has no OSM dependency.

## GitHub Pages / Android without a PC
The workflow `.github/workflows/pages.yml` builds this repository's main branch using npm ci and publishes dist to this repository's github-pages environment. In this repository choose Settings → Pages → Source: GitHub Actions. Allow main in the environment deployment rules if required. After a successful run, use the URL supplied by Actions on Android; the expected project URL is https://mexpe.github.io/space-browser/ (not verified as deployed). Assets use a relative base, supporting project paths. The original repository and its Pages deployment are unaffected.

## Origin and limitations
Imported as a standalone snapshot of mexpe/Zombie-Sandbox, branch experimental/space-simulation; exact source commit is recorded in docs/import-source.txt. No Git history or remote dependency is required to build. Upstream code licensing was not declared by a root LICENSE file in the imported snapshot; this import does not invent or replace a license grant.

Validation results are recorded in the delivery report. Automated checks do not substitute for physical Android/browser tests. Existing bundle-size warning and local-steering limitations remain.

## V0.1.1 — Free 3D Camera & Dynamic Pivot
The live camera now uses normalized incremental quaternions (`src/free-camera.ts`), not clamped yaw/pitch or lookAt. All local axes can rotate continuously through poles and inverted orientations; no automatic horizon alignment runs. Right-drag rotates camera-local X/Y, Shift + right-drag provides direct roll, Q/E and R/F retain yaw/pitch controls. Two-finger twist applies camera roll with the sign needed for natural visual map rotation; parallel two-finger motion applies local pitch. Single-finger/mouse pan and cursor/pinch zoom use the camera's right/up basis, including upside-down views. The old bounded tilt/rotation sliders were removed because they would reintroduce absolute angle constraints. Reset View and Top Down are explicit user-requested orientation resets only.

At rotation start, a ray through the pointer (or initial touch contact/two-contact midpoint) picks the nearest station/instanced asteroid surface. Empty-space rays intersect a plane normal to the current view through the previous pivot. Selecting a pivot never changes the current position/quaternion; the pivot remains fixed while rotation proceeds. Touch contact-count changes start a new gesture and therefore select a new pivot. Raycasting is performed at gesture start, not per ship or per frame. Pan translates camera/pivot together; simultaneous pinch zoom preserves the selected rotation pivot. Cursor zoom anchors to the camera-facing plane, not to continuously repicked object geometry. Ship points are not pivot targets; static sector surfaces are.

Validation: npm ci, TypeScript/build, all inherited Node regression suites and optional offline geographic validation pass. New tests verify 1,440° rotations on each axis, continuous pole traversal, quaternion normalization, fixed-pivot projection, no pose change during repivot, mesh/instance raycasting, empty-space fallback, inverted pan and inverted cursor zoom. Dependencies/sector rendering/simulation are unchanged. Legacy orbit tests exercise retained legacy math; free-camera tests exercise the new controller. No desktop/mobile browser or physical Android interaction checks were executed for this release. Existing bundle-size warning remains.
