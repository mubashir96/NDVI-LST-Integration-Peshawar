// v35a-LIGHTWEIGHT: browser-responsive incremental execution edition.
// Scientific masks, thresholds, sensor precedence and frozen grid are unchanged.

// ============================================================
// THESIS-GRADE NDVI–LST FRAMEWORK — v35a OSM-BOUNDARY UNIFIED WEAK-YEAR STRIPE CONTROL
// Base: v24 ACQUISITION-AWARE OBS COUNT
// Peshawar District, Khyber Pakhtunkhwa, Pakistan
// Landsat 5 TM   : 2000–2011
// Landsat 7 ETM+ : bridging / SLC-off gap-fill support
// Landsat 8 OLI  : 2013–2025
// Landsat 9 OLI  : 2022–2025
// Season         : May–September (MONTH_START = 5, MONTH_END = 9)
//
// ── v25 PATCH NOTE ─────────────────────────────────────────────
// Base: v24 ACQUISITION-AWARE OBS COUNT
// This version fixes Error code 8 (out of memory) in the GEE Code Editor
// by reducing the complexity of the deferred server-side computation graph
// that is constructed during script evaluation.
//
// The Code Editor builds the full deferred graph for all 26 years during
// initialisation. v24 introduced ee.Join.saveAll inside countObservations,
// called once per year, which was the largest single contributor to graph
// size. Combined with the many countDistinctSceneIds / aggregate_count_distinct
// calls (8 per year × 26 years = 208 deferred aggregations), the graph
// exceeded the Code Editor memory limit.
//
// Three targeted changes fix this:
//
// [v25-OOM-1]  countObservations: the ee.Join.saveAll union-of-masks approach
//   from v24 is replaced with .distinct('scene_id').map().sum(). The join is
//   removed entirely. .distinct('scene_id') selects one representative image
//   per unique LANDSAT_SCENE_ID; for scenes present in both strict and relaxed
//   rescue pools, one representative is used rather than a pixel-wise union.
//   ObservationCount is a QA provenance band — this simplification does not
//   affect any primary analytical output (NDVI, LST, coupling, hotspot, MCDA).
//
// [v25-OOM-2]  *** SUPERSEDED BY v27-QA-2 ***
//   In v25/v26, countDistinctSceneIds / additionalDistinctSceneCount were
//   replaced with .size() to reduce graph size. In v27 both functions are
//   RESTORED. Scene-count CSV columns now report distinct acquisition counts
//   (unique LANDSAT_SCENE_IDs per pool tier). See [v27-QA-2] above.
//
// [v25-OOM-3]  *** SUPERSEDED BY v27-QA-2 ***
//   sensorUsedThisYear scene presence logic is superseded in v31 by usable-pixel checks.
//
// All v24 logic is preserved in full except where noted above.
// All v24 audit fixes ([B-1] through [H-3], [SLC-1], [SLC-2]) are intact.
// ============================================================

//
// ── v26 CLEAN PATCH NOTE ─────────────────────────────────────
// [v26-CLEAN-OBS-1] ObservationCount is now forced to a single bounded
//   export-safe type everywhere it is created and added back to the annual
//   composite: Uint8 with clamp(0, 255). This prevents ImageCollection band
//   schema mismatches such as:
//   Expected type: Short<0,255>. Actual type: Short
//
// [v26-CLEAN-EXPORT-1] Export preparation now handles BOTH masked pixels and
//   real NaN pixel values. The earlier export helper only filled masked pixels
//   outside the polygon, but TIFF inspection showed many exported rasters still
//   contained NaN values. The clean helper now:
//   1) clips to the polygon study area
//   2) replaces NaN cells with NODATA_VALUE
//   3) applies a polygon export mask
//   4) unmask()s everything else to NODATA_VALUE
//   This gives one consistent outside-polygon / invalid-data convention for
//   GeoTIFF export instead of mixed NaN and -9999 behavior.
//
// Recognition tag for later identification:
// [EXPORT-NODATA-CLEAN-2026-03-31]
// [v26-CLEAN-EXPORT-2] Exports now use the bounding rectangle of the
//   study polygon as the export region. Using region: studyArea lets the
//   exporter impose polygon-edge nodata behavior, which can still yield NaN
//   cells in the output GeoTIFF even when the image was prefilled to -9999.
//   Using region: studyArea.bounds() preserves the rectangular raster canvas
//   while allowing the image itself to control outside-polygon pixels.


// ── v27 CLEAN PATCH NOTE ─────────────────────────────────────
// [v27-GRID-1] All shard scripts now use one COMMON export reference window
//   (2000–2025, May–September) when resolving EXPORT_CRS and EXPORT_TRANSFORM.
//   This prevents shard-specific first-scene drift from creating slightly
//   different raster origins/transforms across 2000–2012, 2013–2020,
//   and 2021–2025.
//
// [v27-GRID-2] EXPORT_REGION is now built from the study-area bounds in the
//   shared reference projection, not from a generic geographic bounds() call.
//   This makes the rectangular export canvas consistent across shards.
//
// [v27-QA-1] ObservationCount now unions valid NDVI masks across duplicate
//   strict/relaxed versions of the same acquisition (scene_id) before summing.
//   This restores acquisition-aware support accounting without the old
//   ee.Join.saveAll graph blow-up.
//
// [v27-QA-2] Scene-count metadata now uses distinct acquisition counts by
//   scene_id, with supplement/emergency/rescue counts reported as additional
//   unique acquisitions introduced by each pool rather than raw image counts.
//

// ── v30 PATCH NOTE ─────────────────────────────────────
// ── v31 PATCH NOTE ─────────────────────────────────────
// [v31-ALIGN-1] Unified shard family: explicit frozen-grid reducers,
// support-aware threshold persistence, conditional 2013 split NDVI
// exports, dynamic diagnostic layers, and honest SLC fill-support naming.

// [v30-GRID-1] Frozen shared export grid is now ACTIVE by default in all shards
//   using the verified common reference values:
//   CRS       = EPSG:32642
//   Transform = [30, 0, 628785, 0, -30, 3939015]
//   This removes any remaining runtime ambiguity from cross-shard 30 m exports.
//
// [v31-SLC-1] L7_SLC_FillSupport follows the exact final pixel-precedence chain
//   used by finalBase / FillSource, so supplement/emergency/rescue SLC provenance
//   is reported honestly in the QA band and coverage CSVs.
//

// ── v32 PATCH NOTE ─────────────────────────────────────
// [v32-BOUNDARY-1] Replaced the older hand-drawn/GADM-style study polygon
//   with the uploaded OSM-derived Peshawar District boundary. This boundary
//   is the operational thesis boundary because it is verified against the
//   uploaded Tehsil layer. EPSG:32642 planar area ≈ 1429.176 km².
// [v32-RESCUE-1] Hard-rescue year list now includes 2023 along with the
//   previously retained weak/rescue years. This preserves the later weak-year
//   correction path used before downstream 2000–2025 merging.
// [v32-EXPORT-1] Export folder is versioned separately as
//   GEE_Peshawar_TimeSeries_V35A_OSM_UNIFIED_STRIPE_CONTROL to avoid mixing old-boundary rasters with
//   the new operational-boundary rerun.


// ── v34 STRIPE-SAFE PATCH NOTE ─────────────────────────────
// [v34-STRIPE-1] Annual analytical NDVI/LST composites now use explicit
//   sensor-precedence compositing instead of mixing sensors inside the same
//   median pool. For 2000–2011, Landsat 5 is preferred before Landsat 7; for
//   2013 onward, Landsat 8/9 are preferred before Landsat 7 fallback support.
//   This reduces seam/stripe contamination from mixed-sensor and SLC-off years.
//
// [v34-STRIPE-2] L7 focal SLC-filled pixels are excluded from analytical
//   NDVI/LST values. L7_SLC_FillSupport remains a QA/provenance layer only.
//   The workflow therefore avoids treating interpolated SLC-gap pixels as real
//   observations in Phase 2 coupling, Phase 3 hotspots, Markov, or Phase 4 WLC.
//
// [v34-STRIPE-3] Export folder is versioned to prevent stale v32 Drive files
//   from being mixed with patched v34 outputs.
// ─────────────────────────────────────────────────────────────

// ─────────────────────────────────────────────────────────────
// 1) STUDY AREA — v32 OPERATIONAL OSM DISTRICT BOUNDARY
// ─────────────────────────────────────────────────────────────
// ── v34 STRIPE-RISK CONTROL PATCH NOTE ─────────────────────────────
// [v34-STRIPE-1] Annual analytical composites now use one selected sensor per
//   year instead of per-pixel cross-sensor patchwork. This is a real correction
//   for visible sensor seam / scanline artifacts: L7 is no longer allowed to
//   fill holes inside L5/L8/L9 years when the cleaner sensor meets the support
//   threshold.
// [v34-STRIPE-2] L7 focal SLC gap filling is disabled for analytical outputs.
//   A separate L7_SLC_Risk band is produced from non-cloud SLC-like gaps and
//   buffered by L7_SLC_RISK_BUFFER_PIXELS. Risk pixels are masked out from NDVI
//   and LST before compositing.
// [v34-STRIPE-3] New QA columns report strict selected sensor, selected-sensor
//   candidate coverage, L7 SLC risk pixels, and whether SLC-risk masking was active.
//   This patch reduces false analytical support; it does not claim clean rasters
//   until the exported TIFFs are visually and statistically re-audited.
//
// Source: uploaded OSM-derived Peshawar District boundary.
// Reason for v32 change: this is the verified operational district boundary
// that matches the uploaded Tehsil boundary layer.
// Shapefile CRS before conversion: EPSG:32642.
// Converted here to WGS84 lon/lat for Earth Engine.
// Projected GIS area in EPSG:32642: ~1429.176 km².
// Use this operational area for raster-derived summaries. Do not force
// the 1518 km² census/reference figure into pixel-area calculations.

var studyArea = ee.Geometry.Polygon(
[
  [
    [
      71.359155,
      34.072545
    ],
    [
      71.359794,
      34.074966
    ],
    [
      71.362819,
      34.081524
    ],
    [
      71.370866,
      34.088721
    ],
    [
      71.371467,
      34.094674
    ],
    [
      71.370673,
      34.101427
    ],
    [
      71.375823,
      34.108498
    ],
    [
      71.379063,
      34.111109
    ],
    [
      71.382453,
      34.111998
    ],
    [
      71.386144,
      34.116208
    ],
    [
      71.385564,
      34.118429
    ],
    [
      71.386981,
      34.131502
    ],
    [
      71.394534,
      34.132888
    ],
    [
      71.399984,
      34.137594
    ],
    [
      71.406486,
      34.142052
    ],
    [
      71.410241,
      34.148001
    ],
    [
      71.41303,
      34.151251
    ],
    [
      71.421291,
      34.154749
    ],
    [
      71.428458,
      34.156898
    ],
    [
      71.429445,
      34.159881
    ],
    [
      71.42936,
      34.164302
    ],
    [
      71.433501,
      34.16858
    ],
    [
      71.4385,
      34.170871
    ],
    [
      71.440367,
      34.176569
    ],
    [
      71.439181,
      34.177908
    ],
    [
      71.439117,
      34.17939
    ],
    [
      71.439226,
      34.183002
    ],
    [
      71.440561,
      34.183733
    ],
    [
      71.440777,
      34.185301
    ],
    [
      71.44343,
      34.187435
    ],
    [
      71.447239,
      34.189656
    ],
    [
      71.454924,
      34.193554
    ],
    [
      71.455718,
      34.194569
    ],
    [
      71.455039,
      34.19628
    ],
    [
      71.455275,
      34.197202
    ],
    [
      71.455876,
      34.197806
    ],
    [
      71.456713,
      34.198107
    ],
    [
      71.457142,
      34.199953
    ],
    [
      71.458258,
      34.20116
    ],
    [
      71.458794,
      34.202527
    ],
    [
      71.458264,
      34.206562
    ],
    [
      71.463114,
      34.208248
    ],
    [
      71.465839,
      34.20988
    ],
    [
      71.466927,
      34.211857
    ],
    [
      71.471975,
      34.209303
    ],
    [
      71.474271,
      34.208434
    ],
    [
      71.477103,
      34.208026
    ],
    [
      71.480773,
      34.206961
    ],
    [
      71.482618,
      34.2065
    ],
    [
      71.484506,
      34.205382
    ],
    [
      71.486566,
      34.203039
    ],
    [
      71.488304,
      34.199365
    ],
    [
      71.489613,
      34.196863
    ],
    [
      71.490386,
      34.196402
    ],
    [
      71.490901,
      34.192568
    ],
    [
      71.493154,
      34.191219
    ],
    [
      71.496437,
      34.189675
    ],
    [
      71.496458,
      34.182628
    ],
    [
      71.498754,
      34.181155
    ],
    [
      71.501265,
      34.180214
    ],
    [
      71.503582,
      34.181101
    ],
    [
      71.506071,
      34.18332
    ],
    [
      71.508088,
      34.18332
    ],
    [
      71.510899,
      34.182806
    ],
    [
      71.513882,
      34.181705
    ],
    [
      71.517036,
      34.181332
    ],
    [
      71.519654,
      34.181332
    ],
    [
      71.525383,
      34.178119
    ],
    [
      71.529246,
      34.176806
    ],
    [
      71.533194,
      34.176912
    ],
    [
      71.537721,
      34.177764
    ],
    [
      71.539245,
      34.178456
    ],
    [
      71.542313,
      34.178711
    ],
    [
      71.544952,
      34.179953
    ],
    [
      71.547613,
      34.179101
    ],
    [
      71.552162,
      34.177237
    ],
    [
      71.554823,
      34.174273
    ],
    [
      71.557548,
      34.172586
    ],
    [
      71.559608,
      34.171734
    ],
    [
      71.567697,
      34.170775
    ],
    [
      71.572204,
      34.169621
    ],
    [
      71.578856,
      34.168627
    ],
    [
      71.584198,
      34.170154
    ],
    [
      71.587353,
      34.168112
    ],
    [
      71.592331,
      34.164757
    ],
    [
      71.594562,
      34.164544
    ],
    [
      71.60027,
      34.16339
    ],
    [
      71.605034,
      34.161987
    ],
    [
      71.610055,
      34.159288
    ],
    [
      71.621041,
      34.15595
    ],
    [
      71.625054,
      34.154618
    ],
    [
      71.628637,
      34.149895
    ],
    [
      71.633442,
      34.147296
    ],
    [
      71.636383,
      34.145704
    ],
    [
      71.640782,
      34.144106
    ],
    [
      71.642649,
      34.142205
    ],
    [
      71.644559,
      34.141495
    ],
    [
      71.651833,
      34.142934
    ],
    [
      71.656661,
      34.142827
    ],
    [
      71.660566,
      34.140643
    ],
    [
      71.663742,
      34.139097
    ],
    [
      71.668441,
      34.138458
    ],
    [
      71.671703,
      34.137783
    ],
    [
      71.674492,
      34.136451
    ],
    [
      71.679728,
      34.13464
    ],
    [
      71.687002,
      34.130555
    ],
    [
      71.695735,
      34.127997
    ],
    [
      71.700113,
      34.125421
    ],
    [
      71.708739,
      34.122224
    ],
    [
      71.710797,
      34.120421
    ],
    [
      71.714618,
      34.117072
    ],
    [
      71.716142,
      34.115189
    ],
    [
      71.717536,
      34.111156
    ],
    [
      71.717772,
      34.107816
    ],
    [
      71.717558,
      34.103179
    ],
    [
      71.714232,
      34.100336
    ],
    [
      71.710005,
      34.100336
    ],
    [
      71.702688,
      34.100105
    ],
    [
      71.7014,
      34.097156
    ],
    [
      71.700263,
      34.094348
    ],
    [
      71.700027,
      34.092287
    ],
    [
      71.699187,
      34.089448
    ],
    [
      71.698976,
      34.088733
    ],
    [
      71.697109,
      34.085943
    ],
    [
      71.696336,
      34.08413
    ],
    [
      71.6958,
      34.080896
    ],
    [
      71.695671,
      34.077519
    ],
    [
      71.694899,
      34.074284
    ],
    [
      71.695352,
      34.073451
    ],
    [
      71.695566,
      34.07306
    ],
    [
      71.697602,
      34.069325
    ],
    [
      71.701322,
      34.05989
    ],
    [
      71.702545,
      34.056139
    ],
    [
      71.706107,
      34.05381
    ],
    [
      71.710635,
      34.045117
    ],
    [
      71.717823,
      34.035799
    ],
    [
      71.721063,
      34.034466
    ],
    [
      71.723188,
      34.030963
    ],
    [
      71.725763,
      34.025983
    ],
    [
      71.72602,
      34.020612
    ],
    [
      71.727029,
      34.018905
    ],
    [
      71.727243,
      34.01549
    ],
    [
      71.730526,
      34.010065
    ],
    [
      71.734388,
      34.002772
    ],
    [
      71.731284,
      34.001575
    ],
    [
      71.725619,
      34.000596
    ],
    [
      71.719675,
      33.99775
    ],
    [
      71.718366,
      33.991701
    ],
    [
      71.724997,
      33.9814
    ],
    [
      71.722314,
      33.97882
    ],
    [
      71.725876,
      33.974336
    ],
    [
      71.728902,
      33.970616
    ],
    [
      71.731949,
      33.971399
    ],
    [
      71.733237,
      33.974834
    ],
    [
      71.734266,
      33.977005
    ],
    [
      71.736026,
      33.979051
    ],
    [
      71.737249,
      33.980101
    ],
    [
      71.738,
      33.979656
    ],
    [
      71.738322,
      33.977788
    ],
    [
      71.739502,
      33.972876
    ],
    [
      71.741369,
      33.966968
    ],
    [
      71.742656,
      33.965384
    ],
    [
      71.741068,
      33.958266
    ],
    [
      71.742614,
      33.954795
    ],
    [
      71.744758,
      33.951325
    ],
    [
      71.747712,
      33.946545
    ],
    [
      71.749987,
      33.940991
    ],
    [
      71.746661,
      33.93784
    ],
    [
      71.73192,
      33.937145
    ],
    [
      71.723401,
      33.93111
    ],
    [
      71.721856,
      33.934083
    ],
    [
      71.720504,
      33.938303
    ],
    [
      71.719002,
      33.939958
    ],
    [
      71.714024,
      33.943572
    ],
    [
      71.709625,
      33.941934
    ],
    [
      71.705162,
      33.942041
    ],
    [
      71.699969,
      33.938125
    ],
    [
      71.697029,
      33.932481
    ],
    [
      71.697029,
      33.929859
    ],
    [
      71.702158,
      33.924678
    ],
    [
      71.705999,
      33.919889
    ],
    [
      71.709689,
      33.917075
    ],
    [
      71.714818,
      33.910683
    ],
    [
      71.717951,
      33.90502
    ],
    [
      71.721684,
      33.900852
    ],
    [
      71.723873,
      33.89485
    ],
    [
      71.720139,
      33.891056
    ],
    [
      71.727285,
      33.891158
    ],
    [
      71.731962,
      33.891782
    ],
    [
      71.735911,
      33.889484
    ],
    [
      71.738872,
      33.883891
    ],
    [
      71.744193,
      33.880898
    ],
    [
      71.745524,
      33.877852
    ],
    [
      71.749816,
      33.869756
    ],
    [
      71.748958,
      33.866905
    ],
    [
      71.748679,
      33.861703
    ],
    [
      71.749151,
      33.858549
    ],
    [
      71.750524,
      33.854664
    ],
    [
      71.749816,
      33.853025
    ],
    [
      71.75031,
      33.848374
    ],
    [
      71.75031,
      33.847073
    ],
    [
      71.74855,
      33.842385
    ],
    [
      71.738723,
      33.839498
    ],
    [
      71.734302,
      33.830747
    ],
    [
      71.735976,
      33.827396
    ],
    [
      71.735418,
      33.824312
    ],
    [
      71.734495,
      33.823242
    ],
    [
      71.734603,
      33.820907
    ],
    [
      71.732865,
      33.819962
    ],
    [
      71.734624,
      33.81645
    ],
    [
      71.732895,
      33.813925
    ],
    [
      71.735126,
      33.813212
    ],
    [
      71.736757,
      33.812677
    ],
    [
      71.740083,
      33.810092
    ],
    [
      71.743816,
      33.805635
    ],
    [
      71.745168,
      33.802229
    ],
    [
      71.746735,
      33.798966
    ],
    [
      71.749245,
      33.794829
    ],
    [
      71.75206,
      33.792318
    ],
    [
      71.792358,
      33.779317
    ],
    [
      71.816312,
      33.769569
    ],
    [
      71.818973,
      33.766091
    ],
    [
      71.82481,
      33.76172
    ],
    [
      71.829788,
      33.756975
    ],
    [
      71.834487,
      33.754531
    ],
    [
      71.8391,
      33.749214
    ],
    [
      71.848392,
      33.744647
    ],
    [
      71.849765,
      33.738205
    ],
    [
      71.849743,
      33.736564
    ],
    [
      71.851996,
      33.722912
    ],
    [
      71.845967,
      33.715809
    ],
    [
      71.833178,
      33.702635
    ],
    [
      71.82629,
      33.694888
    ],
    [
      71.821723,
      33.69438
    ],
    [
      71.820346,
      33.694227
    ],
    [
      71.810562,
      33.686318
    ],
    [
      71.798438,
      33.677872
    ],
    [
      71.793299,
      33.677588
    ],
    [
      71.788964,
      33.677802
    ],
    [
      71.785831,
      33.679177
    ],
    [
      71.782441,
      33.680124
    ],
    [
      71.77654,
      33.679302
    ],
    [
      71.775274,
      33.681391
    ],
    [
      71.773,
      33.681963
    ],
    [
      71.770468,
      33.684284
    ],
    [
      71.768386,
      33.683998
    ],
    [
      71.766326,
      33.684337
    ],
    [
      71.763451,
      33.685748
    ],
    [
      71.76255,
      33.687033
    ],
    [
      71.758473,
      33.692122
    ],
    [
      71.756112,
      33.692479
    ],
    [
      71.752615,
      33.69305
    ],
    [
      71.749825,
      33.693032
    ],
    [
      71.747186,
      33.692497
    ],
    [
      71.746478,
      33.690997
    ],
    [
      71.744718,
      33.688301
    ],
    [
      71.736779,
      33.685927
    ],
    [
      71.7362,
      33.685052
    ],
    [
      71.7365,
      33.683873
    ],
    [
      71.738775,
      33.68323
    ],
    [
      71.740384,
      33.68298
    ],
    [
      71.741822,
      33.681713
    ],
    [
      71.742079,
      33.680409
    ],
    [
      71.74474,
      33.677624
    ],
    [
      71.742487,
      33.674802
    ],
    [
      71.741779,
      33.673106
    ],
    [
      71.739933,
      33.670409
    ],
    [
      71.737101,
      33.669427
    ],
    [
      71.733432,
      33.667552
    ],
    [
      71.730792,
      33.666391
    ],
    [
      71.725685,
      33.664766
    ],
    [
      71.723454,
      33.663891
    ],
    [
      71.719913,
      33.663123
    ],
    [
      71.715815,
      33.662248
    ],
    [
      71.712274,
      33.661498
    ],
    [
      71.710536,
      33.662855
    ],
    [
      71.708004,
      33.663766
    ],
    [
      71.700494,
      33.661194
    ],
    [
      71.695945,
      33.65864
    ],
    [
      71.693241,
      33.657961
    ],
    [
      71.688564,
      33.657497
    ],
    [
      71.685946,
      33.658979
    ],
    [
      71.68468,
      33.661783
    ],
    [
      71.683564,
      33.666373
    ],
    [
      71.68129,
      33.668141
    ],
    [
      71.682727,
      33.668981
    ],
    [
      71.685603,
      33.671445
    ],
    [
      71.687019,
      33.675177
    ],
    [
      71.687362,
      33.676874
    ],
    [
      71.680753,
      33.678802
    ],
    [
      71.679723,
      33.682338
    ],
    [
      71.681762,
      33.684195
    ],
    [
      71.692383,
      33.691466
    ],
    [
      71.69558,
      33.693805
    ],
    [
      71.698928,
      33.697572
    ],
    [
      71.700795,
      33.698768
    ],
    [
      71.704001,
      33.70145
    ],
    [
      71.704593,
      33.701945
    ],
    [
      71.702425,
      33.703695
    ],
    [
      71.702962,
      33.705337
    ],
    [
      71.703927,
      33.707229
    ],
    [
      71.70146,
      33.708425
    ],
    [
      71.699142,
      33.70971
    ],
    [
      71.697297,
      33.709871
    ],
    [
      71.69455,
      33.708907
    ],
    [
      71.692642,
      33.708513
    ],
    [
      71.691439,
      33.708264
    ],
    [
      71.689654,
      33.708452
    ],
    [
      71.688885,
      33.708532
    ],
    [
      71.687877,
      33.709817
    ],
    [
      71.687633,
      33.70988
    ],
    [
      71.686482,
      33.710174
    ],
    [
      71.683113,
      33.709335
    ],
    [
      71.680388,
      33.708782
    ],
    [
      71.676376,
      33.70789
    ],
    [
      71.673672,
      33.706229
    ],
    [
      71.673972,
      33.704319
    ],
    [
      71.674638,
      33.702891
    ],
    [
      71.674831,
      33.701785
    ],
    [
      71.673264,
      33.70066
    ],
    [
      71.669252,
      33.699285
    ],
    [
      71.666591,
      33.697786
    ],
    [
      71.66393,
      33.698018
    ],
    [
      71.661656,
      33.697554
    ],
    [
      71.661892,
      33.696875
    ],
    [
      71.661656,
      33.695804
    ],
    [
      71.659832,
      33.696036
    ],
    [
      71.656635,
      33.696697
    ],
    [
      71.653051,
      33.697804
    ],
    [
      71.650777,
      33.698696
    ],
    [
      71.649719,
      33.698651
    ],
    [
      71.647429,
      33.698553
    ],
    [
      71.64479,
      33.695947
    ],
    [
      71.643846,
      33.694536
    ],
    [
      71.642773,
      33.692573
    ],
    [
      71.641013,
      33.689948
    ],
    [
      71.637943,
      33.690927
    ],
    [
      71.63743,
      33.691091
    ],
    [
      71.634941,
      33.690234
    ],
    [
      71.631744,
      33.690752
    ],
    [
      71.629834,
      33.68968
    ],
    [
      71.628096,
      33.68777
    ],
    [
      71.625221,
      33.686717
    ],
    [
      71.621981,
      33.685342
    ],
    [
      71.618998,
      33.685324
    ],
    [
      71.61668,
      33.685102
    ],
    [
      71.616015,
      33.685038
    ],
    [
      71.614749,
      33.684253
    ],
    [
      71.613183,
      33.683895
    ],
    [
      71.61035,
      33.684003
    ],
    [
      71.606638,
      33.684842
    ],
    [
      71.606037,
      33.684645
    ],
    [
      71.60166,
      33.683645
    ],
    [
      71.599128,
      33.684485
    ],
    [
      71.59636,
      33.682806
    ],
    [
      71.591918,
      33.683271
    ],
    [
      71.588807,
      33.682824
    ],
    [
      71.587412,
      33.681449
    ],
    [
      71.58488,
      33.679021
    ],
    [
      71.581275,
      33.680217
    ],
    [
      71.580331,
      33.682414
    ],
    [
      71.579709,
      33.68386
    ],
    [
      71.578336,
      33.684556
    ],
    [
      71.574731,
      33.685056
    ],
    [
      71.570847,
      33.686413
    ],
    [
      71.570611,
      33.687663
    ],
    [
      71.570589,
      33.689448
    ],
    [
      71.569281,
      33.69168
    ],
    [
      71.567328,
      33.696572
    ],
    [
      71.566534,
      33.696518
    ],
    [
      71.564495,
      33.695625
    ],
    [
      71.560697,
      33.695268
    ],
    [
      71.560526,
      33.698196
    ],
    [
      71.557071,
      33.701481
    ],
    [
      71.556749,
      33.70323
    ],
    [
      71.554668,
      33.703695
    ],
    [
      71.553166,
      33.703766
    ],
    [
      71.550247,
      33.703016
    ],
    [
      71.546771,
      33.700963
    ],
    [
      71.545977,
      33.702766
    ],
    [
      71.544561,
      33.706569
    ],
    [
      71.545541,
      33.711618
    ],
    [
      71.54582,
      33.713974
    ],
    [
      71.547922,
      33.716294
    ],
    [
      71.549403,
      33.717812
    ],
    [
      71.549553,
      33.719846
    ],
    [
      71.549167,
      33.722737
    ],
    [
      71.547987,
      33.72545
    ],
    [
      71.54715,
      33.727627
    ],
    [
      71.547468,
      33.729464
    ],
    [
      71.538606,
      33.735692
    ],
    [
      71.528478,
      33.735889
    ],
    [
      71.520238,
      33.740403
    ],
    [
      71.515067,
      33.739725
    ],
    [
      71.513931,
      33.739881
    ],
    [
      71.512193,
      33.740667
    ],
    [
      71.504317,
      33.744382
    ],
    [
      71.495888,
      33.749755
    ],
    [
      71.497626,
      33.758746
    ],
    [
      71.499643,
      33.766114
    ],
    [
      71.499232,
      33.767736
    ],
    [
      71.501622,
      33.771858
    ],
    [
      71.507867,
      33.774409
    ],
    [
      71.511321,
      33.777227
    ],
    [
      71.517008,
      33.780491
    ],
    [
      71.51866,
      33.782685
    ],
    [
      71.522215,
      33.78977
    ],
    [
      71.527172,
      33.794585
    ],
    [
      71.529918,
      33.799506
    ],
    [
      71.530133,
      33.803875
    ],
    [
      71.532236,
      33.809188
    ],
    [
      71.535884,
      33.814768
    ],
    [
      71.537278,
      33.818601
    ],
    [
      71.540905,
      33.828209
    ],
    [
      71.536981,
      33.832805
    ],
    [
      71.535776,
      33.834216
    ],
    [
      71.531013,
      33.839171
    ],
    [
      71.528931,
      33.842255
    ],
    [
      71.526314,
      33.846122
    ],
    [
      71.522065,
      33.849668
    ],
    [
      71.520906,
      33.851771
    ],
    [
      71.518117,
      33.855656
    ],
    [
      71.515756,
      33.858649
    ],
    [
      71.508332,
      33.867184
    ],
    [
      71.507173,
      33.867932
    ],
    [
      71.504384,
      33.872262
    ],
    [
      71.500993,
      33.876217
    ],
    [
      71.501015,
      33.879869
    ],
    [
      71.488376,
      33.891821
    ],
    [
      71.481209,
      33.89859
    ],
    [
      71.479879,
      33.902597
    ],
    [
      71.478077,
      33.90664
    ],
    [
      71.47563,
      33.910949
    ],
    [
      71.47224,
      33.914333
    ],
    [
      71.466447,
      33.917431
    ],
    [
      71.466318,
      33.918927
    ],
    [
      71.466597,
      33.922648
    ],
    [
      71.466833,
      33.924838
    ],
    [
      71.464837,
      33.926654
    ],
    [
      71.462305,
      33.926886
    ],
    [
      71.45825,
      33.929093
    ],
    [
      71.456619,
      33.931995
    ],
    [
      71.456834,
      33.936197
    ],
    [
      71.456147,
      33.939508
    ],
    [
      71.454023,
      33.941021
    ],
    [
      71.450117,
      33.941929
    ],
    [
      71.447414,
      33.941751
    ],
    [
      71.445182,
      33.941271
    ],
    [
      71.439925,
      33.939366
    ],
    [
      71.436299,
      33.937692
    ],
    [
      71.434706,
      33.93812
    ],
    [
      71.433891,
      33.942179
    ],
    [
      71.431058,
      33.945526
    ],
    [
      71.426809,
      33.950207
    ],
    [
      71.418613,
      33.955209
    ],
    [
      71.412841,
      33.96021
    ],
    [
      71.411961,
      33.962025
    ],
    [
      71.411939,
      33.967275
    ],
    [
      71.414042,
      33.974162
    ],
    [
      71.41475,
      33.976778
    ],
    [
      71.413441,
      33.979429
    ],
    [
      71.412283,
      33.984731
    ],
    [
      71.411017,
      33.988557
    ],
    [
      71.403398,
      33.997812
    ],
    [
      71.407891,
      34.004812
    ],
    [
      71.407245,
      34.008939
    ],
    [
      71.397932,
      34.017868
    ],
    [
      71.389049,
      34.023595
    ],
    [
      71.38686,
      34.024324
    ],
    [
      71.387933,
      34.027329
    ],
    [
      71.387697,
      34.029979
    ],
    [
      71.38568,
      34.033393
    ],
    [
      71.380058,
      34.040613
    ],
    [
      71.368836,
      34.054018
    ],
    [
      71.360338,
      34.058818
    ],
    [
      71.357712,
      34.067074
    ],
    [
      71.359155,
      34.072545
    ]
  ]
],
  null,
  false
);

// Boundary-area reductions and map rendering are deferred to MASK_QA mode.
// Keeping them out of production runs prevents avoidable console evaluations
// and browser-side map-tile requests while export tasks are being assembled.

// ─────────────────────────────────────────────────────────────
// 2) CONFIGURATION
// Optimized lightweight orchestration; scientific v35a parameters are unchanged.
// ─────────────────────────────────────────────────────────────

var YEAR_START  = 2013;
var YEAR_END    = 2020;
var MONTH_START = 5;   // May
var MONTH_END   = 9;   // September

// Cloud cover thresholds (% land cloud cover)
// [D-2] Three distinct, NON-OVERLAPPING tiers
var CLOUD_PRIMARY    = 20;   // T1 primary:    cloud < 20%
var CLOUD_SUPPLEMENT = 50;   // T1 supplement: 20% ≤ cloud < 50%
var CLOUD_EMERGENCY  = 80;   // T2 emergency:  cloud < 80%

var NODATA_VALUE  = -9999;
var EXPORT_FOLDER = 'GEE_Peshawar_TimeSeries_V35A_OSM_UNIFIED_STRIPE_CONTROL';

var YEARS = ee.List.sequence(YEAR_START, YEAR_END);
var YEAR_COUNT = YEAR_END - YEAR_START + 1;
var STUDY_PERIOD_TAG   = YEAR_START + '_' + YEAR_END;
var STUDY_PERIOD_LABEL = YEAR_START + '–' + YEAR_END;

var REFERENCE_YEAR_START = 2000;
var REFERENCE_YEAR_END   = 2025;
var REFERENCE_MONTH_START = MONTH_START;
var REFERENCE_MONTH_END   = MONTH_END;

// Optional ST quality controls (Collection 2 Level-2 ST_QA and ST_CDIST bands)
var USE_ST_QUALITY_MASK = true;
var ST_QA_MAX_C         = 2.0;    // Maximum ST uncertainty (°C)
var ST_CDIST_MIN_KM     = 0.10;   // Minimum cloud distance (km)

// Compound stress indicator thresholds — [B-4]
var STRESS_LST_PERCENTILE  = 90;
var STRESS_NDVI_PERCENTILE = 10;

var NDVI_PCTL_NAME = 'NDVI_p'        + STRESS_NDVI_PERCENTILE;
var LST_PCTL_NAME  = 'LST_Celsius_p' + STRESS_LST_PERCENTILE;

// Chronic stress criteria
var CHRONIC_PERSISTENCE_THRESHOLD = 0.50;
var CHRONIC_MIN_STRESS_YEARS      = 3;

// Unified weak-year / stripe-risk rescue policy [v35a-UNIFIED-1]
// Known weak or visually stripe-risk years are handled inside the production shard
// scripts. No separate weak-year rerun script is needed for normal production.
// Rescue remains same-year only; T2 rescue is disabled analytically by default
// because earlier successful recovery came from relaxed same-year Tier-1 support,
// while T2/very-cloudy support can introduce seam artifacts.
var ENABLE_HARD_RESCUE       = true;
var HARD_RESCUE_YEARS_CLIENT = [2003, 2004, 2005, 2006, 2007, 2008, 2010, 2011, 2012, 2016, 2021, 2023, 2024, 2025];
var HARD_RESCUE_YEARS        = ee.List(HARD_RESCUE_YEARS_CLIENT);
var WEAK_OR_STRIPE_RISK_YEARS_CLIENT = HARD_RESCUE_YEARS_CLIENT;
var WEAK_OR_STRIPE_RISK_YEARS        = ee.List(WEAK_OR_STRIPE_RISK_YEARS_CLIENT);
var RESCUE_MONTH_START       = 1;
var RESCUE_MONTH_END         = 12;
var RESCUE_T1_CLOUD_MAX      = CLOUD_SUPPLEMENT;
var RESCUE_T2_CLOUD_MAX      = 100;
var ENABLE_RESCUE_T2_ANALYTICAL = false;  // keep T2 out of analytical NDVI/LST unless manually changed

// [SLC-1] L7 SLC-OFF / STRIPE-RISK PARAMETERS
// [v34-STRIPE-2] Do not focal-fill L7 SLC gaps into analytical values.
// The previous fill-then-mask approach could still leave visually structured
// edge/seam behavior. v34 computes a separate risk band and masks the risk zone.
var APPLY_L7_SLC_FILL = false;
var SLC_FILL_RADIUS   = 3;      // retained only for legacy fill helper, normally inactive in v34
var SLC_FILL_ITERS    = 3;      // retained only for legacy fill helper, normally inactive in v34
var MASK_L7_SLC_GAP_RISK_FROM_ANALYSIS = true;
var L7_SLC_RISK_BUFFER_PIXELS = 3;  // 3 pixels = 90 m buffer around detected SLC-risk gaps

// [v34-STRIPE-1] Select one analytical sensor per year; do not patch holes
// with another sensor unless the preferred sensor fails the support threshold.
var STRIPE_SAFE_SENSOR_PRECEDENCE = true;
var STRICT_YEAR_SENSOR_SELECTION = true;
var STRICT_SENSOR_MIN_VALID_PCT = 80;
var EXCLUDE_L7_SLC_FILLED_FROM_ANALYSIS = true;

// ─────────────────────────────────────────────────────────────
// LIGHTWEIGHT INCREMENTAL EXECUTION [v35a-LIGHT-1]
// ─────────────────────────────────────────────────────────────
// Run exactly one product family at a time. This prevents the Code Editor from
// serializing annual rasters, coverage reductions, statistics and stress
// persistence into one oversized graph.
//
// Recommended sequence:
//   1) MASK_QA
//   2) ANNUAL_NDVI_LST       (two tasks per year; required by Phase 2)
//   3) ANNUAL_QA_COMPOSITE   (optional QA stack; one task per year)
//   4) COVERAGE_REPORT
//   5) ANNUAL_STATS
//   6) STRESS_PRODUCTS       (only if required)
//   7) SENSOR_DIAGNOSTICS    (transition-year checks/split rasters)
//
// Additional optional modes: TREND_STACK, LST_ZSCORE, COUPLING_LATTICE.
var RUN_MODE = 'ANNUAL_NDVI_LST';

// Annual raster modes default to a three-year batch (maximum six tasks for
// NDVI/LST). Advance these two values and rerun until the shard is complete.
// Metadata and multi-year statistical modes always use the full shard.
var ANNUAL_BATCH_START = YEAR_START;
var ANNUAL_BATCH_END = Math.min(YEAR_START + 2, YEAR_END);
var ANNUAL_BATCH_YEAR_COUNT = ANNUAL_BATCH_END - ANNUAL_BATCH_START + 1;

if (ANNUAL_BATCH_START < YEAR_START || ANNUAL_BATCH_END > YEAR_END || ANNUAL_BATCH_START > ANNUAL_BATCH_END) {
  throw new Error(
    'Invalid annual batch ' + ANNUAL_BATCH_START + '-' + ANNUAL_BATCH_END +
    ' for shard ' + YEAR_START + '-' + YEAR_END
  );
}

var VALID_RUN_MODES = [
  'MASK_QA',
  'ANNUAL_NDVI_LST',
  'ANNUAL_QA_COMPOSITE',
  'COVERAGE_REPORT',
  'ANNUAL_STATS',
  'STRESS_PRODUCTS',
  'SENSOR_DIAGNOSTICS',
  'TREND_STACK',
  'LST_ZSCORE',
  'COUPLING_LATTICE'
];

if (VALID_RUN_MODES.indexOf(RUN_MODE) === -1) {
  throw new Error('Invalid RUN_MODE: ' + RUN_MODE + '. Use one of: ' + VALID_RUN_MODES.join(', '));
}

// Code Editor stability: map layers stay off during production exports.
var SHOW_DIAGNOSTIC_LAYERS = false;

// Product-family flags are derived from RUN_MODE. Do not enable several heavy
// branches manually in the same execution.
var EXPORT_ANNUAL_NDVI_LST       = RUN_MODE === 'ANNUAL_NDVI_LST';
var EXPORT_ANNUAL_QA_COMPOSITE   = RUN_MODE === 'ANNUAL_QA_COMPOSITE';
var EXPORT_ANNUAL_PRODUCTS       = EXPORT_ANNUAL_NDVI_LST || EXPORT_ANNUAL_QA_COMPOSITE;
var EXPORT_COVERAGE_REPORT_CSV   = RUN_MODE === 'COVERAGE_REPORT';
var EXPORT_ANNUAL_STATS_CSV      = RUN_MODE === 'ANNUAL_STATS';
var EXPORT_COMPOUND_STRESS       = RUN_MODE === 'STRESS_PRODUCTS';
var EXPORT_TREND_STACK           = RUN_MODE === 'TREND_STACK';
var EXPORT_LST_ZSCORE_STACK_120M = RUN_MODE === 'LST_ZSCORE';
var EXPORT_COUPLING_LATTICE_120M = RUN_MODE === 'COUPLING_LATTICE';
var HEAVY_EXPORT_FILE_DIMENSIONS = 1024;
var HEAVY_EXPORT_SHARD_SIZE      = 256;

var BUILD_COVERAGE_REPORT    = EXPORT_COVERAGE_REPORT_CSV;
var BUILD_ANNUAL_STATS       = EXPORT_ANNUAL_STATS_CSV;
var BUILD_COMPOUND_STRESS_QA = EXPORT_COMPOUND_STRESS || SHOW_DIAGNOSTIC_LAYERS;
var RUN_CROSS_SENSOR_DIAGNOSTICS = RUN_MODE === 'SENSOR_DIAGNOSTICS';

// Only modes that aggregate across years construct a shard-wide collection.
// Annual raster modes build one isolated year at a time in the export loop.
var BUILD_ANNUAL_COLLECTION =
  BUILD_COVERAGE_REPORT ||
  BUILD_ANNUAL_STATS ||
  BUILD_COMPOUND_STRESS_QA ||
  EXPORT_TREND_STACK ||
  EXPORT_LST_ZSCORE_STACK_120M ||
  EXPORT_COUPLING_LATTICE_120M;

// Expensive scene/fill/sensor provenance reductions are only required by the
// two metadata table modes.
var INCLUDE_AUDIT_METADATA = BUILD_COVERAGE_REPORT || BUILD_ANNUAL_STATS;

print('Lightweight RUN_MODE:', RUN_MODE);
print('Annual export batch:', ANNUAL_BATCH_START + '-' + ANNUAL_BATCH_END);
print('Shard-wide annual collection required:', BUILD_ANNUAL_COLLECTION);
print('Audit metadata reductions required:', INCLUDE_AUDIT_METADATA);


// ─────────────────────────────────────────────────────────────
// 3) HELPERS
// ─────────────────────────────────────────────────────────────

function safeGet(dict, key, fallback) {
  return ee.Dictionary(dict).get(key, fallback);
}

function safeDictNumber(dict, key, fallback) {
  var value = ee.Dictionary(dict).get(key);
  return ee.Number(ee.Algorithms.If(ee.Algorithms.IsEqual(value, null), fallback, value));
}

// [D-3] Safe band selector
function safeSelectBand(image, bandName, defaultValue) {
  return ee.Image(ee.Algorithms.If(
    image.bandNames().contains(bandName),
    image.select(bandName),
    ee.Image.constant(defaultValue).rename(bandName)
  ));
}

// Stable acquisition identifier for deduplication across pools.
function getSceneId(image) {
  image = ee.Image(image);
  var props = image.propertyNames();
  return ee.String(ee.Algorithms.If(
    props.contains('LANDSAT_SCENE_ID'),
    image.get('LANDSAT_SCENE_ID'),
    ee.Algorithms.If(
      props.contains('LANDSAT_PRODUCT_ID'),
      image.get('LANDSAT_PRODUCT_ID'),
      image.get('system:index')
    )
  ));
}

// [SLC-1] L7 SLC-off within-scene focal gap-fill.
function fillL7SlcGaps(image, fillMask, bandList) {
  var src = image.select(bandList).toFloat();
  var originalValid = src.mask().reduce(ee.Reducer.min()).unmask(0);

  var filled = src.focal_mean({
    radius:     SLC_FILL_RADIUS,
    kernelType: 'square',
    units:      'pixels',
    iterations: SLC_FILL_ITERS
  });

  var canInterpolate = filled.select(bandList[0]).mask()
    .and(filled.select(bandList[1]).mask());

  var fillTarget = fillMask
    .and(originalValid.eq(0))
    .and(canInterpolate);

  var replaced = src
    .unmask(0)
    .where(fillTarget, filled)
    .updateMask(originalValid.or(fillTarget))
    .toFloat();

  var actualFilled = replaced.mask().reduce(ee.Reducer.min())
    .and(originalValid.eq(0))
    .and(fillTarget)
    .rename('L7_SLC_FillSupport')
    .toByte();

  return {
    image: replaced,
    fillMask: actualFilled
  };
}

// ── [v27-QA-1] ACQUISITION-AWARE OBSERVATION COUNT ────────────────────────
// Merges all pools, groups images by stable scene_id, unions the valid NDVI
// mask across duplicate strict/relaxed versions of the same acquisition using
// per-scene max(), then sums those per-acquisition masks.
// This keeps ObservationCount acquisition-aware without the old saveAll join.
function countObservations(primaryYear, supplementYear, emergencyYear, rescueT1Year, rescueT2Year) {
  var zeroObs = ee.Image.constant(0).rename('ObservationCount').clip(studyArea)
    .clamp(0, 255)
    .toUint8();

  var mergedPools = ee.ImageCollection(primaryYear)
    .merge(supplementYear)
    .merge(emergencyYear)
    .merge(rescueT1Year)
    .merge(rescueT2Year);

  var sceneIds = ee.List(mergedPools.aggregate_array('scene_id')).distinct();

  var obsImages = ee.ImageCollection.fromImages(sceneIds.map(function(sceneId) {
    sceneId = ee.String(sceneId);

    var perSceneUnion = ee.ImageCollection(
      mergedPools
        .filter(ee.Filter.eq('scene_id', sceneId))
        .map(function(img) {
          return ee.Image(img).select('NDVI').mask()
            .rename('ObservationCount')
            .unmask(0)
            .clamp(0, 1)
            .toUint8();
        })
    ).max();

    return ee.Image(perSceneUnion)
      .rename('ObservationCount')
      .clip(studyArea)
      .clamp(0, 1)
      .toUint8();
  }));

  return ee.ImageCollection(obsImages.merge(ee.ImageCollection([zeroObs])))
    .sum()
    .rename('ObservationCount')
    .clip(studyArea)
    .clamp(0, 255)
    .toUint8();
}

function distinctSceneCount(collection) {
  return ee.ImageCollection(collection).distinct(['scene_id']).size();
}

function additionalDistinctSceneCount(baseCollection, extraCollection) {
  baseCollection = ee.ImageCollection(baseCollection);
  extraCollection = ee.ImageCollection(extraCollection);

  var baseDistinct  = distinctSceneCount(baseCollection);
  var unionDistinct = distinctSceneCount(baseCollection.merge(extraCollection));

  return unionDistinct.subtract(baseDistinct).max(0);
}

// [v27-QA-2] Distinct scene-count helpers are restored using scene_id-based
// collection distinct() counts. In shard mode this is light enough to keep
// the metadata defensible without recreating the old full-graph memory blowup.

// Collection builders (Section 5 uses these)
function buildCollection(collectionId, startYear, endYear, cloudMax, prepFn) {
  if (startYear > endYear) {
    return emptyPreparedCollection();
  }
  return ee.ImageCollection(collectionId)
    .filterBounds(studyArea)
    .filter(ee.Filter.calendarRange(startYear, endYear, 'year'))
    .filter(ee.Filter.calendarRange(MONTH_START, MONTH_END, 'month'))
    .filter(ee.Filter.lt('CLOUD_COVER', cloudMax))
    .filter(ee.Filter.eq('PROCESSING_LEVEL', 'L2SP'))
    .map(prepFn);
}

// [D-2] Tier-1 SUPPLEMENTAL: 20% ≤ cloud < 50% (non-overlapping with primary)
function buildCollectionRange(collectionId, startYear, endYear, cloudMin, cloudMax, prepFn) {
  if (startYear > endYear) {
    return emptyPreparedCollection();
  }
  return ee.ImageCollection(collectionId)
    .filterBounds(studyArea)
    .filter(ee.Filter.calendarRange(startYear, endYear, 'year'))
    .filter(ee.Filter.calendarRange(MONTH_START, MONTH_END, 'month'))
    .filter(ee.Filter.gte('CLOUD_COVER', cloudMin))
    .filter(ee.Filter.lt('CLOUD_COVER', cloudMax))
    .filter(ee.Filter.eq('PROCESSING_LEVEL', 'L2SP'))
    .map(prepFn);
}

// Tier-2 emergency collection
function buildT2Collection(collectionId, startYear, endYear, cloudMax, prepFn) {
  if (startYear > endYear) {
    return emptyPreparedCollection();
  }
  return ee.ImageCollection(collectionId)
    .filterBounds(studyArea)
    .filter(ee.Filter.calendarRange(startYear, endYear, 'year'))
    .filter(ee.Filter.calendarRange(MONTH_START, MONTH_END, 'month'))
    .filter(ee.Filter.lt('CLOUD_COVER', cloudMax))
    .filter(ee.Filter.eq('PROCESSING_LEVEL', 'L2SP'))
    .map(prepFn);
}

// Window-specific collection builders (used by hard rescue pools)
function buildCollectionWindow(collectionId, startYear, endYear,
                               monthStart, monthEnd, cloudMax, prepFn) {
  if (startYear > endYear) {
    return emptyPreparedCollection();
  }
  return ee.ImageCollection(collectionId)
    .filterBounds(studyArea)
    .filter(ee.Filter.calendarRange(startYear, endYear, 'year'))
    .filter(ee.Filter.calendarRange(monthStart, monthEnd, 'month'))
    .filter(ee.Filter.lt('CLOUD_COVER', cloudMax))
    .filter(ee.Filter.eq('PROCESSING_LEVEL', 'L2SP'))
    .map(prepFn);
}

function buildT2CollectionWindow(collectionId, startYear, endYear,
                                 monthStart, monthEnd, cloudMax, prepFn) {
  if (startYear > endYear) {
    return emptyPreparedCollection();
  }
  return ee.ImageCollection(collectionId)
    .filterBounds(studyArea)
    .filter(ee.Filter.calendarRange(startYear, endYear, 'year'))
    .filter(ee.Filter.calendarRange(monthStart, monthEnd, 'month'))
    .filter(ee.Filter.lt('CLOUD_COVER', cloudMax))
    .filter(ee.Filter.eq('PROCESSING_LEVEL', 'L2SP'))
    .map(prepFn);
}

function emptyPreparedCollection() {
  return ee.ImageCollection([]);
}

function maskedTemplateForBands(bandNames) {
  bandNames = ee.List(bandNames);
  return ee.Image.constant(ee.List.repeat(0, bandNames.length()))
    .rename(bandNames)
    .toFloat()
    .updateMask(ee.Image.constant(0));
}

function safeMedianForBands(collection, bandNames) {
  bandNames = ee.List(bandNames);
  var standardized = ee.ImageCollection(collection).map(function(img) {
    return ee.Image(img).select(bandNames).toFloat();
  });
  return standardized
    .merge(ee.ImageCollection([maskedTemplateForBands(bandNames)]))
    .median()
    .toFloat();
}

function makeSensorOnlyNdviComposite(primaryYear, supplementYear, emergencyYear, rescueT1Year, rescueT2Year) {
  var primaryNdvi    = safeMedianForBands(primaryYear,    ['NDVI']).clip(studyArea).select(['NDVI']);
  var supplementNdvi = safeMedianForBands(supplementYear, ['NDVI']).clip(studyArea).select(['NDVI']);
  var emergencyNdvi  = safeMedianForBands(emergencyYear,  ['NDVI']).clip(studyArea).select(['NDVI']);
  var rescueT1Ndvi   = safeMedianForBands(rescueT1Year,   ['NDVI']).clip(studyArea).select(['NDVI']);
  var rescueT2Ndvi   = safeMedianForBands(rescueT2Year,   ['NDVI']).clip(studyArea).select(['NDVI']);

  return primaryNdvi
    .unmask(supplementNdvi, false)
    .unmask(emergencyNdvi, false)
    .unmask(rescueT1Ndvi, false)
    .unmask(rescueT2Ndvi, false)
    .select('NDVI')
    .toFloat();
}

function pooledMax(collection, bandName) {
  return collection.select(bandName)
    .merge(ee.ImageCollection([ee.Image.constant(0).rename(bandName).clip(studyArea)]))
    .max()
    .clip(studyArea);
}

function filterYear(collection, year) {
  return collection.filter(ee.Filter.calendarRange(year, year, 'year'));
}

function mergeCollectionsForYear(collectionArray, year) {
  var merged = filterYear(collectionArray[0], year);
  for (var i = 1; i < collectionArray.length; i++) {
    merged = merged.merge(filterYear(collectionArray[i], year));
  }
  return merged;
}

// [B-7] Redundant .rename() removed.
function buildYearNamedStack(collection, bandName) {
  var singleBandCollection = ee.ImageCollection(collection.map(function(img) {
    img = ee.Image(img);
    var yearStr = ee.Number(img.get('year')).format('%d');
    return img.select([bandName])
      .set('system:index', yearStr);
  }));
  return singleBandCollection.toBands();
}


// ─────────────────────────────────────────────────────────────
// 4) SENSOR-SPECIFIC PREPARATION
// ─────────────────────────────────────────────────────────────
// [G-5] LST SOURCE: USGS Collection 2 Level-2 Surface Temperature product
// (ST_B6 / ST_B10). MODTRAN-based atmospheric correction (Malakar et al. 2018).
// Scale: multiply × 0.00341802, add +149.0, subtract 273.15 for Celsius.
// THESIS ACTION: Revise §3.6 to cite Malakar et al. (2018). [G-5]

function prepL57Core(image, sensorName, applyStQualityMask) {
  var qa = image.select('QA_PIXEL');

  var fillBit      = qa.bitwiseAnd(1 << 0).neq(0);
  var dilatedCloud = qa.bitwiseAnd(1 << 1).neq(0);
  var cloudBit     = qa.bitwiseAnd(1 << 3).neq(0);
  var shadowBit    = qa.bitwiseAnd(1 << 4).neq(0);
  var snowBit      = qa.bitwiseAnd(1 << 5).neq(0);

  var qaMask = fillBit.not()
    .and(dilatedCloud.not())
    .and(cloudBit.not())
    .and(shadowBit.not())
    .and(snowBit.not());

  var satMask = image.select('QA_RADSAT').eq(0);

  var optical = image.select(['SR_B1','SR_B2','SR_B3','SR_B4','SR_B5','SR_B7'])
    .multiply(0.0000275).add(-0.2).clamp(0, 1);

  var stK  = image.select('ST_B6').multiply(0.00341802).add(149.0);
  var ndvi = optical.normalizedDifference(['SR_B4', 'SR_B3']).rename('NDVI');
  var lstC = stK.subtract(273.15).rename('LST_Celsius');

  var stQaC   = safeSelectBand(image, 'ST_QA',    0)
                  .multiply(0.01).rename('LST_Uncertainty_C');
  var stCdist = safeSelectBand(image, 'ST_CDIST', 10000)
                  .multiply(0.01).rename('Cloud_Distance_km');

  var core = ee.Image.cat([ndvi, lstC])
    .updateMask(qaMask)
    .updateMask(satMask);

  var qualityStQa    = stQaC.updateMask(core.select('NDVI').mask());
  var qualityStCdist = stCdist.updateMask(core.select('NDVI').mask());

  var slcFillSupportBand = ee.Image.constant(0).rename('L7_SLC_FillSupport').toByte()
    .updateMask(core.select('NDVI').mask());

  var l7SlcRiskBand = ee.Image.constant(0).rename('L7_SLC_Risk').toByte()
    .clip(studyArea);

  if (sensorName === 'L7') {
    var originalValidForRisk = core.select(['NDVI', 'LST_Celsius']).mask()
      .reduce(ee.Reducer.min()).unmask(0);

    var nonCloudGapRiskCandidate = originalValidForRisk.eq(0)
      .and(dilatedCloud.not())
      .and(cloudBit.not())
      .and(shadowBit.not())
      .and(snowBit.not())
      .and(satMask);

    var isSlcOffEraForRisk = ee.Date(image.get('system:time_start')).millis()
      .gte(ee.Date('2003-05-31').millis());

    var rawSlcRisk = nonCloudGapRiskCandidate
      .and(ee.Image.constant(ee.Number(isSlcOffEraForRisk)).eq(1));

    l7SlcRiskBand = rawSlcRisk
      .focal_max({
        radius:     L7_SLC_RISK_BUFFER_PIXELS,
        kernelType: 'square',
        units:      'pixels',
        iterations: 1
      })
      .rename('L7_SLC_Risk')
      .unmask(0)
      .clip(studyArea)
      .toByte();

    if (MASK_L7_SLC_GAP_RISK_FROM_ANALYSIS) {
      core = core.updateMask(l7SlcRiskBand.unmask(0).neq(1));
      qualityStQa = qualityStQa.updateMask(core.select('NDVI').mask());
      qualityStCdist = qualityStCdist.updateMask(core.select('NDVI').mask());
    }
  }

  if (sensorName === 'L7' && APPLY_L7_SLC_FILL) {
    var originalValid = core.select(['NDVI', 'LST_Celsius']).mask()
      .reduce(ee.Reducer.min()).unmask(0);

    var nonCloudGapCandidate = originalValid.eq(0)
      .and(dilatedCloud.not())
      .and(cloudBit.not())
      .and(shadowBit.not())
      .and(snowBit.not())
      .and(satMask);

    var isSlcOffEra = ee.Date(image.get('system:time_start')).millis()
      .gte(ee.Date('2003-05-31').millis());

    var slcGapMask = nonCloudGapCandidate
      .and(ee.Image.constant(ee.Number(isSlcOffEra)).eq(1));

    var fillResult = fillL7SlcGaps(core, slcGapMask, ['NDVI', 'LST_Celsius']);
    var fillMaskBool = fillResult.fillMask.unmask(0).eq(1);

    core = fillResult.image;

    if (EXCLUDE_L7_SLC_FILLED_FROM_ANALYSIS) {
      core = core.updateMask(fillMaskBool.not());
    }

    qualityStQa = stQaC.unmask(0)
      .where(fillMaskBool, 0)
      .rename('LST_Uncertainty_C')
      .updateMask(core.select('NDVI').mask());

    qualityStCdist = stCdist.unmask(100)
      .where(fillMaskBool, 100)
      .rename('Cloud_Distance_km')
      .updateMask(core.select('NDVI').mask());

    slcFillSupportBand = fillResult.fillMask
      .updateMask(core.select('NDVI').mask())
      .toByte();
  }

  var out = core
    .addBands(qualityStQa)
    .addBands(qualityStCdist);

  if (applyStQualityMask) {
    out = out
      .updateMask(out.select('LST_Uncertainty_C').lte(ST_QA_MAX_C))
      .updateMask(out.select('Cloud_Distance_km').gte(ST_CDIST_MIN_KM));
  }

  out = out.select(['NDVI', 'LST_Celsius', 'LST_Uncertainty_C', 'Cloud_Distance_km']).toFloat();
  slcFillSupportBand = slcFillSupportBand.unmask(0).clip(studyArea).toByte();
  l7SlcRiskBand = l7SlcRiskBand.unmask(0).clip(studyArea).toByte();

  return out
    .addBands(slcFillSupportBand)
    .addBands(l7SlcRiskBand)
    .copyProperties(image, image.propertyNames())
    .set('sensor', sensorName)
    .set('scene_id', getSceneId(image));
}

function prepL5(image)        { return prepL57Core(image, 'L5', USE_ST_QUALITY_MASK);  }
function prepL7(image)        { return prepL57Core(image, 'L7', USE_ST_QUALITY_MASK);  }
function prepL5Relaxed(image) { return prepL57Core(image, 'L5', false); }
function prepL7Relaxed(image) { return prepL57Core(image, 'L7', false); }

function prepL89Core(image, sensorName, applyStQualityMask) {
  var qa = image.select('QA_PIXEL');

  var qaMask = qa.bitwiseAnd(1 << 0).eq(0)
    .and(qa.bitwiseAnd(1 << 1).eq(0))
    .and(qa.bitwiseAnd(1 << 2).eq(0))
    .and(qa.bitwiseAnd(1 << 3).eq(0))
    .and(qa.bitwiseAnd(1 << 4).eq(0))
    .and(qa.bitwiseAnd(1 << 5).eq(0));

  var satMask = image.select('QA_RADSAT').eq(0);

  var optical = image.select(['SR_B2','SR_B3','SR_B4','SR_B5','SR_B6','SR_B7'])
    .multiply(0.0000275).add(-0.2).clamp(0, 1);

  var stK  = image.select('ST_B10').multiply(0.00341802).add(149.0);
  var ndvi = optical.normalizedDifference(['SR_B5', 'SR_B4']).rename('NDVI');
  var lstC = stK.subtract(273.15).rename('LST_Celsius');

  var stQaC   = safeSelectBand(image, 'ST_QA',    0)
                  .multiply(0.01).rename('LST_Uncertainty_C');
  var stCdist = safeSelectBand(image, 'ST_CDIST', 10000)
                  .multiply(0.01).rename('Cloud_Distance_km');

  var out = ee.Image.cat([ndvi, lstC, stQaC, stCdist])
    .updateMask(qaMask)
    .updateMask(satMask);

  if (applyStQualityMask) {
    out = out
      .updateMask(stQaC.lte(ST_QA_MAX_C))
      .updateMask(stCdist.gte(ST_CDIST_MIN_KM));
  }

  out = out.select(['NDVI', 'LST_Celsius', 'LST_Uncertainty_C', 'Cloud_Distance_km']).toFloat();

  var slcFillSupportBand = ee.Image.constant(0).rename('L7_SLC_FillSupport').toByte()
    .updateMask(out.select('NDVI').mask());
  var l7SlcRiskBand = ee.Image.constant(0).rename('L7_SLC_Risk').toByte()
    .updateMask(out.select('NDVI').mask());

  return out
    .addBands(slcFillSupportBand)
    .addBands(l7SlcRiskBand)
    .copyProperties(image, image.propertyNames())
    .set('sensor', sensorName)
    .set('scene_id', getSceneId(image));
}

function prepL8(image)        { return prepL89Core(image, 'L8', USE_ST_QUALITY_MASK);  }
function prepL9(image)        { return prepL89Core(image, 'L9', USE_ST_QUALITY_MASK);  }
function prepL8Relaxed(image) { return prepL89Core(image, 'L8', false); }
function prepL9Relaxed(image) { return prepL89Core(image, 'L9', false); }


// ─────────────────────────────────────────────────────────────
// 5) COLLECTIONS: PRIMARY, SUPPLEMENT, EMERGENCY, RESCUE
// ─────────────────────────────────────────────────────────────

// L5 ended 2013; years in this shard (2013-2020) never enter the year<=2011 branch.
// Initialised here for code-structure parity with shard 1; they produce empty
// filtered results for 2013-2020 and add minimal deferred-graph overhead.
var L5_primary = buildCollection('LANDSAT/LT05/C02/T1_L2', 2000, 2011,    CLOUD_PRIMARY, prepL5);
var L7_primary = buildCollection('LANDSAT/LE07/C02/T1_L2', 2000, YEAR_END, CLOUD_PRIMARY, prepL7);
var L8_primary = buildCollection('LANDSAT/LC08/C02/T1_L2', 2013, YEAR_END, CLOUD_PRIMARY, prepL8);
var L9_primary = buildCollection('LANDSAT/LC09/C02/T1_L2', 2022, YEAR_END, CLOUD_PRIMARY, prepL9);

var L5_supplement = buildCollectionRange('LANDSAT/LT05/C02/T1_L2', 2000, 2011,    CLOUD_PRIMARY, CLOUD_SUPPLEMENT, prepL5); // inactive in this shard
var L7_supplement = buildCollectionRange('LANDSAT/LE07/C02/T1_L2', 2000, YEAR_END, CLOUD_PRIMARY, CLOUD_SUPPLEMENT, prepL7);
var L8_supplement = buildCollectionRange('LANDSAT/LC08/C02/T1_L2', 2013, YEAR_END, CLOUD_PRIMARY, CLOUD_SUPPLEMENT, prepL8);
var L9_supplement = buildCollectionRange('LANDSAT/LC09/C02/T1_L2', 2022, YEAR_END, CLOUD_PRIMARY, CLOUD_SUPPLEMENT, prepL9);

var L5_emergency = buildT2Collection('LANDSAT/LT05/C02/T2_L2', 2000, 2011,    CLOUD_EMERGENCY, prepL5); // inactive in this shard
var L7_emergency = buildT2Collection('LANDSAT/LE07/C02/T2_L2', 2000, YEAR_END, CLOUD_EMERGENCY, prepL7);
var L8_emergency = buildT2Collection('LANDSAT/LC08/C02/T2_L2', 2013, YEAR_END, CLOUD_EMERGENCY, prepL8);
var L9_emergency = buildT2Collection('LANDSAT/LC09/C02/T2_L2', 2022, YEAR_END, CLOUD_EMERGENCY, prepL9);

var allPrimary    = L5_primary.merge(L7_primary).merge(L8_primary).merge(L9_primary);
var allSupplement = L5_supplement.merge(L7_supplement).merge(L8_supplement).merge(L9_supplement);
var allEmergency  = L5_emergency.merge(L7_emergency).merge(L8_emergency).merge(L9_emergency);

// Hard rescue: Jan–Dec window, relaxed ST quality [H-1]
var L5_rescue_t1 = buildCollectionWindow('LANDSAT/LT05/C02/T1_L2', 2000, 2011, RESCUE_MONTH_START, RESCUE_MONTH_END, RESCUE_T1_CLOUD_MAX, prepL5Relaxed); // inactive
var L7_rescue_t1 = buildCollectionWindow('LANDSAT/LE07/C02/T1_L2', 2000, YEAR_END, RESCUE_MONTH_START, RESCUE_MONTH_END, RESCUE_T1_CLOUD_MAX, prepL7Relaxed);
var L8_rescue_t1 = buildCollectionWindow('LANDSAT/LC08/C02/T1_L2', 2013, YEAR_END, RESCUE_MONTH_START, RESCUE_MONTH_END, RESCUE_T1_CLOUD_MAX, prepL8Relaxed);
var L9_rescue_t1 = buildCollectionWindow('LANDSAT/LC09/C02/T1_L2', 2022, YEAR_END, RESCUE_MONTH_START, RESCUE_MONTH_END, RESCUE_T1_CLOUD_MAX, prepL9Relaxed);

var L5_rescue_t2 = buildT2CollectionWindow('LANDSAT/LT05/C02/T2_L2', 2000, 2011, RESCUE_MONTH_START, RESCUE_MONTH_END, RESCUE_T2_CLOUD_MAX, prepL5Relaxed); // inactive
var L7_rescue_t2 = buildT2CollectionWindow('LANDSAT/LE07/C02/T2_L2', 2000, YEAR_END, RESCUE_MONTH_START, RESCUE_MONTH_END, RESCUE_T2_CLOUD_MAX, prepL7Relaxed);
var L8_rescue_t2 = buildT2CollectionWindow('LANDSAT/LC08/C02/T2_L2', 2013, YEAR_END, RESCUE_MONTH_START, RESCUE_MONTH_END, RESCUE_T2_CLOUD_MAX, prepL8Relaxed);
var L9_rescue_t2 = buildT2CollectionWindow('LANDSAT/LC09/C02/T2_L2', 2022, YEAR_END, RESCUE_MONTH_START, RESCUE_MONTH_END, RESCUE_T2_CLOUD_MAX, prepL9Relaxed);

if (INCLUDE_AUDIT_METADATA || RUN_CROSS_SENSOR_DIAGNOSTICS) {
  print('Primary scene count    (T1, cloud < 20%):', allPrimary.size());
  print('Supplement scene count (T1, 20–50% cloud):', allSupplement.size());
  print('Emergency scene count  (T2, cloud < 80%):', allEmergency.size());
} else {
  print('Scene-count console reductions skipped in RUN_MODE:', RUN_MODE);
}
print('L7 focal gap-fill active (v34 should be false):', APPLY_L7_SLC_FILL);
print('L7 SLC-risk masking active:', MASK_L7_SLC_GAP_RISK_FROM_ANALYSIS);
print('Strict year-sensor selection active:', STRICT_YEAR_SENSOR_SELECTION);
print('Strict sensor minimum valid %:', STRICT_SENSOR_MIN_VALID_PCT);
print('Unified weak/stripe-risk years:', WEAK_OR_STRIPE_RISK_YEARS);
print('Analytical T2 rescue enabled:', ENABLE_RESCUE_T2_ANALYTICAL);


// ─────────────────────────────────────────────────────────────
// 6) REFERENCE PROJECTION FOR EXACT-GRID EXPORTS
// ─────────────────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────
// FROZEN EXPORT GRID [v35a-LIGHT-2]
// ─────────────────────────────────────────────────────────────
// The thesis grid is already verified and authoritative. Runtime Landsat
// reference collection queries and projection getInfo() calls are intentionally
// removed: they blocked the browser while adding no information to the active
// frozen-grid path.
var USE_FROZEN_EXPORT_GRID = true;
var FROZEN_EXPORT_CRS = 'EPSG:32642';
var FROZEN_EXPORT_TRANSFORM = [30, 0, 628785, 0, -30, 3939015];

var EXPORT_CRS = FROZEN_EXPORT_CRS;
var EXPORT_TRANSFORM = FROZEN_EXPORT_TRANSFORM;
var referenceProjection = ee.Projection(EXPORT_CRS, EXPORT_TRANSFORM);

print('Frozen-grid mode enabled:', USE_FROZEN_EXPORT_GRID);
print('Active export CRS:', EXPORT_CRS);
print('Active export transform:', EXPORT_TRANSFORM);

var ANALYSIS_SCALE_120 = 120;
var ANALYSIS_TRANSFORM_120 = [120, 0, EXPORT_TRANSFORM[2], 0, -120, EXPORT_TRANSFORM[5]];

var SHARD_SUPPORT_FRACTION_THRESHOLD = 0.80;
var SHARD_MIN_VALID_YEARS = Math.max(1, Math.ceil(YEAR_COUNT * SHARD_SUPPORT_FRACTION_THRESHOLD));
var EXPORT_2013_SENSOR_SPLIT_NDVI = RUN_MODE === 'SENSOR_DIAGNOSTICS' && YEAR_START <= 2013 && YEAR_END >= 2013;

function aggregateMeanToScale(image, scaleMeters) {
  var src = ee.Image(image)
    .toFloat()
    .setDefaultProjection(referenceProjection);

  var aggregated = src
    .reduceResolution({
      reducer: ee.Reducer.mean(),
      maxPixels: 4096
    })
    .reproject({
      crs: EXPORT_CRS,
      scale: scaleMeters
    })
    .toFloat();

  var out = ee.Image(aggregated)
    .setDefaultProjection(ee.Projection(EXPORT_CRS).atScale(scaleMeters));

  out = ee.Image(out.copyProperties(src, src.propertyNames()));
  return out.toFloat();
}

function buildReduceRegionParams(reducer, crsTransform, tileScale) {
  return {
    reducer: reducer,
    geometry: studyArea,
    crs: EXPORT_CRS,
    crsTransform: crsTransform,
    maxPixels: 1e13,
    tileScale: tileScale
  };
}

function reduceRegion30m(image, reducer, tileScale) {
  return ee.Dictionary(ee.Image(image).reduceRegion(
    buildReduceRegionParams(reducer, EXPORT_TRANSFORM, tileScale || 4)
  ));
}

function reduceRegion120m(image, reducer, tileScale) {
  return ee.Dictionary(ee.Image(image).reduceRegion(
    buildReduceRegionParams(reducer, ANALYSIS_TRANSFORM_120, tileScale || 8)
  ));
}

function collectionHasUsablePixels(collection) {
  collection = ee.ImageCollection(collection);
  var sceneCount = distinctSceneCount(collection);
  var usableComposite = safeMedianForBands(collection, ['NDVI', 'LST_Celsius'])
    .clip(studyArea)
    .select(['NDVI', 'LST_Celsius']);
  var usableCounts = reduceRegion30m(usableComposite, ee.Reducer.count(), 4);
  var hasNdvi = ee.Number(safeGet(usableCounts, 'NDVI', 0)).gt(0);
  var hasLst = ee.Number(safeGet(usableCounts, 'LST_Celsius', 0)).gt(0);
  return sceneCount.gt(0).and(hasNdvi).and(hasLst);
}


// ── [v34-STRIPE] SENSOR-PRECEDENCE COMPOSITING HELPERS ─────────────────────
// The legacy pool logic mixes sensors inside tier medians. That can import
// L7 SLC-off seams into otherwise usable L5/L8/L9 years. These helpers build
// final analytical NDVI/LST using ordered sensor/tier precedence. Scene-count
// metadata still reports all available support, but pixel values follow this
// safer precedence chain.
function orderedCompositeFromCollections(collections, bandNames) {
  var out = maskedTemplateForBands(bandNames)
    .clip(studyArea)
    .select(bandNames)
    .toFloat();

  for (var i = 0; i < collections.length; i++) {
    var tier = safeMedianForBands(collections[i], bandNames)
      .clip(studyArea)
      .select(bandNames)
      .toFloat();
    out = out.unmask(tier, false);
  }
  return out.select(bandNames).toFloat();
}

function addRescueCollections(collections, year, isHardRescueYear, rescueT1Col, rescueT2Col) {
  // [v35a-UNIFIED-2] Weak-year recovery is embedded here, but analytical rescue
  // stays conservative: relaxed same-year Tier-1 is allowed; Tier-2 is excluded
  // unless ENABLE_RESCUE_T2_ANALYTICAL is deliberately changed.
  if (isHardRescueYear) {
    collections.push(filterYear(rescueT1Col, year));
    if (ENABLE_RESCUE_T2_ANALYTICAL) {
      collections.push(filterYear(rescueT2Col, year));
    }
  }
  return collections;
}

function makeSensorOrderedComposite(sensorName, year, isHardRescueYear, bandNames) {
  var collections = [];

  if (sensorName === 'L5') {
    collections.push(filterYear(L5_primary, year));
    collections.push(filterYear(L5_supplement, year));
    collections.push(filterYear(L5_emergency, year));
    collections = addRescueCollections(collections, year, isHardRescueYear, L5_rescue_t1, L5_rescue_t2);
  } else if (sensorName === 'L7') {
    collections.push(filterYear(L7_primary, year));
    collections.push(filterYear(L7_supplement, year));
    collections.push(filterYear(L7_emergency, year));
    collections = addRescueCollections(collections, year, isHardRescueYear, L7_rescue_t1, L7_rescue_t2);
  } else if (sensorName === 'L8') {
    collections.push(filterYear(L8_primary, year));
    collections.push(filterYear(L8_supplement, year));
    collections.push(filterYear(L8_emergency, year));
    collections = addRescueCollections(collections, year, isHardRescueYear, L8_rescue_t1, L8_rescue_t2);
  } else if (sensorName === 'L9') {
    collections.push(filterYear(L9_primary, year));
    collections.push(filterYear(L9_supplement, year));
    collections.push(filterYear(L9_emergency, year));
    collections = addRescueCollections(collections, year, isHardRescueYear, L9_rescue_t1, L9_rescue_t2);
  }

  return orderedCompositeFromCollections(collections, bandNames)
    .clip(studyArea)
    .select(bandNames)
    .toFloat();
}

function validPctForAnalyticalComposite(composite) {
  var valid = ee.Image(composite)
    .select(['NDVI','LST_Celsius'])
    .mask()
    .reduce(ee.Reducer.min())
    .unmask(0)
    .rename('StrictSensorValidMask')
    .toByte();

  var stats = ee.Dictionary(valid.reduceRegion({
    reducer: ee.Reducer.mean(),
    geometry: studyArea,
    scale: 30,
    maxPixels: 1e13,
    tileScale: 4
  }));

  return ee.Number(safeGet(stats, 'StrictSensorValidMask', 0)).multiply(100);
}

function chooseBetweenTwoSensors(primaryBase, primaryName, fallbackBase, fallbackName) {
  var primaryPct  = validPctForAnalyticalComposite(primaryBase);
  var fallbackPct = validPctForAnalyticalComposite(fallbackBase);
  var usePrimary  = primaryPct.gte(STRICT_SENSOR_MIN_VALID_PCT);

  return ee.Image(ee.Algorithms.If(usePrimary, primaryBase, fallbackBase))
    .set('strict_selected_sensor', ee.String(ee.Algorithms.If(usePrimary, primaryName, fallbackName)))
    .set('strict_primary_candidate_sensor', primaryName)
    .set('strict_primary_candidate_valid_pct', primaryPct)
    .set('strict_fallback_candidate_sensor', fallbackName)
    .set('strict_fallback_candidate_valid_pct', fallbackPct)
    .set('strict_sensor_min_valid_pct', STRICT_SENSOR_MIN_VALID_PCT);
}

function chooseBetweenThreeSensors(firstBase, firstName, secondBase, secondName, thirdBase, thirdName) {
  var firstPct  = validPctForAnalyticalComposite(firstBase);
  var secondPct = validPctForAnalyticalComposite(secondBase);
  var thirdPct  = validPctForAnalyticalComposite(thirdBase);

  var useFirst  = firstPct.gte(STRICT_SENSOR_MIN_VALID_PCT);
  var useSecond = useFirst.not().and(secondPct.gte(STRICT_SENSOR_MIN_VALID_PCT));

  var chosen = ee.Image(ee.Algorithms.If(
    useFirst,
    firstBase,
    ee.Algorithms.If(useSecond, secondBase, thirdBase)
  ));

  var selectedName = ee.String(ee.Algorithms.If(
    useFirst,
    firstName,
    ee.Algorithms.If(useSecond, secondName, thirdName)
  ));

  return chosen
    .set('strict_selected_sensor', selectedName)
    .set('strict_primary_candidate_sensor', firstName)
    .set('strict_primary_candidate_valid_pct', firstPct)
    .set('strict_fallback_candidate_sensor', secondName)
    .set('strict_fallback_candidate_valid_pct', secondPct)
    .set('strict_second_fallback_candidate_sensor', thirdName)
    .set('strict_second_fallback_candidate_valid_pct', thirdPct)
    .set('strict_sensor_min_valid_pct', STRICT_SENSOR_MIN_VALID_PCT);
}

function makeStripeSafeOrderedBase(year, isHardRescueYear, bandNames) {
  // Build only sensors that are valid candidates for the current year. The
  // original v35a function constructed L5/L7/L8/L9 bases before entering the
  // year branch, unnecessarily enlarging every annual graph.
  var chosen;

  if (year <= 2011) {
    var l5BaseEarly = makeSensorOrderedComposite('L5', year, isHardRescueYear, bandNames);
    var l7BaseEarly = makeSensorOrderedComposite('L7', year, isHardRescueYear, bandNames);
    chosen = chooseBetweenTwoSensors(l5BaseEarly, 'L5', l7BaseEarly, 'L7');
  } else if (year === 2012) {
    var l7Base2012 = makeSensorOrderedComposite('L7', year, isHardRescueYear, bandNames);
    chosen = l7Base2012
      .set('strict_selected_sensor', 'L7')
      .set('strict_primary_candidate_sensor', 'L7')
      .set('strict_primary_candidate_valid_pct', validPctForAnalyticalComposite(l7Base2012))
      .set('strict_fallback_candidate_sensor', 'NONE')
      .set('strict_fallback_candidate_valid_pct', 0)
      .set('strict_sensor_min_valid_pct', STRICT_SENSOR_MIN_VALID_PCT);
  } else if (year <= 2021) {
    var l8BaseMiddle = makeSensorOrderedComposite('L8', year, isHardRescueYear, bandNames);
    var l7BaseMiddle = makeSensorOrderedComposite('L7', year, isHardRescueYear, bandNames);
    chosen = chooseBetweenTwoSensors(l8BaseMiddle, 'L8', l7BaseMiddle, 'L7');
  } else {
    var l9BaseLate = makeSensorOrderedComposite('L9', year, isHardRescueYear, bandNames);
    var l8BaseLate = makeSensorOrderedComposite('L8', year, isHardRescueYear, bandNames);
    var l7BaseLate = makeSensorOrderedComposite('L7', year, isHardRescueYear, bandNames);
    chosen = chooseBetweenThreeSensors(l9BaseLate, 'L9', l8BaseLate, 'L8', l7BaseLate, 'L7');
  }

  return ee.Image(chosen)
    .clip(studyArea)
    .select(bandNames)
    .toFloat()
    .copyProperties(chosen);
}

// [v26-CLEAN-EXPORT-1] Clean export helper.
// GeoTIFFs are always rectangular, but valid values must be limited to the
// polygon study area.
var EXPORT_STUDY_MASK = ee.Image.constant(1).rename('StudyAreaMask')
  .clip(studyArea)
  .mask();

// [v30-PROVENANCE-1] Build the export region in the ACTIVE export projection,
// not the runtime reference projection. This removes any remaining ambiguity
// between scene-derived reference geometry and the frozen export grid.
var exportProjection = ee.Projection(EXPORT_CRS, EXPORT_TRANSFORM);
var EXPORT_REGION = studyArea.transform(exportProjection, 1).bounds(1, exportProjection);
// Projection/region console evaluation is deferred to MASK_QA mode.

// ── [v35a-QA-1] OPTIONAL BOUNDARY MASK QA-ONLY EXPORT ──────────────────────
// Diagnostic-only mode. Exports just the frozen-grid boundary mask so it can
// be visually and statistically inspected (grid congruence, pixel count,
// coverage) before committing to the full annual/coverage/stats export batch
// in Section 15.
//
// This does NOT gate execution on an exact pixel-count match. The accepted
// validation rule per the frozen-grid rules is grid congruence: CRS, 30 m
// pixel size, no rotation/shear, and integer 30 m offset from the frozen
// reference lattice. A specific target pixel count is not a project-confirmed
// acceptance criterion and is not enforced here. The pixel count below is
// reported for the researcher's own record, not compared against a fixed value.
var EXPORT_MASK_QA_ONLY = RUN_MODE === 'MASK_QA';

var qaXOffsetSteps = (EXPORT_TRANSFORM[2] - FROZEN_EXPORT_TRANSFORM[2]) / FROZEN_EXPORT_TRANSFORM[0];
var qaYOffsetSteps = (FROZEN_EXPORT_TRANSFORM[5] - EXPORT_TRANSFORM[5]) / Math.abs(FROZEN_EXPORT_TRANSFORM[4]);
var qaGridCongruent =
  EXPORT_CRS === FROZEN_EXPORT_CRS &&
  EXPORT_TRANSFORM[0] === FROZEN_EXPORT_TRANSFORM[0] &&
  EXPORT_TRANSFORM[4] === FROZEN_EXPORT_TRANSFORM[4] &&
  EXPORT_TRANSFORM[1] === 0 && EXPORT_TRANSFORM[3] === 0 &&
  Math.abs(qaXOffsetSteps - Math.round(qaXOffsetSteps)) < 1e-6 &&
  Math.abs(qaYOffsetSteps - Math.round(qaYOffsetSteps)) < 1e-6;

print('QA — grid congruent with frozen 30 m lattice:', qaGridCongruent);
if (!qaGridCongruent) {
  print('QA WARNING: active export grid is NOT congruent with the frozen lattice. Resolve before exporting.');
}

if (EXPORT_MASK_QA_ONLY) {
  // These server-side reductions are deliberately built only in MASK_QA mode.
  var areaKm2_UTM = studyArea.area(1, ee.Projection('EPSG:32642')).divide(1e6);
  var areaKm2_Geodesic = studyArea.area(1).divide(1e6);
  var qaBoundaryMaskPixelCount = ee.Number(
    EXPORT_STUDY_MASK.rename('mask').reduceRegion({
      reducer: ee.Reducer.count(),
      geometry: EXPORT_REGION,
      crs: EXPORT_CRS,
      crsTransform: EXPORT_TRANSFORM,
      maxPixels: 1e13,
      tileScale: 4
    }).get('mask')
  );

  print('Peshawar District area from uploaded shapefile — UTM planar km²:', areaKm2_UTM);
  print('Peshawar District area from uploaded shapefile — GEE geodesic km²:', areaKm2_Geodesic);
  print('QA — active export projection object:', exportProjection);
  print('QA — active export region:', EXPORT_REGION);
  print('QA — boundary mask pixel count (informational only, not a pass/fail gate):', qaBoundaryMaskPixelCount);

  if (SHOW_DIAGNOSTIC_LAYERS) {
    Map.centerObject(studyArea, 10);
    Map.addLayer(
      ee.Image().byte().paint(ee.FeatureCollection([ee.Feature(studyArea)]), 1, 2),
      {palette: ['FF0000']},
      'Peshawar District Boundary — OSM verified Tehsil-compatible'
    );
  }

  Export.image.toDrive({
    image:          EXPORT_STUDY_MASK.rename('BoundaryMask').toByte().unmask(0),
    description:    'Peshawar_QA_BoundaryMask_' + STUDY_PERIOD_TAG,
    folder:         EXPORT_FOLDER,
    fileNamePrefix: 'Peshawar_QA_BoundaryMask_' + STUDY_PERIOD_TAG,
    region:         EXPORT_REGION,
    crs:            EXPORT_CRS,
    crsTransform:   EXPORT_TRANSFORM,
    fileFormat:     'GeoTIFF',
    formatOptions:  {cloudOptimized: true, noData: 0},
    maxPixels:      1e13
  });

  print('MASK_QA mode: only the boundary-mask export task was created.');
  print('Inspect Peshawar_QA_BoundaryMask_' + STUDY_PERIOD_TAG + '.tif for grid congruence, pixel count, and coverage.');
  print("Change RUN_MODE after completing the mask QA check.");
}

// [v26-CLEAN-EXPORT-3] Robust finite-value cleanup for export.
// The earlier helper used src.neq(src) to detect NaN, but the exported TIFFs
// still contained valid-mask NaN cells. This version masks out ANY non-finite
// cell using numeric bounds that NaN/Inf fail, then fills all masked cells
// to NODATA_VALUE. Result: one outside-polygon / invalid-data convention.
function prepareExportImage(image) {
  var src = ee.Image(image)
    .toFloat()
    .clip(studyArea);

  var finiteMask = src.gte(-1e30)
    .and(src.lte(1e30))
    .reduce(ee.Reducer.min());

  return src
    .updateMask(finiteMask)
    .updateMask(EXPORT_STUDY_MASK)
    .unmask(NODATA_VALUE, false)
    .toFloat();
}



// ─────────────────────────────────────────────────────────────
// 7) ANNUAL COMPOSITES
// ─────────────────────────────────────────────────────────────
// [v25-OOM-2] *** SUPERSEDED IN v27 ***
// [v27-QA-2] RESTORATION: distinctSceneCount() and additionalDistinctSceneCount()
// are NOW ACTIVE in makeAnnualComposite. In v27, the shard structure keeps
// the per-shard graph small enough to support these acquisition-aware counts
// without triggering Code Editor OOM. Scene-count CSV columns report distinct
// acquisitions (unique LANDSAT_SCENE_IDs), not raw image counts.
//
// [v25-OOM-3] *** SUPERSEDED IN v27 ***
// sensorUsedThisYear no longer trusts scene count alone; it now requires usable pixels.

function getYearPools(year) {
  var primarySets, supplementSets, emergencySets, rescueT1Sets, rescueT2Sets;
  var isHardRescueYear = ENABLE_HARD_RESCUE && (HARD_RESCUE_YEARS_CLIENT.indexOf(year) !== -1);

  if (year <= 2011) {
    primarySets    = [L5_primary,    L7_primary];
    supplementSets = [L5_supplement, L7_supplement];
    emergencySets  = [L5_emergency,  L7_emergency];
    rescueT1Sets   = [L5_rescue_t1,  L7_rescue_t1];
    rescueT2Sets   = [L5_rescue_t2,  L7_rescue_t2];
  } else if (year === 2012) {
    primarySets    = [L7_primary];
    supplementSets = [L7_supplement];
    emergencySets  = [L7_emergency];
    rescueT1Sets   = [L7_rescue_t1];
    rescueT2Sets   = [L7_rescue_t2];
  } else if (year <= 2021) {
    primarySets    = [L8_primary,    L7_primary];
    supplementSets = [L8_supplement, L7_supplement];
    emergencySets  = [L8_emergency,  L7_emergency];
    rescueT1Sets   = [L8_rescue_t1,  L7_rescue_t1];
    rescueT2Sets   = [L8_rescue_t2,  L7_rescue_t2];
  } else {
    primarySets    = [L9_primary,    L8_primary,    L7_primary];
    supplementSets = [L9_supplement, L8_supplement, L7_supplement];
    emergencySets  = [L9_emergency,  L8_emergency,  L7_emergency];
    rescueT1Sets   = [L9_rescue_t1,  L8_rescue_t1,  L7_rescue_t1];
    rescueT2Sets   = [L9_rescue_t2,  L8_rescue_t2,  L7_rescue_t2];
  }

  return {
    primary:      mergeCollectionsForYear(primarySets,    year),
    supplement:   mergeCollectionsForYear(supplementSets, year),
    emergency:    mergeCollectionsForYear(emergencySets,  year),
    rescueT1:     isHardRescueYear ? mergeCollectionsForYear(rescueT1Sets, year) : emptyPreparedCollection(),
    rescueT2:     (isHardRescueYear && ENABLE_RESCUE_T2_ANALYTICAL) ? mergeCollectionsForYear(rescueT2Sets, year) : emptyPreparedCollection(),
    isHardRescue: isHardRescueYear
  };
}

function makeAnnualComposite(year, includeAuditMetadata, includeQaBands) {
  includeAuditMetadata = includeAuditMetadata === true;
  includeQaBands = includeQaBands !== false;
  var pools = getYearPools(year);

  var primaryYear      = pools.primary;
  var supplementYear   = pools.supplement;
  var emergencyYear    = pools.emergency;
  var rescueT1Year     = pools.rescueT1;
  var rescueT2Year     = pools.rescueT2;
  var isHardRescueYear = pools.isHardRescue ? 1 : 0;

  // Scene-count metadata is expensive and is not a dependency of exported
  // NDVI/LST pixels. Compute it only for COVERAGE_REPORT or ANNUAL_STATS mode.
  var primaryCount    = ee.Number(0);
  var supplementCount = ee.Number(0);
  var emergencyCount  = ee.Number(0);
  var rescueT1Count   = ee.Number(0);
  var rescueT2Count   = ee.Number(0);
  var baseSceneCount  = ee.Number(0);
  var totalSceneCount = ee.Number(0);

  if (includeAuditMetadata) {
    primaryCount = distinctSceneCount(primaryYear);
    var basePrimaryOnly = ee.ImageCollection(primaryYear);
    var baseAfterSupplement = basePrimaryOnly.merge(supplementYear);
    supplementCount = additionalDistinctSceneCount(basePrimaryOnly, supplementYear);
    emergencyCount = additionalDistinctSceneCount(baseAfterSupplement, emergencyYear);
    var baseMergedDistinct = baseAfterSupplement.merge(emergencyYear);
    rescueT1Count = additionalDistinctSceneCount(baseMergedDistinct, rescueT1Year);
    var basePlusRescueT1Distinct = baseMergedDistinct.merge(rescueT1Year);
    rescueT2Count = additionalDistinctSceneCount(basePlusRescueT1Distinct, rescueT2Year);
    baseSceneCount = distinctSceneCount(baseMergedDistinct);
    totalSceneCount = distinctSceneCount(basePlusRescueT1Distinct.merge(rescueT2Year));
  }

  var BANDS = ['NDVI', 'LST_Celsius', 'LST_Uncertainty_C', 'Cloud_Distance_km'];

  // The Phase 2 annual NDVI/LST mode needs only the selected sensor composite.
  // Return before constructing QA tier medians, observation-count graphs,
  // stress percentiles and metadata reductions.
  if (!includeQaBands && STRIPE_SAFE_SENSOR_PRECEDENCE) {
    var lightSelectedBase = makeStripeSafeOrderedBase(year, isHardRescueYear, BANDS);
    var lightFinalBase = ee.Image(lightSelectedBase)
      .select(BANDS)
      .toFloat()
      .copyProperties(lightSelectedBase);

    return lightFinalBase
      .set('year', year)
      .set('strict_selected_sensor', lightFinalBase.get('strict_selected_sensor'))
      .set('strict_primary_candidate_sensor', lightFinalBase.get('strict_primary_candidate_sensor'))
      .set('strict_primary_candidate_valid_pct', lightFinalBase.get('strict_primary_candidate_valid_pct'))
      .set('strict_fallback_candidate_sensor', lightFinalBase.get('strict_fallback_candidate_sensor'))
      .set('strict_fallback_candidate_valid_pct', lightFinalBase.get('strict_fallback_candidate_valid_pct'))
      .set('strict_sensor_min_valid_pct', STRICT_SENSOR_MIN_VALID_PCT)
      .set('system:time_start', ee.Date.fromYMD(year, 7, 1).millis());
  }



  var primaryBase    = safeMedianForBands(primaryYear, BANDS).clip(studyArea).select(BANDS);
  var supplementBase = safeMedianForBands(supplementYear, BANDS).clip(studyArea).select(BANDS);
  var emergencyBase  = safeMedianForBands(emergencyYear, BANDS).clip(studyArea).select(BANDS);
  var rescueT1Base   = safeMedianForBands(rescueT1Year, BANDS).clip(studyArea).select(BANDS);
  var rescueT2Base   = safeMedianForBands(rescueT2Year, BANDS).clip(studyArea).select(BANDS);

  var primarySlc    = pooledMax(primaryYear,    'L7_SLC_FillSupport').rename('L7_SLC_FillSupport').toByte();
  var supplementSlc = pooledMax(supplementYear, 'L7_SLC_FillSupport').rename('L7_SLC_FillSupport').toByte();
  var emergencySlc  = pooledMax(emergencyYear,  'L7_SLC_FillSupport').rename('L7_SLC_FillSupport').toByte();
  var rescueT1Slc   = pooledMax(rescueT1Year,   'L7_SLC_FillSupport').rename('L7_SLC_FillSupport').toByte();
  var rescueT2Slc   = pooledMax(rescueT2Year,   'L7_SLC_FillSupport').rename('L7_SLC_FillSupport').toByte();

  var primaryValid    = primaryBase.select(['NDVI','LST_Celsius']).mask().reduce(ee.Reducer.min()).unmask(0).rename('PrimaryValid').toByte();
  var supplementValid = supplementBase.select(['NDVI','LST_Celsius']).mask().reduce(ee.Reducer.min()).unmask(0).rename('SupplementValid').toByte();
  var emergencyValid  = emergencyBase.select(['NDVI','LST_Celsius']).mask().reduce(ee.Reducer.min()).unmask(0).rename('EmergencyValid').toByte();
  var rescueT1Valid   = rescueT1Base.select(['NDVI','LST_Celsius']).mask().reduce(ee.Reducer.min()).unmask(0).rename('RescueT1Valid').toByte();
  var rescueT2Valid   = rescueT2Base.select(['NDVI','LST_Celsius']).mask().reduce(ee.Reducer.min()).unmask(0).rename('RescueT2Valid').toByte();

  var afterT1       = primaryBase.unmask(supplementBase, false);
  var afterT2       = afterT1.unmask(emergencyBase, false);
  var afterRescueT1 = afterT2.unmask(rescueT1Base, false);
  var legacyTierBase = afterRescueT1.unmask(rescueT2Base, false);

  // [v35a-FIX-1] Do not call .select() directly on a JavaScript ternary.
  // In the GEE Code Editor this produced:
  //   "(intermediate value).select is not a function"
  // because the ternary intermediate was not being treated as an ee.Image.
  // Build the branch explicitly, cast to ee.Image, then select bands.
  var finalBaseRaw;
  if (STRIPE_SAFE_SENSOR_PRECEDENCE) {
    finalBaseRaw = makeStripeSafeOrderedBase(year, isHardRescueYear, BANDS);
  } else {
    finalBaseRaw = legacyTierBase;
  }

  var finalBase = ee.Image(finalBaseRaw)
    .select(BANDS)
    .toFloat();

  var validMask = finalBase.select(['NDVI','LST_Celsius']).mask()
    .reduce(ee.Reducer.min()).unmask(0).rename('ValidMask').toByte();

  // [v29-SLC-PRECEDENCE] Mirror the exact pixel-precedence chain used by finalBase and FillSource.
  // The previous unmask-chain version got stuck at primary tier because pooledMax() returns a fully defined image.
  var finalSlcFilled = ee.Image(0).toByte().rename('L7_SLC_FillSupport')
    .where(
      primaryValid.eq(1).and(validMask.eq(1)),
      primarySlc
    )
    .where(
      primaryValid.eq(0)
        .and(supplementValid.eq(1))
        .and(validMask.eq(1)),
      supplementSlc
    )
    .where(
      primaryValid.eq(0)
        .and(supplementValid.eq(0))
        .and(emergencyValid.eq(1))
        .and(validMask.eq(1)),
      emergencySlc
    )
    .where(
      primaryValid.eq(0)
        .and(supplementValid.eq(0))
        .and(emergencyValid.eq(0))
        .and(rescueT1Valid.eq(1))
        .and(validMask.eq(1)),
      rescueT1Slc
    )
    .where(
      primaryValid.eq(0)
        .and(supplementValid.eq(0))
        .and(emergencyValid.eq(0))
        .and(rescueT1Valid.eq(0))
        .and(rescueT2Valid.eq(1))
        .and(validMask.eq(1)),
      rescueT2Slc
    )
    .updateMask(validMask)
    .rename('L7_SLC_FillSupport')
    .toByte();

  var strictSelectedSensor = ee.String(finalBase.get('strict_selected_sensor'));
  var l7RiskAllPools = pooledMax(
    ee.ImageCollection(primaryYear)
      .merge(supplementYear)
      .merge(emergencyYear)
      .merge(rescueT1Year)
      .merge(rescueT2Year),
    'L7_SLC_Risk'
  ).rename('L7_SLC_Risk').unmask(0).clip(studyArea).toByte();

  var finalL7Risk = ee.Image(ee.Algorithms.If(
    strictSelectedSensor.equals('L7'),
    l7RiskAllPools,
    ee.Image.constant(0).rename('L7_SLC_Risk').clip(studyArea).toByte()
  )).rename('L7_SLC_Risk').unmask(0).clip(studyArea).toByte();

  // [v26-CLEAN-OBS-1] countObservations returns bounded Uint8 QA band.
  // NOTE: In hard rescue years, rescue scenes cover Jan–Dec; out-of-season
  // valid NDVI masks from rescue acquisitions contribute to ObservationCount.
  // ObservationCount therefore reflects total acquisition support, not
  // seasonal support only. Primary NDVI/LST composite values are unaffected.
  var obsCount = countObservations(primaryYear, supplementYear, emergencyYear, rescueT1Year, rescueT2Year)
    .updateMask(validMask)
    .rename('ObservationCount')
    .clamp(0, 255)
    .toUint8();

  var fillSource = ee.Image(0).rename('FillSource').toByte()
    .where(primaryValid.eq(1), 1)
    .where(primaryValid.eq(0).and(supplementValid.eq(1)), 2)
    .where(primaryValid.eq(0).and(supplementValid.eq(0)).and(emergencyValid.eq(1)), 3)
    .where(primaryValid.eq(0).and(supplementValid.eq(0)).and(emergencyValid.eq(0)).and(rescueT1Valid.eq(1)), 4)
    .where(primaryValid.eq(0).and(supplementValid.eq(0)).and(emergencyValid.eq(0)).and(rescueT1Valid.eq(0)).and(rescueT2Valid.eq(1)), 5)
    .updateMask(validMask);

  // Stress thresholds are needed for QA composites and persistence products.
  var stressPercentiles = reduceRegion30m(
    finalBase.select(['NDVI','LST_Celsius']),
    ee.Reducer.percentile([STRESS_NDVI_PERCENTILE, STRESS_LST_PERCENTILE]),
    4
  );

  var ndviStressThreshold = ee.Number(safeGet(stressPercentiles, NDVI_PCTL_NAME, -1e9));
  var lstStressThreshold  = ee.Number(safeGet(stressPercentiles, LST_PCTL_NAME,   1e9));

  var compoundStressMask = finalBase.select('LST_Celsius').gte(lstStressThreshold)
    .and(finalBase.select('NDVI').lte(ndviStressThreshold))
    .and(validMask.eq(1))
    .unmask(0).rename('CompoundStressMask').toByte();

  var annualOutput = finalBase
    .addBands(validMask)
    .addBands(fillSource)
    .addBands(compoundStressMask)
    .addBands(finalSlcFilled)
    .addBands(finalL7Risk)
    .addBands(obsCount)
    .set('year', year)
    .set('strict_selected_sensor', strictSelectedSensor)
    .set('strict_primary_candidate_sensor', finalBase.get('strict_primary_candidate_sensor'))
    .set('strict_primary_candidate_valid_pct', finalBase.get('strict_primary_candidate_valid_pct'))
    .set('strict_fallback_candidate_sensor', finalBase.get('strict_fallback_candidate_sensor'))
    .set('strict_fallback_candidate_valid_pct', finalBase.get('strict_fallback_candidate_valid_pct'))
    .set('strict_sensor_min_valid_pct', STRICT_SENSOR_MIN_VALID_PCT)
    .set('system:time_start', ee.Date.fromYMD(year, 7, 1).millis());

  // Raster and stress modes stop here. Coverage/statistics modes continue into
  // the expensive provenance reductions below.
  if (!includeAuditMetadata) {
    return annualOutput;
  }

  var validMaskMeanPrimary = ee.Number(
    reduceRegion30m(primaryValid, ee.Reducer.mean(), 4).get('PrimaryValid', 0)
  ).multiply(100);

  var fillHist = reduceRegion30m(fillSource, ee.Reducer.frequencyHistogram(), 4);
  var fillStats = ee.Dictionary(ee.Algorithms.If(
    fillHist.get('FillSource'),
    fillHist.get('FillSource'),
    ee.Dictionary({})
  ));

  var fillPrimaryPx    = ee.Number(fillStats.get('1', 0));
  var fillSupplementPx = ee.Number(fillStats.get('2', 0));
  var fillEmergencyPx  = ee.Number(fillStats.get('3', 0));
  var fillRescueT1Px   = ee.Number(fillStats.get('4', 0));
  var fillRescueT2Px   = ee.Number(fillStats.get('5', 0));

  var usedSupplement = fillSupplementPx.gt(0);
  var usedEmergency  = fillEmergencyPx.gt(0);
  var usedRescueT1   = fillRescueT1Px.gt(0);
  var usedRescueT2   = fillRescueT2Px.gt(0);

  var hasL5 = ee.Number(0);
  var hasL7 = ee.Number(0);
  var hasL8 = ee.Number(0);
  var hasL9 = ee.Number(0);

  // [v31-QA-1] Sensor presence requires at least one usable pixel on the
// active frozen 30 m analysis grid, not only a non-zero scene count.
  function sensorUsedThisYear(primaryCol, supplementCol, emergencyCol, rescueT1Col, rescueT2Col) {
    var used = ee.ImageCollection(filterYear(primaryCol, year))
      .merge(filterYear(supplementCol, year))
      .merge(filterYear(emergencyCol, year));
    if (isHardRescueYear) {
      used = used.merge(filterYear(rescueT1Col, year)).merge(filterYear(rescueT2Col, year));
    }
    return collectionHasUsablePixels(used);
  }

  if (year <= 2011) {
    hasL5 = sensorUsedThisYear(L5_primary, L5_supplement, L5_emergency, L5_rescue_t1, L5_rescue_t2);
    hasL7 = sensorUsedThisYear(L7_primary, L7_supplement, L7_emergency, L7_rescue_t1, L7_rescue_t2);
  } else if (year === 2012) {
    hasL7 = sensorUsedThisYear(L7_primary, L7_supplement, L7_emergency, L7_rescue_t1, L7_rescue_t2);
  } else if (year <= 2021) {
    hasL8 = sensorUsedThisYear(L8_primary, L8_supplement, L8_emergency, L8_rescue_t1, L8_rescue_t2);
    hasL7 = sensorUsedThisYear(L7_primary, L7_supplement, L7_emergency, L7_rescue_t1, L7_rescue_t2);
  } else {
    hasL9 = sensorUsedThisYear(L9_primary, L9_supplement, L9_emergency, L9_rescue_t1, L9_rescue_t2);
    hasL8 = sensorUsedThisYear(L8_primary, L8_supplement, L8_emergency, L8_rescue_t1, L8_rescue_t2);
    hasL7 = sensorUsedThisYear(L7_primary, L7_supplement, L7_emergency, L7_rescue_t1, L7_rescue_t2);
  }

  var sensorSetString = ee.String(ee.Algorithms.If(
    totalSceneCount.eq(0), 'NONE',
    ee.Algorithms.If(
      year <= 2011,
      ee.Algorithms.If(hasL5.and(hasL7), 'L5+L7', ee.Algorithms.If(hasL5, 'L5', 'L7')),
      ee.Algorithms.If(
        year === 2012, 'L7',
        ee.Algorithms.If(
          year <= 2021,
          ee.Algorithms.If(hasL8.and(hasL7), 'L8+L7', ee.Algorithms.If(hasL8, 'L8', 'L7')),
          ee.Algorithms.If(
            hasL9.and(hasL8).and(hasL7), 'L9+L8+L7',
            ee.Algorithms.If(hasL9.and(hasL8), 'L9+L8',
              ee.Algorithms.If(hasL9.and(hasL7), 'L9+L7',
                ee.Algorithms.If(hasL8.and(hasL7), 'L8+L7',
                  ee.Algorithms.If(hasL9, 'L9', ee.Algorithms.If(hasL8, 'L8', 'L7'))
                )
              )
            )
          )
        )
      )
    )
  ));

  var sensorMix      = ee.Number(0).add(hasL5).add(hasL7).add(hasL8).add(hasL9).gt(1);
  var isL7Exclusive  = sensorSetString.equals('L7');

  var sourceTier = ee.String(ee.Algorithms.If(
    usedRescueT2, 'PIXELWISE_T1_T2_RESCUE',
    ee.Algorithms.If(
      usedRescueT1, 'PIXELWISE_T1_RESCUE',
      ee.Algorithms.If(
        usedEmergency, 'PIXELWISE_T1_T2',
        ee.Algorithms.If(usedSupplement, 'PIXELWISE_T1', 'PRIMARY_ONLY')
      )
    )
  ));

  return finalBase
    .addBands(validMask)
    .addBands(fillSource)
    .addBands(compoundStressMask)
    .addBands(finalSlcFilled)
    .addBands(finalL7Risk)
    .addBands(obsCount)
    .set('year',                   year)
    .set('scene_count',            totalSceneCount)
    .set('base_scene_count',       baseSceneCount)
    .set('primary_scene_count',    primaryCount)
    .set('supplement_scene_count', supplementCount)
    .set('emergency_scene_count',  emergencyCount)
    .set('rescue_t1_scene_count',  rescueT1Count)
    .set('rescue_t2_scene_count',  rescueT2Count)
    .set('is_hard_rescue_year',    isHardRescueYear)
    .set('weak_or_stripe_risk_year', WEAK_OR_STRIPE_RISK_YEARS_CLIENT.indexOf(year) !== -1 ? 1 : 0)
    .set('rescue_t2_analytical_enabled', ENABLE_RESCUE_T2_ANALYTICAL ? 1 : 0)
    .set('used_supplement',        usedSupplement)
    .set('used_emergency',         usedEmergency)
    .set('used_rescue_t1',         usedRescueT1)
    .set('used_rescue_t2',         usedRescueT2)
    .set('source_tier',            sourceTier)
    .set('sensor_set',             sensorSetString)
    .set('sensor_mix',             sensorMix)
    .set('is_zero_scene',          totalSceneCount.eq(0))
    .set('is_l7_exclusive',        isL7Exclusive)
    .set('slc_fill_applied',       APPLY_L7_SLC_FILL ? 1 : 0)
    .set('slc_fill_radius_px',     SLC_FILL_RADIUS)
    .set('slc_fill_iterations',    SLC_FILL_ITERS)
    .set('slc_fill_metric',        'pixel_support')
    .set('stripe_safe_sensor_precedence', STRIPE_SAFE_SENSOR_PRECEDENCE ? 1 : 0)
    .set('strict_year_sensor_selection', STRICT_YEAR_SENSOR_SELECTION ? 1 : 0)
    .set('strict_selected_sensor', strictSelectedSensor)
    .set('strict_primary_candidate_sensor', finalBase.get('strict_primary_candidate_sensor'))
    .set('strict_primary_candidate_valid_pct', finalBase.get('strict_primary_candidate_valid_pct'))
    .set('strict_fallback_candidate_sensor', finalBase.get('strict_fallback_candidate_sensor'))
    .set('strict_fallback_candidate_valid_pct', finalBase.get('strict_fallback_candidate_valid_pct'))
    .set('strict_sensor_min_valid_pct', STRICT_SENSOR_MIN_VALID_PCT)
    .set('l7_slc_risk_masked_from_analysis', MASK_L7_SLC_GAP_RISK_FROM_ANALYSIS ? 1 : 0)
    .set('l7_slc_risk_buffer_pixels', L7_SLC_RISK_BUFFER_PIXELS)
    .set('l7_slc_filled_excluded_from_analysis', EXCLUDE_L7_SLC_FILLED_FROM_ANALYSIS ? 1 : 0)
    .set('stress_ndvi_threshold',  ndviStressThreshold)
    .set('stress_lst_threshold_c', lstStressThreshold)
    .set('primary_valid_pct',      validMaskMeanPrimary)
    .set('fill_primary_px',        fillPrimaryPx)
    .set('fill_supplement_px',     fillSupplementPx)
    .set('fill_emergency_px',      fillEmergencyPx)
    .set('fill_rescue_t1_px',      fillRescueT1Px)
    .set('fill_rescue_t2_px',      fillRescueT2Px)
    .set('system:time_start',      ee.Date.fromYMD(year, 7, 1).millis());
}

var annualComposites = ee.ImageCollection([]);

if (BUILD_ANNUAL_COLLECTION) {
  var annualImageList = [];
  for (var collectionYear = YEAR_START; collectionYear <= YEAR_END; collectionYear++) {
    annualImageList.push(makeAnnualComposite(collectionYear, INCLUDE_AUDIT_METADATA, true));
  }
  annualComposites = ee.ImageCollection.fromImages(annualImageList).sort('year');
  print('Shard-wide annual collection prepared for mode:', RUN_MODE, STUDY_PERIOD_LABEL);
} else {
  print('Shard-wide annual collection skipped for lightweight mode:', RUN_MODE);
}

// ─────────────────────────────────────────────────────────────
// 8) TOTAL PIXEL COUNT FOR COVERAGE METRICS
// ─────────────────────────────────────────────────────────────

var totalPixels = ee.Number(ee.Algorithms.If(
  BUILD_COVERAGE_REPORT || BUILD_ANNUAL_STATS || BUILD_COMPOUND_STRESS_QA,
  reduceRegion30m(ee.Image.constant(1).rename('ones').clip(studyArea), ee.Reducer.count(), 4).get('ones'),
  0
));

if (BUILD_COVERAGE_REPORT || BUILD_ANNUAL_STATS || BUILD_COMPOUND_STRESS_QA) {
  print('Total 30 m pixels in study area:', totalPixels);
}


// ─────────────────────────────────────────────────────────────
// 9) COVERAGE REPORT
// ─────────────────────────────────────────────────────────────
// [G-2] Is_L7_Exclusive marks years where only L7 contributed (primarily 2012).
// [B-4] All Hotspot_* columns renamed to CompoundStress_*

var coverageReport = null;
if (BUILD_COVERAGE_REPORT) {
  coverageReport = ee.FeatureCollection(
    annualComposites.map(function(image) {
      var counts = reduceRegion30m(image.select(['NDVI','LST_Celsius']), ee.Reducer.count(), 4);

      var validMaskMean = reduceRegion30m(image.select('ValidMask'), ee.Reducer.mean(), 4);

      var stressSum = reduceRegion30m(image.select('CompoundStressMask'), ee.Reducer.sum(), 4);

      var slcObsStats = reduceRegion30m(
        image.select(['L7_SLC_FillSupport', 'L7_SLC_Risk', 'ObservationCount']),
        ee.Reducer.sum().combine(ee.Reducer.mean(), null, true),
        4
      );

      var ndviValid       = ee.Number(safeGet(counts,        'NDVI',                  0));
      var lstValid        = ee.Number(safeGet(counts,        'LST_Celsius',           0));
      var jointPct        = ee.Number(safeGet(validMaskMean, 'ValidMask',             0)).multiply(100);
      var stressPixels    = ee.Number(safeGet(stressSum,     'CompoundStressMask',    0));
      var slcFillSupportPixels = ee.Number(safeGet(slcObsStats,   'L7_SLC_FillSupport_sum',     0));
      var l7SlcRiskPixels = ee.Number(safeGet(slcObsStats,   'L7_SLC_Risk_sum',            0));
      var meanObsCount    = ee.Number(safeGet(slcObsStats,   'ObservationCount_mean', 0));
      var isZeroScene     = ee.Number(image.get('is_zero_scene'));

      var status = ee.Algorithms.If(
        isZeroScene, 'ZERO_SCENES',
        ee.Algorithms.If(jointPct.lt(80), 'LOW_VALID_COVERAGE',
          ee.Algorithms.If(jointPct.lt(95), 'PARTIAL_VALID_COVERAGE', 'GOOD'))
      );

      return ee.Feature(null, {
        'Year':                   image.get('year'),
        'Scene_Count':            image.get('scene_count'),
        'Base_Scene_Count':       image.get('base_scene_count'),
        'Primary_Scene_Count':    image.get('primary_scene_count'),
        'Supplement_Scene_Count': image.get('supplement_scene_count'),
        'Emergency_Scene_Count':  image.get('emergency_scene_count'),
        'Rescue_T1_Scene_Count':  image.get('rescue_t1_scene_count'),
        'Rescue_T2_Scene_Count':  image.get('rescue_t2_scene_count'),
        'Is_Hard_Rescue_Year':    image.get('is_hard_rescue_year'),
        'Used_Supplement':        image.get('used_supplement'),
        'Used_Emergency':         image.get('used_emergency'),
        'Used_Rescue_T1':         image.get('used_rescue_t1'),
        'Used_Rescue_T2':         image.get('used_rescue_t2'),
        'Source_Tier':            image.get('source_tier'),
        'Sensor_Set':             image.get('sensor_set'),
        'Sensor_Mix':             image.get('sensor_mix'),
        'Strict_Selected_Sensor': image.get('strict_selected_sensor'),
        'Strict_Primary_Candidate_Sensor': image.get('strict_primary_candidate_sensor'),
        'Strict_Primary_Candidate_Valid_Pct': image.get('strict_primary_candidate_valid_pct'),
        'Strict_Fallback_Candidate_Sensor': image.get('strict_fallback_candidate_sensor'),
        'Strict_Fallback_Candidate_Valid_Pct': image.get('strict_fallback_candidate_valid_pct'),
        'Strict_Sensor_Min_Valid_Pct': image.get('strict_sensor_min_valid_pct'),
        'Is_Zero_Scene':          isZeroScene,
        'Is_L7_Exclusive':        image.get('is_l7_exclusive'),
        'SLC_Fill_Applied':       image.get('slc_fill_applied'),
        'SLC_Fill_Radius_Px':     image.get('slc_fill_radius_px'),
        'SLC_Fill_Iterations':    image.get('slc_fill_iterations'),
        'SLC_FillSupport_Pixels':      slcFillSupportPixels,
        'SLC_FillSupport_Pct':         slcFillSupportPixels.divide(totalPixels).multiply(100),
        'L7_SLC_Risk_Pixels':          l7SlcRiskPixels,
        'L7_SLC_Risk_Pct':             l7SlcRiskPixels.divide(totalPixels).multiply(100),
        'L7_SLC_Risk_Buffer_Pixels':   image.get('l7_slc_risk_buffer_pixels'),
        'L7_SLC_Risk_Masked_From_Analysis': image.get('l7_slc_risk_masked_from_analysis'),
        'Mean_Observation_Count': meanObsCount,
        'NDVI_Valid_Pixels':      ndviValid,
        'LST_Valid_Pixels':       lstValid,
        'NDVI_Valid_Pct':         ndviValid.divide(totalPixels).multiply(100),
        'LST_Valid_Pct':          lstValid.divide(totalPixels).multiply(100),
        'Primary_Valid_Pct':      image.get('primary_valid_pct'),
        'Joint_Valid_Pct':        jointPct,
        'CompoundStress_Pixels':  stressPixels,
        'CompoundStress_Pct':     stressPixels.divide(totalPixels).multiply(100),
        'Fill_Primary_Pixels':    image.get('fill_primary_px'),
        'Fill_Supplement_Pixels': image.get('fill_supplement_px'),
        'Fill_Emergency_Pixels':  image.get('fill_emergency_px'),
        'Fill_Rescue_T1_Pixels':  image.get('fill_rescue_t1_px'),
        'Fill_Rescue_T2_Pixels':  image.get('fill_rescue_t2_px'),
        'Status':                 status
      });
    })
  ).sort('Year');

  print('Coverage report export ready:', 'Peshawar_CoverageReport_' + STUDY_PERIOD_TAG + '.csv');
} else {
  print('Coverage report branch disabled.');
}

// ─────────────────────────────────────────────────────────────
// 10) ANNUAL STATISTICS + NDVI–LST COUPLING METRICS
// ─────────────────────────────────────────────────────────────
// [E-2] 4 reduceRegion calls per composite (consolidated from 5)
// [C-3] Pearson r and covariance at 120 m coupling lattice
// [B-5] Sample covariance: n/(n-1) correction
// [B-6] Pearson p-value assumes pixel independence — anti-conservative

var annualStats = null;
if (BUILD_ANNUAL_STATS) {
  annualStats = ee.FeatureCollection(
    annualComposites.map(function(image) {

      var mainStats = reduceRegion30m(
        image.select(['NDVI','LST_Celsius']),
        ee.Reducer.mean()
          .combine(ee.Reducer.min(),    null, true)
          .combine(ee.Reducer.max(),    null, true)
          .combine(ee.Reducer.stdDev(), null, true)
          .combine(ee.Reducer.median(), null, true)
          .combine(ee.Reducer.count(),  null, true),
        4
      );

      var coupling120 = aggregateMeanToScale(image.select(['NDVI','LST_Celsius']), ANALYSIS_SCALE_120);

      var corrStats = reduceRegion120m(coupling120, ee.Reducer.pearsonsCorrelation(), 4);

      var covInputs = coupling120.select('NDVI')
        .addBands(coupling120.select('LST_Celsius'))
        .addBands(coupling120.select('NDVI').multiply(coupling120.select('LST_Celsius')).rename('NDVIxLST'));

      var covStats = reduceRegion120m(
        covInputs,
        ee.Reducer.mean().combine(ee.Reducer.count(), null, true),
        4
      );

      var stressStats = reduceRegion30m(image.select('CompoundStressMask'), ee.Reducer.sum(), 4);

      var pairCount   = ee.Number(safeGet(covStats, 'NDVI_count',       0));
      var ndviMeanCov = ee.Number(safeGet(covStats, 'NDVI_mean',        0));
      var lstMeanCov  = ee.Number(safeGet(covStats, 'LST_Celsius_mean', 0));
      var prodMeanCov = ee.Number(safeGet(covStats, 'NDVIxLST_mean',   0));

      var popCov    = prodMeanCov.subtract(ndviMeanCov.multiply(lstMeanCov));
      var sampleCov = ee.Number(ee.Algorithms.If(
        pairCount.gt(1),
        popCov.multiply(pairCount).divide(pairCount.subtract(1)),
        NODATA_VALUE
      ));

      var stressPixels = ee.Number(safeGet(stressStats, 'CompoundStressMask', 0));

      return ee.Feature(null, {
        'Year':                    image.get('year'),
        'Scene_Count':             image.get('scene_count'),
        'Base_Scene_Count':        image.get('base_scene_count'),
        'Primary_Scene_Count':     image.get('primary_scene_count'),
        'Supplement_Scene_Count':  image.get('supplement_scene_count'),
        'Emergency_Scene_Count':   image.get('emergency_scene_count'),
        'Rescue_T1_Scene_Count':   image.get('rescue_t1_scene_count'),
        'Rescue_T2_Scene_Count':   image.get('rescue_t2_scene_count'),
        'Is_Hard_Rescue_Year':     image.get('is_hard_rescue_year'),
        'Weak_Or_Stripe_Risk_Year': image.get('weak_or_stripe_risk_year'),
        'Rescue_T2_Analytical_Enabled': image.get('rescue_t2_analytical_enabled'),
        'Used_Supplement':         image.get('used_supplement'),
        'Used_Emergency':          image.get('used_emergency'),
        'Used_Rescue_T1':          image.get('used_rescue_t1'),
        'Used_Rescue_T2':          image.get('used_rescue_t2'),
        'Source_Tier':             image.get('source_tier'),
        'Sensor_Set':              image.get('sensor_set'),
        'Sensor_Mix':              image.get('sensor_mix'),
        'Is_Zero_Scene':           image.get('is_zero_scene'),
        'Is_L7_Exclusive':         image.get('is_l7_exclusive'),
        'SLC_Fill_Applied':        image.get('slc_fill_applied'),

        'Has_NDVI_Data':           ee.Number(safeGet(mainStats, 'NDVI_count',        0)).gt(0),
        'Has_LST_Data':            ee.Number(safeGet(mainStats, 'LST_Celsius_count', 0)).gt(0),

        'NDVI_Mean':    safeGet(mainStats, 'NDVI_mean',          NODATA_VALUE),
        'NDVI_Min':     safeGet(mainStats, 'NDVI_min',           NODATA_VALUE),
        'NDVI_Max':     safeGet(mainStats, 'NDVI_max',           NODATA_VALUE),
        'NDVI_StdDev':  safeGet(mainStats, 'NDVI_stdDev',        NODATA_VALUE),
        'NDVI_Median':  safeGet(mainStats, 'NDVI_median',        NODATA_VALUE),

        'LST_Mean_C':   safeGet(mainStats, 'LST_Celsius_mean',   NODATA_VALUE),
        'LST_Min_C':    safeGet(mainStats, 'LST_Celsius_min',    NODATA_VALUE),
        'LST_Max_C':    safeGet(mainStats, 'LST_Celsius_max',    NODATA_VALUE),
        'LST_StdDev_C': safeGet(mainStats, 'LST_Celsius_stdDev', NODATA_VALUE),
        'LST_Median_C': safeGet(mainStats, 'LST_Celsius_median', NODATA_VALUE),

        'Coupling_Pair_Count_120m': pairCount,
        'NDVI_LST_Pearson_r_120m':  safeGet(corrStats, 'correlation', NODATA_VALUE),
        'NDVI_LST_Pearson_pValue':  NODATA_VALUE,
        'NDVI_LST_SampleCov_120m':  sampleCov,

        'Stress_NDVI_Threshold':    image.get('stress_ndvi_threshold'),
        'Stress_LST_Threshold_C':   image.get('stress_lst_threshold_c'),
        'CompoundStress_Pixels':    stressPixels,
        'CompoundStress_Pct':       stressPixels.divide(totalPixels).multiply(100)
      });
    })
  ).sort('Year');

  print('Annual statistics export ready:', 'Peshawar_AnnualStats_' + STUDY_PERIOD_TAG + '.csv');
} else {
  print('Annual statistics branch disabled.');
}

// ─────────────────────────────────────────────────────────────
// 11) COMPOUND STRESS PERSISTENCE + TREND-READY STACKS
// ─────────────────────────────────────────────────────────────
// [B-4] Persistence outputs named CompoundStress_* (threshold-based, NOT Gi*)

var stressYearCount = null;
var validObservationYears = null;
var supportFraction = null;
var sufficientSupport = null;
var lowSupport = null;
var compoundStressPersistence = null;
var chronicStress = null;
var stressPersistenceImage = null;

if (BUILD_COMPOUND_STRESS_QA) {
  // [v30b-SUPPORT-1] Shard-level support summary bands. Final full-period
  // eligibility must still be recomputed after all shards are merged.
  stressYearCount = annualComposites.select('CompoundStressMask').sum().rename('Stress_Years');
  validObservationYears = annualComposites.select('ValidMask').sum().rename('Valid_Observation_Years');

  supportFraction = validObservationYears
    .divide(YEAR_COUNT)
    .updateMask(validObservationYears.gt(0))
    .rename('Support_Fraction');

  sufficientSupport = validObservationYears.gte(SHARD_MIN_VALID_YEARS)
    .rename('Sufficient_Support').toByte()
    .updateMask(validObservationYears.gt(0));

  lowSupport = validObservationYears.gt(0)
    .and(validObservationYears.lt(SHARD_MIN_VALID_YEARS))
    .rename('Low_Support').toByte()
    .updateMask(validObservationYears.gt(0));

  compoundStressPersistence = stressYearCount
    .divide(validObservationYears.max(1))
    .updateMask(sufficientSupport.eq(1))
    .rename('CompoundStress_Persistence');

  chronicStress = compoundStressPersistence.gte(CHRONIC_PERSISTENCE_THRESHOLD)
    .and(stressYearCount.gte(CHRONIC_MIN_STRESS_YEARS))
    .rename('Chronic_Stress').toByte()
    .updateMask(sufficientSupport.eq(1));

  stressPersistenceImage = stressYearCount
    .addBands(validObservationYears)
    .addBands(supportFraction)
    .addBands(sufficientSupport)
    .addBands(lowSupport)
    .addBands(compoundStressPersistence)
    .addBands(chronicStress);

  print('Compound stress persistence branch ready.');
  print('Shard support threshold for persistence:', SHARD_MIN_VALID_YEARS + '/' + YEAR_COUNT + ' valid years');
} else {
  print('Compound stress persistence branch disabled.');
}

// [B-7] buildYearNamedStack uses .select() only
var trendReadyStack = null;
if (EXPORT_TREND_STACK) {
  var ndviTrendStack   = buildYearNamedStack(annualComposites, 'NDVI');
  var lstTrendStack    = buildYearNamedStack(annualComposites, 'LST_Celsius');
  var stressTrendStack = buildYearNamedStack(annualComposites, 'CompoundStressMask');
  var validTrendStack  = buildYearNamedStack(annualComposites, 'ValidMask');

  trendReadyStack = ndviTrendStack
    .addBands(lstTrendStack)
    .addBands(stressTrendStack)
    .addBands(validTrendStack);
}
print('Expected trend-ready stack band count:', YEAR_COUNT * 4);

// ─────────────────────────────────────────────────────────────
// 12) LST Z-SCORE ANNUAL STACK — PYTHON Gi* INPUT
// ─────────────────────────────────────────────────────────────
// [G-1] Annual z-standardized LST surfaces at 120 m. Eq. 3.12.

var lstZscoreStack = null;
if (EXPORT_LST_ZSCORE_STACK_120M) {
  var lstZscoreCollection = ee.ImageCollection(annualComposites.map(function(img) {
    var lst120 = aggregateMeanToScale(img.select('LST_Celsius'), ANALYSIS_SCALE_120);

    var lstStats = reduceRegion120m(
      lst120,
      ee.Reducer.mean().combine(ee.Reducer.stdDev(), null, true),
      8
    );

    var mean_t  = ee.Number(lstStats.get('LST_Celsius_mean'));
    var std_t   = ee.Number(lstStats.get('LST_Celsius_stdDev'));
    var safeStd = std_t.max(0.001);

    var year    = ee.Number(img.get('year'));
    var yearStr = year.format('%d');

    return lst120
      .subtract(mean_t)
      .divide(safeStd)
      .rename(ee.String('LST_Z_').cat(yearStr))
      .unmask(NODATA_VALUE, false)
      .toFloat()
      .set('year', year)
      .set('system:time_start', img.get('system:time_start'));
  }));

  lstZscoreStack = ee.ImageCollection(lstZscoreCollection)
    .sort('system:time_start').toBands().clip(studyArea);
}
print('Expected LST Z-score stack band count:', YEAR_COUNT);


// ─────────────────────────────────────────────────────────────
// 13) CROSS-SENSOR NDVI / LST HARMONIZATION CHECKS
// ─────────────────────────────────────────────────────────────
// [G-3] Transition years: 2013 (L7→L8), 2022 (L8→L9)
// Thresholds: |NDVI| > 0.05 or |LST| > 1.5°C → apply correction in Python

function printCrossSensorCheck(year, collectionA, collectionB, labelA, labelB) {
  var yearInShard = (year >= YEAR_START && year <= YEAR_END);
  var countA = ee.Number(collectionA.size());
  var countB = ee.Number(collectionB.size());

  print('Cross-sensor check — ' + year + ' ' + labelA + ' primary scenes:', countA);
  print('Cross-sensor check — ' + year + ' ' + labelB + ' primary scenes:', countB);

  print('────────── ' + year + ' Cross-Sensor Harmonization Report (' + labelA + ' vs ' + labelB + ') ──────────');

  if (!yearInShard) {
    print('Skipped: year ' + year + ' is outside this shard (' + YEAR_START + '–' + YEAR_END + ').');
    print('─────────────────────────────────────────────────────────────');
    return;
  }

  var hasA = countA.gt(0);
  var hasB = countB.gt(0);
  var hasBoth = hasA.and(hasB);
  var harmonizationBands = ['NDVI', 'LST_Celsius'];
  var emptyStats = ee.Dictionary({});

  var compA = safeMedianForBands(collectionA, harmonizationBands)
    .clip(studyArea).select(harmonizationBands).toFloat();
  var compB = safeMedianForBands(collectionB, harmonizationBands)
    .clip(studyArea).select(harmonizationBands).toFloat();

  var compA120 = aggregateMeanToScale(compA, ANALYSIS_SCALE_120);
  var compB120 = aggregateMeanToScale(compB, ANALYSIS_SCALE_120);

  var statsA = ee.Dictionary(ee.Algorithms.If(
    hasA,
    reduceRegion120m(compA120, ee.Reducer.mean(), 8),
    emptyStats
  ));

  var statsB = ee.Dictionary(ee.Algorithms.If(
    hasB,
    reduceRegion120m(compB120, ee.Reducer.mean(), 8),
    emptyStats
  ));

  var meanNdviA = ee.Number(ee.Algorithms.If(hasA, safeDictNumber(statsA, 'NDVI', NODATA_VALUE), NODATA_VALUE));
  var meanNdviB = ee.Number(ee.Algorithms.If(hasB, safeDictNumber(statsB, 'NDVI', NODATA_VALUE), NODATA_VALUE));
  var meanLstA  = ee.Number(ee.Algorithms.If(hasA, safeDictNumber(statsA, 'LST_Celsius', NODATA_VALUE), NODATA_VALUE));
  var meanLstB  = ee.Number(ee.Algorithms.If(hasB, safeDictNumber(statsB, 'LST_Celsius', NODATA_VALUE), NODATA_VALUE));

  print(labelA + ' Mean NDVI (' + year + ', 120 m analysis scale):', ee.Algorithms.If(hasA, meanNdviA, 'N/A (no primary scenes)'));
  print(labelB + ' Mean NDVI (' + year + ', 120 m analysis scale):', ee.Algorithms.If(hasB, meanNdviB, 'N/A (no primary scenes)'));
  print(labelA + ' − ' + labelB + ' NDVI Offset:', ee.Algorithms.If(hasBoth, meanNdviA.subtract(meanNdviB), 'N/A (need both sensors)'));
  print(labelA + ' Mean LST °C (' + year + ', 120 m analysis scale):', ee.Algorithms.If(hasA, meanLstA, 'N/A (no primary scenes)'));
  print(labelB + ' Mean LST °C (' + year + ', 120 m analysis scale):', ee.Algorithms.If(hasB, meanLstB, 'N/A (no primary scenes)'));
  print(labelA + ' − ' + labelB + ' LST Offset °C:', ee.Algorithms.If(hasBoth, meanLstA.subtract(meanLstB), 'N/A (need both sensors)'));
  print('Threshold: |NDVI| > 0.05 or |LST| > 1.5°C → apply correction in Python');
  print('─────────────────────────────────────────────────────────────');
}

if (RUN_CROSS_SENSOR_DIAGNOSTICS) {
  printCrossSensorCheck(2013, filterYear(L7_primary, 2013), filterYear(L8_primary, 2013), 'L7', 'L8');
  printCrossSensorCheck(2022, filterYear(L8_primary, 2022), filterYear(L9_primary, 2022), 'L8', 'L9');
} else {
  print('Cross-sensor diagnostics disabled.');
}


// ─────────────────────────────────────────────────────────────
// 14) MAP VISUALIZATION
// ─────────────────────────────────────────────────────────────

var ndviVis = {
  min: -0.1, max: 0.6,
  palette: ['#d73027','#fc8d59','#fee08b','#ffffbf','#d9ef8b','#91cf60','#1a9850']
};
var lstVis = {
  min: 28, max: 58,
  palette: ['#313695','#4575b4','#74add1','#abd9e9','#ffffbf','#fdae61','#f46d43','#d73027','#a50026']
};
var persistenceVis    = {min: 0, max: 1, palette: ['#ffffcc','#fed976','#fd8d3c','#e31a1c','#800026']};
var compoundStressVis = {min: 0, max: 1, palette: ['#000000','#ff7700']};

if (SHOW_DIAGNOSTIC_LAYERS && BUILD_COMPOUND_STRESS_QA) {
  var sampleYearStart  = YEAR_START;
  var sampleYearMiddle = Math.floor((YEAR_START + YEAR_END) / 2);
  var sampleYearEnd    = YEAR_END;

  var sampleStart  = ee.Image(annualComposites.filter(ee.Filter.eq('year', sampleYearStart)).first());
  var sampleMiddle = ee.Image(annualComposites.filter(ee.Filter.eq('year', sampleYearMiddle)).first());
  var sampleEnd    = ee.Image(annualComposites.filter(ee.Filter.eq('year', sampleYearEnd)).first());

  Map.addLayer(sampleStart.select('NDVI'),        ndviVis, 'NDVI ' + sampleYearStart);
  Map.addLayer(sampleStart.select('LST_Celsius'), lstVis,  'LST ' + sampleYearStart);
  Map.addLayer(sampleMiddle.select('NDVI'),       ndviVis, 'NDVI ' + sampleYearMiddle);
  Map.addLayer(sampleMiddle.select('LST_Celsius'),lstVis,  'LST ' + sampleYearMiddle);
  Map.addLayer(sampleEnd.select('NDVI'),          ndviVis, 'NDVI ' + sampleYearEnd);
  Map.addLayer(sampleEnd.select('LST_Celsius'),   lstVis,  'LST ' + sampleYearEnd);
  Map.addLayer(sampleEnd.select('CompoundStressMask'), compoundStressVis,
    'Compound Stress Mask ' + sampleYearEnd + ' [threshold, NOT Gi*]', false);
  Map.addLayer(compoundStressPersistence, persistenceVis,
    'Compound Stress Persistence [threshold-based; support-masked]', false);
  Map.addLayer(chronicStress, {min: 0, max: 1, palette: ['#000000','#cc3300']},
    'Chronic Stress Zones [threshold-based; support-masked]', false);
}


// ─────────────────────────────────────────────────────────────
// 15) EXPORTS
// ─────────────────────────────────────────────────────────────

var yearList = [];
for (var exportYear = ANNUAL_BATCH_START; exportYear <= ANNUAL_BATCH_END; exportYear++) {
  yearList.push(exportYear);
}

if (EXPORT_ANNUAL_PRODUCTS) {
  yearList.forEach(function(yr) {
    // Each export year receives an isolated graph. It is not filtered from a
    // shard-wide ImageCollection containing all other years.
    var image = ee.Image(
      makeAnnualComposite(yr, false, EXPORT_ANNUAL_QA_COMPOSITE)
    );

    if (EXPORT_ANNUAL_QA_COMPOSITE) {
      var exportImage = prepareExportImage(
        image.select([
          'NDVI', 'LST_Celsius', 'LST_Uncertainty_C', 'Cloud_Distance_km',
          'ValidMask', 'FillSource', 'CompoundStressMask', 'L7_SLC_FillSupport', 'L7_SLC_Risk', 'ObservationCount'
        ])
      );

      Export.image.toDrive({
        image:          exportImage,
        description:    'Peshawar_AnnualComposite_' + yr,
        folder:         EXPORT_FOLDER,
        fileNamePrefix: 'Peshawar_AnnualComposite_' + yr,
        region:         EXPORT_REGION,
        crs:            EXPORT_CRS,
        crsTransform:   EXPORT_TRANSFORM,
        fileFormat:     'GeoTIFF',
        formatOptions:  {cloudOptimized: true, noData: NODATA_VALUE},
        maxPixels:      1e13
      });
    }

    if (EXPORT_ANNUAL_NDVI_LST) {
      Export.image.toDrive({
        image:          prepareExportImage(image.select('NDVI')),
        description:    'Peshawar_NDVI_' + yr,
        folder:         EXPORT_FOLDER,
        fileNamePrefix: 'Peshawar_NDVI_' + yr,
        region:         EXPORT_REGION,
        crs:            EXPORT_CRS,
        crsTransform:   EXPORT_TRANSFORM,
        fileFormat:     'GeoTIFF',
        formatOptions:  {cloudOptimized: true, noData: NODATA_VALUE},
        maxPixels:      1e13
      });

      Export.image.toDrive({
        image:          prepareExportImage(image.select('LST_Celsius')),
        description:    'Peshawar_LST_' + yr,
        folder:         EXPORT_FOLDER,
        fileNamePrefix: 'Peshawar_LST_' + yr,
        region:         EXPORT_REGION,
        crs:            EXPORT_CRS,
        crsTransform:   EXPORT_TRANSFORM,
        fileFormat:     'GeoTIFF',
        formatOptions:  {cloudOptimized: true, noData: NODATA_VALUE},
        maxPixels:      1e13
      });
    }
  });
}

if (EXPORT_2013_SENSOR_SPLIT_NDVI) {
  var l7Ndvi2013 = makeSensorOnlyNdviComposite(
    filterYear(L7_primary, 2013),
    filterYear(L7_supplement, 2013),
    filterYear(L7_emergency, 2013),
    filterYear(L7_rescue_t1, 2013),
    filterYear(L7_rescue_t2, 2013)
  );

  var l8Ndvi2013 = makeSensorOnlyNdviComposite(
    filterYear(L8_primary, 2013),
    filterYear(L8_supplement, 2013),
    filterYear(L8_emergency, 2013),
    filterYear(L8_rescue_t1, 2013),
    filterYear(L8_rescue_t2, 2013)
  );

  Export.image.toDrive({
    image:          prepareExportImage(l7Ndvi2013),
    description:    'Peshawar_NDVI_2013_L7_only',
    folder:         EXPORT_FOLDER,
    fileNamePrefix: 'Peshawar_NDVI_2013_L7_only',
    region:         EXPORT_REGION,
    crs:            EXPORT_CRS,
    crsTransform:   EXPORT_TRANSFORM,
    fileFormat:     'GeoTIFF',
    formatOptions:  {cloudOptimized: true, noData: NODATA_VALUE},
    maxPixels:      1e13
  });

  Export.image.toDrive({
    image:          prepareExportImage(l8Ndvi2013),
    description:    'Peshawar_NDVI_2013_L8_only',
    folder:         EXPORT_FOLDER,
    fileNamePrefix: 'Peshawar_NDVI_2013_L8_only',
    region:         EXPORT_REGION,
    crs:            EXPORT_CRS,
    crsTransform:   EXPORT_TRANSFORM,
    fileFormat:     'GeoTIFF',
    formatOptions:  {cloudOptimized: true, noData: NODATA_VALUE},
    maxPixels:      1e13
  });
}

if (EXPORT_ANNUAL_STATS_CSV && annualStats !== null) {
  Export.table.toDrive({
    collection:     annualStats,
    description:    'Peshawar_AnnualStats_' + STUDY_PERIOD_TAG,
    folder:         EXPORT_FOLDER,
    fileNamePrefix: 'Peshawar_AnnualStats_' + STUDY_PERIOD_TAG,
    fileFormat:     'CSV'
  });
}

if (EXPORT_COVERAGE_REPORT_CSV && coverageReport !== null) {
  Export.table.toDrive({
    collection:     coverageReport,
    description:    'Peshawar_CoverageReport_' + STUDY_PERIOD_TAG,
    folder:         EXPORT_FOLDER,
    fileNamePrefix: 'Peshawar_CoverageReport_' + STUDY_PERIOD_TAG,
    fileFormat:     'CSV'
  });
}

if (EXPORT_COMPOUND_STRESS && stressPersistenceImage !== null) {
  Export.image.toDrive({
    image:          prepareExportImage(stressPersistenceImage),
    description:    'Peshawar_CompoundStressPersistence_' + STUDY_PERIOD_TAG,
    folder:         EXPORT_FOLDER,
    fileNamePrefix: 'Peshawar_CompoundStressPersistence_' + STUDY_PERIOD_TAG,
    region:         EXPORT_REGION, crs: EXPORT_CRS, crsTransform: EXPORT_TRANSFORM,
    fileFormat:     'GeoTIFF',
    formatOptions:  {cloudOptimized: true, noData: NODATA_VALUE}, maxPixels: 1e13
  });
}

if (EXPORT_TREND_STACK && trendReadyStack !== null) {
  Export.image.toDrive({
    image:          prepareExportImage(trendReadyStack),
    description:    'Peshawar_TrendReadyStack_' + STUDY_PERIOD_TAG,
    folder:         EXPORT_FOLDER,
    fileNamePrefix: 'Peshawar_TrendReadyStack_' + STUDY_PERIOD_TAG,
    region:         EXPORT_REGION, crs: EXPORT_CRS, crsTransform: EXPORT_TRANSFORM,
    fileFormat:     'GeoTIFF',
    formatOptions:  {cloudOptimized: true, noData: NODATA_VALUE},
    fileDimensions: HEAVY_EXPORT_FILE_DIMENSIONS,
    shardSize:      HEAVY_EXPORT_SHARD_SIZE,
    maxPixels:      1e13
  });
}

if (EXPORT_LST_ZSCORE_STACK_120M && lstZscoreStack !== null) {
  Export.image.toDrive({
    image:          prepareExportImage(lstZscoreStack),
    description:    'Peshawar_LST_Zscore_Stack_120m_' + STUDY_PERIOD_TAG,
    folder:         EXPORT_FOLDER,
    fileNamePrefix: 'Peshawar_LST_Zscore_Stack_120m_' + STUDY_PERIOD_TAG,
    region:         EXPORT_REGION, crs: EXPORT_CRS, scale: 120,
    fileFormat:     'GeoTIFF',
    formatOptions:  {cloudOptimized: true, noData: NODATA_VALUE},
    fileDimensions: HEAVY_EXPORT_FILE_DIMENSIONS,
    shardSize:      HEAVY_EXPORT_SHARD_SIZE,
    maxPixels:      1e13
  });
}

if (EXPORT_COUPLING_LATTICE_120M) {
  var couplingLatticeCollection = annualComposites.map(function(img) {
    var year    = ee.Number(img.get('year'));
    var yearStr = year.format('%d');

    return aggregateMeanToScale(img.select(['NDVI','LST_Celsius']), ANALYSIS_SCALE_120)
      .rename([ee.String('NDVI_').cat(yearStr), ee.String('LST_').cat(yearStr)])
      .set('year', year)
      .set('system:time_start', img.get('system:time_start'));
  });

  var couplingLatticeStack = ee.ImageCollection(couplingLatticeCollection)
    .sort('system:time_start').toBands().clip(studyArea);

  Export.image.toDrive({
    image:          prepareExportImage(couplingLatticeStack),
    description:    'Peshawar_CouplingLattice_120m_' + STUDY_PERIOD_TAG,
    folder:         EXPORT_FOLDER,
    fileNamePrefix: 'Peshawar_CouplingLattice_120m_' + STUDY_PERIOD_TAG,
    region:         EXPORT_REGION, crs: EXPORT_CRS, scale: 120,
    fileFormat:     'GeoTIFF',
    formatOptions:  {cloudOptimized: true, noData: NODATA_VALUE},
    fileDimensions: HEAVY_EXPORT_FILE_DIMENSIONS,
    shardSize:      HEAVY_EXPORT_SHARD_SIZE,
    maxPixels:      1e13
  });
}
// PIXEL ORIGIN NOTE: 120m exports use scale:120 (GEE CRS-anchored origin).
// These 120m rasters share a consistent pixel grid across all three shards
// because EXPORT_CRS is identical, but their pixel origin differs from the
// 30m EXPORT_TRANSFORM grid. Do not assume pixel-to-pixel alignment between
// 30m and 120m GeoTIFFs without explicit resampling in the Python notebooks.


// ─────────────────────────────────────────────────────────────
// 16) LIGHTWEIGHT TASK SUMMARY
// ─────────────────────────────────────────────────────────────
// Keep the Code Editor console small. Detailed operating instructions and
// thesis caveats are in README_v35a_lightweight_execution.md.
print('');
print('v35a-LIGHTWEIGHT task configuration');
print('  Shard                  =', STUDY_PERIOD_LABEL);
print('  RUN_MODE               =', RUN_MODE);
print('  Frozen grid            =', EXPORT_CRS, EXPORT_TRANSFORM);
print('  Annual batch           =', ANNUAL_BATCH_START + '-' + ANNUAL_BATCH_END);
print('  Annual NDVI/LST tasks  =', EXPORT_ANNUAL_NDVI_LST ? ANNUAL_BATCH_YEAR_COUNT * 2 : 0);
print('  Annual QA tasks        =', EXPORT_ANNUAL_QA_COMPOSITE ? ANNUAL_BATCH_YEAR_COUNT : 0);
print('  Full-shard collection  =', BUILD_ANNUAL_COLLECTION);
print('  Audit reductions       =', INCLUDE_AUDIT_METADATA);
print('See the execution guide before changing RUN_MODE or batch years.');
