# v35a Lightweight GEE Execution Guide

## Purpose

These three scripts retain the current v35a scientific configuration while changing execution orchestration to keep the Earth Engine Code Editor responsive.

The following are unchanged:

- frozen grid: `EPSG:32642`, transform `[30, 0, 628785, 0, -30, 3939015]`;
- May-September primary analysis season;
- current January-December weak-year rescue window;
- Landsat preparation, cloud masks and Collection 2 scaling;
- `ST_QA_MAX_C = 2.0` for standard collections;
- uniform strict sensor threshold of 80%;
- L7 SLC-risk masking and three-pixel buffer;
- strict single-sensor annual precedence;
- output CRS, filenames, NoData value and export region.

## Main performance changes

1. All executable `getInfo()` and `evaluate()` calls have been removed.
2. The hard-coded frozen grid is now the only export-grid source.
3. Only one product family is constructed per run through `RUN_MODE`.
4. Annual NDVI/LST exports are constructed as isolated annual graphs rather than filtering images from one shard-wide graph.
5. Annual raster exports default to three-year batches.
6. Scene-count, fill-source and sensor-provenance reductions are computed only in coverage/statistics modes.
7. Annual NDVI/LST mode returns before building observation-count, stress and QA-band graphs.
8. Only sensor candidates relevant to the current year are constructed.

## Run modes

Change only the `RUN_MODE` value near the configuration section.

| Mode | Output | Expected use |
|---|---|---|
| `MASK_QA` | Boundary-mask GeoTIFF | Run first to verify the grid and boundary. |
| `ANNUAL_NDVI_LST` | Separate annual NDVI and LST rasters | Required for the Phase 2 notebook. Default mode. |
| `ANNUAL_QA_COMPOSITE` | Multiband annual QA composite | Optional; contains ValidMask, FillSource, stress, SLC and observation-count bands. |
| `COVERAGE_REPORT` | Shard coverage CSV | Run after annual rasters. |
| `ANNUAL_STATS` | Shard annual-statistics CSV | Run separately from coverage. |
| `STRESS_PRODUCTS` | Shard compound-stress persistence raster | Run only if required. |
| `SENSOR_DIAGNOSTICS` | Transition diagnostics and 2013 split exports | Relevant to the 2013-2020 shard; 2022 diagnostics run in the 2021-2025 shard. |
| `TREND_STACK` | Optional trend-ready stack | Disabled unless this mode is selected. |
| `LST_ZSCORE` | Optional 120 m LST z-score stack | Disabled unless this mode is selected. |
| `COUPLING_LATTICE` | Optional 120 m coupling lattice | Disabled unless this mode is selected. |

Do not manually activate several heavy modes in one execution. Select one mode, run it, start its tasks, then change modes and rerun.

## Annual export batches

Annual raster modes use:

```javascript
var ANNUAL_BATCH_START = YEAR_START;
var ANNUAL_BATCH_END = Math.min(YEAR_START + 2, YEAR_END);
```

This creates at most six tasks in `ANNUAL_NDVI_LST` mode and three tasks in `ANNUAL_QA_COMPOSITE` mode.

Suggested batches:

### 2000-2012 shard

- 2000-2002
- 2003-2005
- 2006-2008
- 2009-2011
- 2012-2012

### 2013-2020 shard

- 2013-2015
- 2016-2018
- 2019-2020

### 2021-2025 shard

- 2021-2023
- 2024-2025

Change `ANNUAL_BATCH_START` and `ANNUAL_BATCH_END` before each rerun. Do not change `YEAR_START` or `YEAR_END`, because those identify the production shard.

If the Code Editor is still slow, use one year per batch.

## Recommended production sequence

For each shard:

1. Run `MASK_QA` and inspect the boundary-mask task.
2. Run all `ANNUAL_NDVI_LST` batches.
3. Run `ANNUAL_QA_COMPOSITE` batches only if the multiband QA rasters are required.
4. Run `COVERAGE_REPORT` once for the complete shard.
5. Run `ANNUAL_STATS` once for the complete shard.
6. Run `STRESS_PRODUCTS` only if the thesis uses that product.
7. Run `SENSOR_DIAGNOSTICS` for transition-year validation.

The coverage and annual-statistics modes deliberately remain full-shard products so their filenames and year coverage remain compatible with the downstream notebook.

## What to expect

- The Code Editor should remain more responsive because it no longer waits on synchronous reference-collection queries.
- Annual NDVI/LST runs should create only two tasks per selected year.
- `COVERAGE_REPORT`, `ANNUAL_STATS`, and `ANNUAL_QA_COMPOSITE` remain computationally heavier than NDVI/LST mode because their outputs require reductions or QA graphs.
- Earth Engine tasks may still take time on the server; a long-running task is different from a frozen browser tab.

## Validation status

All three scripts passed local JavaScript syntax validation. Static parity checks confirmed that the critical v35a scientific constants, 18 core processing helpers, and existing export filename prefixes are unchanged. Earth Engine server execution cannot be performed in the local workspace, so run `MASK_QA` and one annual test batch before launching all exports.
