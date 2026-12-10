# v35a Lightweight Static Validation Report

## Scope

This report covers the three optimized Google Earth Engine shards for 2000–2012, 2013–2020, and 2021–2025. Validation was performed against the intact uploaded v35a scripts. The corresponding `project_sources` copies have the same SHA-256 hashes as the uploaded copies.

## Results

| Check | Result |
|---|---|
| JavaScript syntax (`node --check`) | Pass for all three shards |
| Executable `.getInfo()` calls | None |
| Executable `.evaluate()` calls | None |
| Runtime reference-collection/projection graph | Removed |
| Frozen CRS | `EPSG:32642` in all shards |
| Frozen affine transform | `[30, 0, 628785, 0, -30, 3939015]` in all shards |
| Critical v35a constants | Exact static parity |
| Core scientific helper functions | 18/18 byte-identical in every shard |
| Existing export filename prefixes | Preserved |
| Annual export construction | Isolated per selected year |
| Coverage/statistics construction | Separate run modes |

The 18 unchanged helpers include Landsat preparation and scaling, observation and distinct-scene counting, standard and rescue collection builders, ordered compositing, valid-coverage calculation, two- and three-sensor choice, export cleanup, 30 m/120 m reductions, and 120 m aggregation.

## Intentional orchestration changes

- A single `RUN_MODE` controls which product family is built.
- Annual raster modes default to three-year batches and can be reduced to one year.
- Annual NDVI/LST mode returns after the selected-sensor NDVI/LST composite and does not construct QA bands, stress percentiles, scene-count metadata, or a shard-wide collection.
- Boundary area and boundary-mask pixel reductions run only in `MASK_QA` mode.
- Collection-size console queries run only in metadata or sensor-diagnostic modes.
- Map rendering is disabled unless `SHOW_DIAGNOSTIC_LAYERS` is explicitly enabled.
- The long console checklist was replaced by a short task summary.

## Scientific configuration retained from v35a

This optimization does not silently introduce proposed v35b methodology. In particular, it retains:

- the uniform strict sensor-validity threshold of 80%;
- the three-pixel L7 SLC-risk buffer;
- `ST_QA_MAX_C = 2.0`;
- strict single-sensor annual precedence;
- the existing May–September season and weak-year rescue settings;
- the current L7 SLC-risk exclusion and frozen-grid export behavior.

Therefore, any future decision to adopt a 70/80 threshold split, a five-pixel L7 buffer, or other v35b behavior must be treated as a separate scientific-method change and revalidated.

## Required live acceptance check

Local static validation cannot execute Earth Engine server graphs or confirm data availability. Before production use:

1. Run `MASK_QA` for each shard and verify the exported CRS, transform, footprint, and boundary coverage.
2. Run one year in `ANNUAL_NDVI_LST` mode and compare NDVI/LST raster summaries and checksums or pixel differences with the corresponding accepted v35a product, where available.
3. Run `COVERAGE_REPORT` for one shard and verify year count, zero-scene flags, selected sensor, and coverage percentages.
4. Only then launch the remaining annual batches.

A server-side task can remain slow without freezing the browser. If a one-year task fails, inspect the Earth Engine Tasks error message; the lightweight refactor reduces graph and client overhead but cannot remove account quotas, data-provider errors, or server capacity limits.
