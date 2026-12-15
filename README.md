# NullBG — Free Open-Source AI Background Remover

**NullBG** is a free, privacy-first, open-source AI background remover that runs **100% inside your web browser**. No servers, no API keys, no watermarks, no credit limits — and ready to deploy on **GitHub Pages** for free.

> **Slovensky:** NullBG je bezplatný open-source AI nástroj na odstránenie pozadia z fotiek. Odstraňovanie pozadia pomocou umelej inteligencie beží priamo v tvojom prehliadači (WebGPU / WebAssembly) — žiadne fotky sa nikam neodosielajú a stiahneš si plné HD rozlíšenie zadarmo.

---

## Features

- **100% On-Device AI Privacy:** Powered by [`@imgly/background-removal`](https://github.com/imgly/background-removal-js) and `onnxruntime-web` (ISNet segmentation). Uses **WebGPU** when available with automatic **WebAssembly (CPU)** fallback.
- **Unlimited Full-Resolution Exports:** Export full-HD cutouts as **PNG**, **WebP**, or **JPEG** with zero paywalls or watermarks.
- **Interactive Studio Editor:**
  - **Split Compare Slider** to compare Original vs. Cutout side by side
  - **Magic Refine Brush** (Erase / Restore) with adjustable brush size and Undo / Redo / Reset history
  - **Background Replacement:** Transparent, Solid Colors + Color Picker, Studio Gradients, Background Blur, or Custom Image
  - **Drop Shadow** controls & **Auto-Crop** transparent margins on export
  - **One-Click Copy PNG** to clipboard
- **Batch Processing + ZIP Export:** Upload multiple images at once (`Ctrl+V` clipboard paste, drag & drop, file picker, or URL) and download all cutouts together in a `.zip` archive.
- **Bilingual UI:** Built-in Slovak (`SK`) and English (`EN`) switcher.

---

## Tech Stack

- **Frontend:** React 19 + TypeScript + Vite
- **Styling:** Tailwind CSS v4 + Lucide Icons
- **AI Inference:** `@imgly/background-removal` (`1.7.0`) + `onnxruntime-web` (`1.21.0`)
- **Packaging:** `jszip` for client-side batch ZIP downloads

---

## Run Locally

```bash
npm install
npm run dev
```

To run typechecking and build the production bundle:

```bash
npm run typecheck
npm run build
npm run preview
```

---

## Deploy Your Own Copy on GitHub Pages (Free)

This repository includes a ready-to-use GitHub Actions workflow in `.github/workflows/deploy.yml`.

1. **Fork or push** this repository to GitHub (on the `main` branch).
2. Open your repository **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **GitHub Actions**.

Every push to `main` automatically builds `dist/` and publishes your site to GitHub Pages (e.g. `https://nullsh4ard.github.io/NullBG/` for [`https://github.com/nullsh4ard/NullBG`](https://github.com/nullsh4ard/NullBG)).

*(Optional)* Set `VITE_GITHUB_URL` in your `.env` or GitHub Actions variables if you want the navbar GitHub link to point directly to your fork.

---

## Privacy Guarantee

All neural network inference runs locally in the user's browser. On the first run, the browser downloads the ISNet ONNX weights (~40 MB for the default `isnet_quint8` model) from the CDN and caches them locally. Your images never leave your device.

---

## Copyright & Attribution

**Copyright © 2026 NullSh4rd** ([https://github.com/nullsh4ard](https://github.com/nullsh4ard))  
Official Repository: [https://github.com/nullsh4ard/NullBG](https://github.com/nullsh4ard/NullBG)

Licensed under the **GNU Affero General Public License v3.0 (AGPL-3.0)** — see [LICENSE](./LICENSE) and [NOTICE](./NOTICE) for full terms. Under AGPL-3.0, anyone who copies, modifies, or hosts NullBG on the web must preserve all copyright and attribution notices (`Copyright © 2026 NullSh4rd`), clearly mark modified versions, and publish their complete source code under AGPL-3.0.
