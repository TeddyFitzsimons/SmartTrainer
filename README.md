# SmartTrainer — Workout Journal & Muscle Explorer v0.3

A local-first TypeScript / Three.js / Vite website. Includes the existing anatomical viewer and official SmartTrainer logo, plus a dated workout journal and exercise library.

## Quick start
Install Node.js 22 LTS (https://nodejs.org/). Extract the ZIP. On macOS, double-click `Start SmartTrainer.command` or run `bash "Start SmartTrainer.command"` in Terminal from the project directory. On Windows, double-click `Start SmartTrainer.bat`. Alternatively:

```sh
npm install
npm run setup
npm run dev
```

Open the local URL printed by Vite. Keep the terminal open. Internet is needed on initial setup. The optional Free Exercise DB dataset and anatomy GLB are downloaded by setup. If either download fails the journal remains usable. To retry: `npm run fetch:exercises` or `npm run fetch:model`.

## Journal
- Choose a date and workout name. Add exercises from the searchable library, or define a custom exercise and its muscle targets.
- Log each set's weight and reps, mark completed sets, add or copy sets, and record notes. Choose lb or kg for each workout. Negative weight means assistance; blank means bodyweight.
- Click an exercise to highlight its muscles, or use Show workout muscles / Show full day to combine all exercise targets for a workout or all workouts on the selected date. Primary takes precedence over secondary. Enable completed sets only to exclude unperformed exercises.
- Browse previous training dates, copy workouts, export CSV or JSON, and import a JSON backup. Browser localStorage saves data on this browser/origin only; export backups before clearing site data. No account, server database or cloud sync is provided.
- Optional Push and partial Pull templates are based on the visible spreadsheet rows; no historical weights or reps are assumed.

## Catalog
The built-in catalog contains 410 authored exercise forms and 3,032 explicitly labeled tempo/pause variations (3,442 entries total), not 3,442 unique movements. Technique variations inherit their base exercise's qualitative muscle mapping. The optional public-domain Free Exercise DB import adds more named exercises if downloaded successfully; duplicate names matching the built-in base catalog are excluded. Source labels distinguish these entries. Imported broad muscle labels are mapped to SmartTrainer regions, not measured muscle activation. Mappings are approximate and not independently validated for each exercise; load, technique, range of motion and individual anatomy affect actual recruitment. See `src/catalog.ts` for the catalog and mappings.

Free Exercise DB: https://github.com/yuhonas/free-exercise-db (Unlicense/public domain).

## Anatomy
The previous 3D model is retained. Setup copies the Draco decoder and downloads `public/anatomy.glb`. If this fails, use the original model file from the previous installation, or download https://raw.githubusercontent.com/tiralonghipol/free-muscles/main/public/anatomy.glb and save it in `public/`. A model file picker is also available. Model visibility depends on the source mesh labels and occlusion; deeper muscles can be hidden. The face and geometry have not been replaced.

Anatomy: Free Muscle (https://github.com/tiralonghipol/free-muscles), adapted from Z-Anatomy / BodyParts3D, © Database Center for Life Science. CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/). Retain attribution and share-alike for modified model assets.

## Package status
The ZIP includes all authored source, logo, catalog, journal, and startup scripts. It does not include npm dependencies, the external anatomy binary, or the optional imported exercise dataset. Once downloaded, the local assets can be used without contacting their original servers. `npm run build` builds the static site. Catalog and journal TypeScript were checked; catalog search, unique IDs and muscle aggregation were tested programmatically. Full browser/WebGL rendering and persistence interactions have not been verified in this environment.
