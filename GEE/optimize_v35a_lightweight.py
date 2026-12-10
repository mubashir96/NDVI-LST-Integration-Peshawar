from __future__ import annotations

from pathlib import Path


ROOT = Path(__file__).resolve().parent
SOURCE_DIR = ROOT / "upload"
OUTPUT_DIR = ROOT / "optimized_v35a"

SOURCE_NAMES = [
    "peshawar_gee_script_v35a_osm_boundary_frozengrid_ready_2000_2012.js",
    "peshawar_gee_script_v35a_osm_boundary_frozengrid_ready_2013_2020.js",
    "peshawar_gee_script_v35a_osm_boundary_frozengrid_ready_2021_2025.js",
]


def replace_once(text: str, old: str, new: str, label: str) -> str:
    count = text.count(old)
    if count != 1:
        raise RuntimeError(f"{label}: expected one match, found {count}")
    return text.replace(old, new, 1)


def replace_between(text: str, start: str, end: str, replacement: str, label: str) -> str:
    start_index = text.find(start)
    if start_index < 0:
        raise RuntimeError(f"{label}: start marker not found")
    end_index = text.find(end, start_index)
    if end_index < 0:
        raise RuntimeError(f"{label}: end marker not found")
    end_index += len(end)
    return text[:start_index] + replacement + text[end_index:]


RUN_MODE_CONFIG = r'''// ─────────────────────────────────────────────────────────────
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
'''


FROZEN_GRID_BLOCK = r'''// ─────────────────────────────────────────────────────────────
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

'''


BOUNDARY_INTRO_LIGHT = r'''// Boundary-area reductions and map rendering are deferred to MASK_QA mode.
// Keeping them out of production runs prevents avoidable console evaluations
// and browser-side map-tile requests while export tasks are being assembled.
'''


SCENE_COUNT_PRINTS_LIGHT = r'''if (INCLUDE_AUDIT_METADATA || RUN_CROSS_SENSOR_DIAGNOSTICS) {
  print('Primary scene count    (T1, cloud < 20%):', allPrimary.size());
  print('Supplement scene count (T1, 20–50% cloud):', allSupplement.size());
  print('Emergency scene count  (T2, cloud < 80%):', allEmergency.size());
} else {
  print('Scene-count console reductions skipped in RUN_MODE:', RUN_MODE);
}'''


MASK_QA_LIGHT = r'''print('QA — grid congruent with frozen 30 m lattice:', qaGridCongruent);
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
}'''


LIGHT_POST_RUN_SUMMARY = r'''// ─────────────────────────────────────────────────────────────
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
print('See the execution guide before changing RUN_MODE or batch years.');'''


STRIPE_SAFE_FUNCTION = r'''function makeStripeSafeOrderedBase(year, isHardRescueYear, bandNames) {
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

'''


METADATA_COUNT_BLOCK = r'''  // Scene-count metadata is expensive and is not a dependency of exported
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

'''


LIGHT_NDVI_LST_RETURN = r'''  var BANDS = ['NDVI', 'LST_Celsius', 'LST_Uncertainty_C', 'Cloud_Distance_km'];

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

'''


STRESS_AND_METADATA_BLOCK = r'''  // Stress thresholds are needed for QA composites and persistence products.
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

'''


ANNUAL_COLLECTION_BLOCK = r'''var annualComposites = ee.ImageCollection([]);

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

'''


ANNUAL_EXPORT_BLOCK = r'''if (EXPORT_ANNUAL_PRODUCTS) {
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

'''


def optimize_script(source_path: Path, target_path: Path) -> None:
    text = source_path.read_text(encoding="utf-8")

    text = replace_between(
        text,
        "// Area checks inside GEE.",
        "  'Peshawar District Boundary — OSM verified Tehsil-compatible'\n);",
        BOUNDARY_INTRO_LIGHT.rstrip(),
        "defer boundary diagnostics",
    )

    text = text.replace(
        "// 2) CONFIGURATION\n",
        "// 2) CONFIGURATION\n// Optimized lightweight orchestration; scientific v35a parameters are unchanged.\n",
        1,
    )

    text = replace_between(
        text,
        "// Code Editor stability\n",
        "\n\n// ─────────────────────────────────────────────────────────────\n// 3) HELPERS",
        RUN_MODE_CONFIG + "\n\n// ─────────────────────────────────────────────────────────────\n// 3) HELPERS",
        "run-mode configuration",
    )

    text = replace_once(
        text,
        "print('Primary scene count    (T1, cloud < 20%):', allPrimary.size());\n"
        "print('Supplement scene count (T1, 20–50% cloud):', allSupplement.size());\n"
        "print('Emergency scene count  (T2, cloud < 80%):', allEmergency.size());",
        SCENE_COUNT_PRINTS_LIGHT,
        "defer scene-count console reductions",
    )

    text = replace_between(
        text,
        "// [B-1][v27-GRID-1] Use one shared raw optical reference window for ALL shards",
        "var SHARD_SUPPORT_FRACTION_THRESHOLD = 0.80;",
        FROZEN_GRID_BLOCK + "var SHARD_SUPPORT_FRACTION_THRESHOLD = 0.80;",
        "frozen grid",
    )

    text = replace_between(
        text,
        "function makeStripeSafeOrderedBase(year, isHardRescueYear, bandNames) {",
        "// [v26-CLEAN-EXPORT-1] Clean export helper.",
        STRIPE_SAFE_FUNCTION + "// [v26-CLEAN-EXPORT-1] Clean export helper.",
        "sensor candidate pruning",
    )

    text = replace_once(
        text,
        "var EXPORT_2013_SENSOR_SPLIT_NDVI = YEAR_START <= 2013 && YEAR_END >= 2013;",
        "var EXPORT_2013_SENSOR_SPLIT_NDVI = RUN_MODE === 'SENSOR_DIAGNOSTICS' && YEAR_START <= 2013 && YEAR_END >= 2013;",
        "2013 split mode",
    )

    text = replace_once(
        text,
        "var EXPORT_MASK_QA_ONLY = false;",
        "var EXPORT_MASK_QA_ONLY = RUN_MODE === 'MASK_QA';",
        "mask QA mode",
    )

    text = replace_once(
        text,
        "print('Active export projection object:', exportProjection);\n"
        "print('Active export region (export projection bounds):', EXPORT_REGION);",
        "// Projection/region console evaluation is deferred to MASK_QA mode.",
        "defer export-region console evaluation",
    )

    text = replace_between(
        text,
        "var qaBoundaryMaskPixelCount = ee.Number(",
        "  print('Set EXPORT_MASK_QA_ONLY = false and re-run to produce the full annual/coverage/stats exports.');\n}",
        MASK_QA_LIGHT,
        "defer boundary-mask reductions",
    )

    text = replace_once(
        text,
        "function makeAnnualComposite(year) {",
        "function makeAnnualComposite(year, includeAuditMetadata, includeQaBands) {\n  includeAuditMetadata = includeAuditMetadata === true;\n  includeQaBands = includeQaBands !== false;",
        "annual function signature",
    )

    text = replace_between(
        text,
        "  // [v27-QA-2] distinctSceneCount / additionalDistinctSceneCount restored",
        "  var BANDS = ['NDVI', 'LST_Celsius', 'LST_Uncertainty_C', 'Cloud_Distance_km'];",
        METADATA_COUNT_BLOCK + LIGHT_NDVI_LST_RETURN,
        "conditional scene metadata",
    )

    text = replace_between(
        text,
        "  var validMaskMeanPrimary = ee.Number(",
        "  var hasL5 = ee.Number(0);",
        STRESS_AND_METADATA_BLOCK + "  var hasL5 = ee.Number(0);",
        "conditional raster/audit metadata",
    )

    text = replace_between(
        text,
        "var annualImageList = [];",
        "// ─────────────────────────────────────────────────────────────\n// 8) TOTAL PIXEL COUNT FOR COVERAGE METRICS",
        ANNUAL_COLLECTION_BLOCK + "// ─────────────────────────────────────────────────────────────\n// 8) TOTAL PIXEL COUNT FOR COVERAGE METRICS",
        "conditional annual collection",
    )

    text = replace_once(
        text,
        "var yearList = YEARS.getInfo();",
        "var yearList = [];\nfor (var exportYear = ANNUAL_BATCH_START; exportYear <= ANNUAL_BATCH_END; exportYear++) {\n  yearList.push(exportYear);\n}",
        "client year list",
    )

    text = replace_between(
        text,
        "if (EXPORT_ANNUAL_PRODUCTS) {",
        "if (EXPORT_2013_SENSOR_SPLIT_NDVI) {",
        ANNUAL_EXPORT_BLOCK + "if (EXPORT_2013_SENSOR_SPLIT_NDVI) {",
        "isolated annual exports",
    )

    text = replace_once(
        text,
        "print('  Annual products        =', EXPORT_ANNUAL_PRODUCTS);",
        "print('  RUN_MODE               =', RUN_MODE);\nprint('  Annual NDVI/LST        =', EXPORT_ANNUAL_NDVI_LST);\nprint('  Annual QA composite    =', EXPORT_ANNUAL_QA_COMPOSITE);",
        "export flag summary",
    )

    text = replace_once(
        text,
        "print('  •', (YEAR_COUNT * 3), 'annual GeoTIFFs (composite + NDVI + LST per year, 30 m)');",
        "print('  • Annual NDVI/LST task count for current batch =', EXPORT_ANNUAL_NDVI_LST ? ANNUAL_BATCH_YEAR_COUNT * 2 : 0);\nprint('  • Annual QA-composite task count for current batch =', EXPORT_ANNUAL_QA_COMPOSITE ? ANNUAL_BATCH_YEAR_COUNT : 0);",
        "task summary",
    )

    text = replace_between(
        text,
        "// ─────────────────────────────────────────────────────────────\n"
        "// 16) POST-RUN CHECKLIST",
        "print('  • Peshawar_CoverageReport_' + STUDY_PERIOD_TAG + '.csv');\n"
        "print('');\n"
        "print('══════════════════════════════════════════════════════════════════');",
        LIGHT_POST_RUN_SUMMARY,
        "concise post-run console summary",
    )

    if ".getInfo()" in text:
        raise RuntimeError(f"Blocking getInfo remains in {source_path.name}")
    if "referenceCollection" in text or "referenceProjectionInfo" in text:
        raise RuntimeError(f"Runtime reference graph remains in {source_path.name}")

    banner = (
        "// v35a-LIGHTWEIGHT: browser-responsive incremental execution edition.\n"
        "// Scientific masks, thresholds, sensor precedence and frozen grid are unchanged.\n\n"
    )
    text = banner + text
    target_path.write_text(text, encoding="utf-8")


def main() -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    for source_name in SOURCE_NAMES:
        source_path = SOURCE_DIR / source_name
        if not source_path.exists() or source_path.stat().st_size == 0:
            raise FileNotFoundError(source_path)
        target_name = source_name.replace("v35a_osm", "v35a_lightweight_osm")
        target_path = OUTPUT_DIR / target_name
        optimize_script(source_path, target_path)
        print(target_path)


if __name__ == "__main__":
    main()
