# NDVI–LST Integration and Spatial Decision Modeling in Peshawar (2000–2025)

**Research project:** A Computational Geospatial Framework for NDVI–LST Coupling, Hotspot Detection, and Spatial Decision Modeling in Peshawar  
**Study area:** Peshawar District, Khyber Pakhtunkhwa, Pakistan  
**Analysis period represented in the current notebooks and GEE scripts:** 2000–2025  
**Researcher:** Mubbashir Hayat  
**Degree programme:** MS Information Technology  
**Supervisor:** Dr. Mohib Ullah

## 1. Project overview

This repository organizes the Google Earth Engine (GEE) processing scripts, Python/Jupyter analysis notebooks, and supporting tehsil-level analytical outputs for a geospatial study of vegetation condition and land surface temperature (LST) in Peshawar District.

The workflow brings together annual Landsat-derived NDVI and LST products, temporal and spatial analysis, thermal-hotspot indicators, hotspot-transition analysis, and an AHP–weighted linear combination (WLC) decision model. The current Phase 4 notebook is the **four-criterion, C4-removed** audit-ready version. Older or alternative notebook versions should not be confused with the current analysis path.

The current project materials cover 2000–2025. The GEE scripts are divided into three production periods: 2000–2012, 2013–2020, and 2021–2025.

## 2. Repository contents

The repository is intended to contain the following:

- **GEE scripts:** three lightweight Earth Engine scripts, one for each production period, plus their execution guide, static validation report, checksum list, and optimization utility.
- **Python notebooks:** the selected Phase 2, Phase 3, Markov hotspot-dynamics, and Phase 4 analysis notebooks, including a Phase 2 provenance/checksum notebook.
- **Tehsil analysis:** CSV tables, metadata, and figures supplied in the tehsil-analysis archive.
- **Documentation:** this README and the Python dependency list.

### Important data availability note

The supplied project archives do **not** contain the complete annual raster input collection or the study-area boundary file required to execute the notebooks from beginning to end. The notebooks refer to:

- `Peshawar_NDVI_2000.tif` through `Peshawar_NDVI_2025.tif`
- `Peshawar_LST_2000.tif` through `Peshawar_LST_2025.tif`
- `Peshawar_Boundary.geojson`

The GEE guide also describes optional annual QA composites and coverage/statistics exports. Place the actual source rasters and boundary in the configured project data location before running the notebooks. Do not create placeholder rasters or boundary files and present them as research inputs.

The notebooks currently contain Google Colab Drive-mount cells and project-root settings that refer to a Google Drive folder named `GEE_Peshawar_TimeSeries_V4`. If you run the notebooks locally, update those environment-specific cells and paths deliberately. A repository upload alone does not make the missing source datasets available.

## 3. Recommended repository structure

```text
ndvi-lst-integration-peshawar/
│
├── README.md
├── requirements.txt
├── .gitignore
│
├── gee/
│   ├── scripts/
│   │   ├── peshawar_gee_script_v35a_lightweight_osm_boundary_frozengrid_ready_2000_2012.js
│   │   ├── peshawar_gee_script_v35a_lightweight_osm_boundary_frozengrid_ready_2013_2020.js
│   │   └── peshawar_gee_script_v35a_lightweight_osm_boundary_frozengrid_ready_2021_2025.js
│   ├── documentation/
│   │   ├── README_v35a_lightweight_execution.md
│   │   └── VALIDATION_REPORT_v35a_lightweight.md
│   ├── checksums/
│   │   └── SHA256SUMS.txt
│   └── utilities/
│       └── optimize_v35a_lightweight.py
│
├── notebooks/
│   ├── phase2/
│   │   ├── Phase2_notebook_Final(3).ipynb
│   │   └── Phase2_v35a_Provenance_and_SHA256.ipynb
│   ├── phase3/
│   │   └── Phase3_hotspot_detection_ThesisAuditReady.ipynb
│   ├── markov/
│   │   └── markov_hotspot_dynamics_ThesisAuditReady_REMEDIATED.ipynb
│   └── phase4/
│       └── Phase4_AHP_WLC_C4_REMOVED_ThesisAuditReady.ipynb
│
├── data/
│   ├── boundary/
│   │   └── Peshawar_Boundary.geojson
│   ├── annual_rasters/
│   │   ├── ndvi/
│   │   │   └── Peshawar_NDVI_YYYY.tif
│   │   ├── lst/
│   │   │   └── Peshawar_LST_YYYY.tif
│   │   └── qa/                 # optional QA rasters, if used
│   └── README.md               # describe data sources, access, and omissions
│
├── outputs/
│   ├── phase2/
│   ├── phase3/
│   ├── markov/
│   └── phase4/
│
├── tehsil_analysis/
│   ├── tables/
│   ├── figures/
│   └── metadata/
│
└── docs/
    ├── methods/
    ├── validation/
    └── paper/
```

`YYYY` above is a filename pattern, not a literal filename. Replace it with each year from 2000 to 2025.

The `data/`, `outputs/`, and `docs/` subfolders are organizational recommendations. They were not all present in the uploaded archives. Add only files you actually have and are permitted to publish.

## 4. How to categorize the supplied files

### 4.1 Google Earth Engine scripts archive

Extract `Peshawar_v35a_lightweight_GEE_scripts.zip`. Move the files as follows:

| Supplied file | Repository destination |
|---|---|
| `peshawar_gee_script_v35a_lightweight_osm_boundary_frozengrid_ready_2000_2012.js` | `gee/scripts/` |
| `peshawar_gee_script_v35a_lightweight_osm_boundary_frozengrid_ready_2013_2020.js` | `gee/scripts/` |
| `peshawar_gee_script_v35a_lightweight_osm_boundary_frozengrid_ready_2021_2025.js` | `gee/scripts/` |
| `README_v35a_lightweight_execution.md` | `gee/documentation/` |
| `VALIDATION_REPORT_v35a_lightweight.md` | `gee/documentation/` |
| `SHA256SUMS.txt` | `gee/checksums/` |
| `optimize_v35a_lightweight.py` | `gee/utilities/` |

The execution guide says the scripts use a frozen 30 m grid in `EPSG:32642`, with transform `[30, 0, 628785, 0, -30, 3939015]`, and a May–September primary analysis season. It also documents the available `RUN_MODE` options and recommended export sequence. Read that guide before launching Earth Engine exports.

The supplied validation report documents **local static validation**, including JavaScript syntax checks and static parity checks. It explicitly states that Earth Engine server execution and data availability were not validated locally. Do not describe the scripts as fully server-validated unless you complete and document the live acceptance checks.

### 4.2 Python notebooks archive

Extract `Python Notebooks.zip`. Use the following files as the recommended main analysis sequence:

| Notebook supplied in archive | Repository destination | Role |
|---|---|---|
| `Phase2_notebook_Final(3).ipynb` | `notebooks/phase2/` | Phase 2 NDVI–LST temporal/coupling analysis |
| `Phase2_v35a_Provenance_and_SHA256.ipynb` | `notebooks/phase2/` | Phase 2 input, output, and provenance/checksum support |
| `Phase3_hotspot_detection_ThesisAuditReady.ipynb` | `notebooks/phase3/` | Thermal-hotspot indicator and persistence analysis |
| `markov_hotspot_dynamics_ThesisAuditReady_REMEDIATED.ipynb` | `notebooks/markov/` | Remediated Markov hotspot-dynamics analysis |
| `Phase4_AHP_WLC_C4_REMOVED_ThesisAuditReady.ipynb` | `notebooks/phase4/` | Current four-criterion AHP–WLC decision-model notebook |

The archive also contains older or alternative versions:

- `Markov_hotspot_dynamics_ThesisAuditReady.ipynb`
- `Phase4_ahp_wlc_suitability_ThesisAuditReady.ipynb`

Do not place these older alternatives beside the main notebooks without labelling them. If they are needed for research history or audit purposes, put them in `notebooks/archive/` and add a short note explaining that they are superseded alternatives. The archive also contains duplicate copies under `Python Notebooks/` and a `.ipynb_checkpoints` directory. Do not upload duplicate copies or checkpoint files.

The recommended sequence is Phase 2 → Phase 3 → Markov → Phase 4, subject to the input and output paths configured in each notebook. The Phase 2 provenance notebook is a supporting audit notebook and may be run when preparing or checking the input/output record.

### 4.3 Tehsil-analysis archive

Extract `tehsil_analysis-20261201T033458Z-1-001.zip` and organize its contents as follows:

| Supplied file | Repository destination |
|---|---|
| `tehsil_rank_table.csv` | `tehsil_analysis/tables/` |
| `table19_reconciliation.csv` | `tehsil_analysis/tables/` |
| `table20_tehsil_lst_ndvi.csv` | `tehsil_analysis/tables/` |
| `table21_tehsil_covariates.csv` | `tehsil_analysis/tables/` |
| `table22_composition_standardisation.csv` | `tehsil_analysis/tables/` |
| `table23_within_landcover.csv` | `tehsil_analysis/tables/` |
| `table24_block_bootstrap_ci.csv` | `tehsil_analysis/tables/` |
| `table25_block_size_sensitivity.csv` | `tehsil_analysis/tables/` |
| `tehsil_annual_hotspot_series.csv` | `tehsil_analysis/tables/` |
| `annual_district_tehsil_means.csv` | `tehsil_analysis/tables/` |
| `fig_tehsil_lst_ndvi_boxplot.png` | `tehsil_analysis/figures/` |
| `fig_tehsil_landcover_shares.png` | `tehsil_analysis/figures/` |
| `run_metadata.json` | `tehsil_analysis/metadata/` |

Keep the CSV and metadata files with their original filenames. They are research outputs and supporting records, not substitutes for the annual raster inputs.

### 4.4 Raster inputs, boundary, and generated outputs

If you have the 52 annual rasters, place them in the corresponding `data/annual_rasters/ndvi/` and `data/annual_rasters/lst/` folders. Place the exact study-area boundary used by the notebooks in `data/boundary/`.

Before uploading, check the notebook configuration. The notebooks currently refer to a project-root folder and filename patterns such as `Peshawar_NDVI_{year}.tif` and `Peshawar_LST_{year}.tif`. If you change the folder structure, update the relevant path settings consistently in every notebook. Do not rename the rasters unless you also update those patterns and provenance records.

Put generated products in the matching `outputs/phase2/`, `outputs/phase3/`, `outputs/markov/`, and `outputs/phase4/` folders. Include only outputs that are necessary to reproduce or evaluate the paper, and retain their manifests and QA/QC files where available.

## 5. Method and processing notes

### Google Earth Engine processing

The supplied lightweight GEE scripts divide the processing period into three shards:

- 2000–2012
- 2013–2020
- 2021–2025

The execution guide identifies `ANNUAL_NDVI_LST` as the mode that exports separate annual NDVI and LST rasters required by the Phase 2 notebook. Other modes support boundary-mask checking, annual QA composites, coverage reports, annual statistics, stress products, sensor diagnostics, and optional trend/coupling products.

The scripts retain the documented v35a configuration, including the frozen grid, May–September primary season, `ST_QA_MAX_C = 2.0`, a strict 80% sensor threshold, a three-pixel Landsat 7 SLC-risk buffer, and strict single-sensor annual precedence. Consult the supplied execution guide and validation report for full details.

### Python analysis

The notebooks are organized into four linked analytical stages:

1. **Phase 2:** annual NDVI/LST analysis and coupling/trend assessment.
2. **Phase 3:** hotspot detection and persistence analysis.
3. **Markov analysis:** hotspot-state transition and dynamics analysis.
4. **Phase 4:** AHP–WLC spatial decision modeling using the current four-criterion, C4-removed notebook.

The exact analytical definitions, thresholds, assumptions, and outputs should be taken from the notebooks and thesis methods chapter. This README is a repository guide, not a replacement for the methodological specification.

## 6. Python environment

The `requirements.txt` file lists the third-party Python packages imported by the supplied notebooks. Standard-library modules such as `os`, `pathlib`, `json`, `hashlib`, and `datetime` are not listed because they are included with Python.

The notebooks also contain `google.colab` imports and Drive-mount commands. Those are part of the Google Colab environment and are not installed through `requirements.txt`. If running outside Colab, remove or adapt the Drive-mount cells and set valid local paths.

The supplied files do not establish one authoritative, tested set of package versions. Therefore, the requirements are intentionally unpinned. For a formal reproducibility release, run the workflow in a clean environment, record the actual package versions, and commit a tested environment lock or freeze file.

## 7. Reproducibility and validation checklist

Before describing the repository as reproducible, verify the following:

- [ ] All 26 annual NDVI rasters (2000–2025) are available and correctly named.
- [ ] All 26 annual LST rasters (2000–2025) are available and correctly named.
- [ ] The correct `Peshawar_Boundary.geojson` is available.
- [ ] Raster CRS, transform, resolution, dimensions, NoData values, and spatial alignment are checked.
- [ ] Notebook input and output paths match the repository or execution environment.
- [ ] The GEE `MASK_QA` mode has been run and its export inspected.
- [ ] At least one annual GEE export batch has been checked before running the full production period.
- [ ] Notebook outputs, QA/QC records, manifests, and checksums are retained where applicable.
- [ ] Package versions and execution environment are recorded.
- [ ] Any data or software restrictions are documented.

The GEE validation report specifically recommends live acceptance checks for the boundary mask, a one-year NDVI/LST export, and a shard coverage report before launching the remaining exports.

## 8. Large files and GitHub upload considerations

GitHub's browser upload and ordinary Git push have file-size limits. Check the current GitHub documentation before uploading large GeoTIFFs or archives. Avoid committing the original ZIP archives if their extracted contents are already organized in the repository.

For large raster datasets, consider one of these approaches:

- Keep the data in an approved institutional or public repository and document stable access instructions here.
- Use Git Large File Storage (Git LFS) if the dataset is appropriate for version control and the account/repository quota supports it.
- Publish a small, clearly documented sample dataset only if it is scientifically representative and its use is permitted.

Do not upload confidential, restricted, licensed, or third-party data without permission. Do not commit credentials, access tokens, private service-account files, or personal records.

## 9. Citation and attribution

If this repository supports a paper or thesis, cite the associated research publication or thesis once its bibliographic details are finalized. Until then, replace the following placeholder with the final citation:

> Hayat, M. ([Year]). *A Computational Geospatial Framework for NDVI–LST Coupling, Hotspot Detection, and Spatial Decision Modeling in Peshawar*. [Thesis or paper details to be completed].

Also cite the underlying satellite data, boundary datasets, and software libraries according to their providers' citation requirements.

## 10. License and data-use statement

No open-source software license or data redistribution permission was supplied with the project archives. Do not assume that the repository is open for unrestricted reuse. Add a `LICENSE` file only after confirming the intended license and your right to distribute all included materials. Document third-party data terms separately.

## 11. Contact

**Researcher:** Mubbashir Hayat  
**Programme:** MS Information Technology  
**Institution:** University of Agriculture, Peshawar  
**Research topic:** NDVI–LST integration, hotspot analysis, and spatial decision modeling in Peshawar
