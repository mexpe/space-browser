# Space Browser — Roadmap

## Release policy
Main is the stable branch. Validate builds and tests and obtain visual approval before merging. Experimental branches remain separate. Graphics profiles affect rendering quality, not the universe catalog.

| Version | Scope | Status |
| --- | --- | --- |
| 0.2.0 | Astronomical foundations | Released |
| 0.2.1 | Procedural galaxies | Released |
| 0.2.2 | Stellar and planetary systems | Released |
| 0.2.3 | Explorable cosmic background | Released |
| 0.2.4 | Multiscale navigation and compact irregular universe | Released |
| 0.2.4.1 | Advanced free navigation | Suspended |
| 0.2.5 | Advanced procedural planets | Release candidate; close exploration deferred |
| 0.2.6 | Stellar surfaces and atmospheres | Planned |
| 0.2.7 | Explorable volumetric nebulae | Planned |
| 0.2.8 | Astronomical lighting | Planned |
| 0.2.9 | Integration and optimization | Planned; traffic prototype separate |

## Branches
- main: stable release.
- dev/compact-universe-v0.2.4: release candidate, derived from dev/multiscale-navigation-v0.2.4.
- dev/free-navigation-v0.2.4.1: suspended free-flight prototype.
- dev/space-traffic-experiment: experimental traffic and onboard camera, not included in 0.2.4.
- Other branches: historical or superseded; retain until unique changes are reviewed.

## Known limitations
Continuous free flight, automatic encounters, adaptive speed, physical ship models and local traffic are not part of this release. Android and PC visual performance require manual verification.

## V0.2.5 consolidation
Completed: deterministic planet properties, rocky/desert and other solid surfaces, giant shaders and rings, moons, adaptive LOD, regional geometry, cube sphere and recursive terrain, seam normal smoothing and fine procedural detail. User confirmed visible square seams no longer appear on Android. Deferred: gradual LOD transitions, independent tile streaming, asynchronous generation, closer terrain navigation and performance optimization. Next priority after merge: gameplay prototype on a separate branch (player ship and flight); subsequent scope/version to be agreed. Existing graphics roadmap remains deferred, not cancelled.
