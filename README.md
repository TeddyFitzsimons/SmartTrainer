# SmartTrainer — Muscle Explorer (website)

Vanilla TypeScript + Three.js + Vite. Light website layout, supplied SmartTrainer logo, 33 workout groups and 31 illustrative exercise presets. Real anatomy model required; no placeholder mannequin. 

## Quick start

Install [Node.js 22 LTS](https://nodejs.org/) if needed. On macOS, double-click `Start SmartTrainer.command` (or run `bash "Start SmartTrainer.command"` from this directory). On Windows, double-click `Start SmartTrainer.bat`. The scripts install dependencies, download the anatomical model, and open the local website. Internet is required on first setup. Keep the terminal open while using the website.

## Local setup

```sh
npm install
npm run setup
npm run dev
```

Open the local URL Vite prints. Setup copies the Draco decoder from the installed Three.js package and downloads the real 3D mesh to `public/anatomy.glb`. If the download fails, manually download https://raw.githubusercontent.com/tiralonghipol/free-muscles/main/public/anatomy.glb and save it there. Reload the site. Once the assets and dependencies are installed, the local website does not need the external model server. `npm run build` creates the static website in `dist/`.

The separate HTML preview requires internet for the Three.js modules and Draco decoder. It can open a manually downloaded `.glb` through the file picker (no upload to a server). The local Vite build is preferred.

The supplied logo is used with its transparent margins cropped; no other brand assets were invented. Exercise mappings are qualitative, not measured activation. Model visibility depends on its source mesh labels; deeper muscles may be occluded. The model uses real anatomical geometry, not photorealistic fiber textures. The current environment cannot download the binary model or npm dependencies; full WebGL verification is not completed.

Anatomy: Free Muscle (https://github.com/tiralonghipol/free-muscles), adapted from Z-Anatomy / BodyParts3D, © Database Center for Life Science. Model CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/). Maintain attribution and share-alike for modified model assets.

## Package status

The ZIP includes all authored TypeScript, CSS, HTML, logo, configuration, and setup scripts, plus a standalone preview. It does **not** include the upstream anatomy.glb binary, npm dependencies, or a prebuilt offline distribution. Setup retrieves those assets; the binary could not be downloaded in the packaging environment. No end-to-end rendering test has been performed. The standalone preview is not the recommended way to run the website.
