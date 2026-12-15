import type { Language } from '../types/editor';

export interface AboutPoint {
  title: string;
  body: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

export interface Translations {
  pageTitle: string;
  appName: string;
  modelLabel: string;
  modelFast: string;
  modelBalanced: string;
  modelHq: string;
  githubLabel: string;
  heroTitle: string;
  heroSubtitle: string;
  dropzoneTitle: string;
  dropzoneSubtitle: string;
  uploadButton: string;
  pasteHint: string;
  urlToggle: string;
  urlPlaceholder: string;
  urlLoadButton: string;
  urlError: string;
  samplesHeading: string;
  samplePortrait: string;
  sampleProduct: string;
  samplePet: string;
  aboutTitle: string;
  aboutLead: string;
  aboutPoints: AboutPoint[];
  faqTitle: string;
  faqItems: FaqItem[];
  footerOpenSource: string;
  viewResult: string;
  viewSplit: string;
  viewOriginal: string;
  brushErase: string;
  brushRestore: string;
  brushOff: string;
  brushSize: string;
  brushSmart: string;
  brushManual: string;
  brushStrength: string;
  brushAi: string;
  aiSelectLoadingModel: string;
  aiSelectEncoding: string;
  aiSelectDecoding: string;
  aiSelectError: string;
  aiSelectMobileNotice: string;
  undo: string;
  redo: string;
  resetMask: string;
  zoomFit: string;
  stageQueued: string;
  stageDownloading: string;
  stageProcessing: string;
  stageFirstRunNote: string;
  errorTitle: string;
  retryButton: string;
  panelBackground: string;
  bgTransparent: string;
  bgColor: string;
  bgGradient: string;
  bgBlur: string;
  bgImage: string;
  bgCustomColor: string;
  bgBlurStrength: string;
  bgUploadImage: string;
  bgChangeImage: string;
  panelAdjustments: string;
  shadowToggle: string;
  shadowBlur: string;
  shadowOpacity: string;
  autoCropToggle: string;
  reprocessButton: string;
  panelExport: string;
  exportFormat: string;
  exportQuality: string;
  fullHdBadge: string;
  downloadButton: string;
  copyButton: string;
  copiedButton: string;
  copyFailed: string;
  batchAddMore: string;
  batchDownloadZip: string;
  batchBackHome: string;
  splitOriginalLabel: string;
  splitResultLabel: string;
  cacheHelpPrompt: string;
  cacheClearButton: string;
  cacheClearing: string;
  madeBy: string;
}

export const TRANSLATIONS: Record<Language, Translations> = {
  sk: {
    pageTitle: 'NullBG — Odstránenie pozadia z fotky zadarmo',
    appName: 'NullBG',
    modelLabel: 'Model',
    modelFast: 'Rýchly',
    modelBalanced: 'Vyvážený',
    modelHq: 'Detailný',
    githubLabel: 'GitHub',
    heroTitle: 'Odstráň pozadie z obrázka.',
    heroSubtitle: 'Beží priamo v prehliadači. Zadarmo, v plnom rozlíšení, bez registrácie.',
    dropzoneTitle: 'Potiahni sem obrázok alebo vyber zo zariadenia',
    dropzoneSubtitle: 'PNG, JPG, WebP · viac súborov naraz',
    uploadButton: 'Vybrať obrázky',
    pasteHint: 'Ctrl+V',
    urlToggle: 'Z URL',
    urlPlaceholder: 'https://example.com/photo.jpg',
    urlLoadButton: 'Načítať',
    urlError: 'Obrázok sa nepodarilo načítať (skontroluj URL alebo CORS).',
    samplesHeading: 'Alebo vyskúšaj na ukážke',
    samplePortrait: 'Portrét',
    sampleProduct: 'Produkt',
    samplePet: 'Psík',
    aboutTitle: 'Čo je NullBG',
    aboutLead:
      'Jednoduchý nástroj na vyrezanie objektov a odstránenie pozadia z fotiek. Všetko sa spracuje lokálne na tvojom zariadení, takže za výrez v plnej kvalite netreba platiť ani sa registrovať.',
    aboutPoints: [
      {
        title: 'Fotky zostávajú u teba',
        body: 'Obrázky sa nikam nenahrávajú. Model beží cez WebGPU alebo WebAssembly priamo v karte prehliadača.',
      },
      {
        title: 'Plné rozlíšenie a úpravy',
        body: 'Výsledok si stiahneš ako priehľadný PNG, WebP alebo JPEG, pridáš farbu, rozmazanie, tieň či doladíš okraje štetcom.',
      },
      {
        title: 'Otvorený kód zadarmo',
        body: 'Projekt je open-source pod licenciou GNU AGPL-3.0 a beží bez servera priamo na GitHub Pages.',
      },
    ],
    faqTitle: 'Časté otázky',
    faqItems: [
      {
        q: 'Je to naozaj zadarmo a bez vodoznaku?',
        a: 'Áno. Výpočty bežia na tvojom počítači alebo mobile, nie na platených serveroch, takže tu nie sú žiadne kredity ani obmedzené náhľady.',
      },
      {
        q: 'Prečo prvé spracovanie trvá o pár sekúnd dlhšie?',
        a: 'Pri prvom použití si prehliadač stiahne model (~40 MB) a uloží ho do lokálnej cache. Každý ďalší obrázok je už výrazne rýchlejší.',
      },
      {
        q: 'Aké formáty podporuje?',
        a: 'Nahrať môžeš PNG, JPG alebo WebP (aj viac fotiek naraz alebo cez Ctrl+V) a exportovať ako priehľadný PNG, WebP alebo JPEG.',
      },
    ],
    footerOpenSource: 'Zdrojový kód',
    viewResult: 'Výsledok',
    viewSplit: 'Porovnanie',
    viewOriginal: 'Originál',
    brushErase: 'Odstrániť',
    brushRestore: 'Ponechať',
    brushOff: 'Kurzor',
    brushSize: 'Štetec',
    brushSmart: 'Smart',
    brushManual: 'Ručne',
    brushStrength: 'Rozsah',
    brushAi: 'AI objekt',
    aiSelectLoadingModel: 'Načítavam AI výber (~14 MB)...',
    aiSelectEncoding: 'Analyzujem objekty na fotke...',
    aiSelectDecoding: 'Vyberám objekt...',
    aiSelectError: 'AI výber objektu zlyhal — skús režim Smart.',
    aiSelectMobileNotice:
      'AI objekt vyžaduje viac RAM a je dostupný na PC. Na mobile použi Smart štetec.',
    undo: 'Späť',
    redo: 'Znova',
    resetMask: 'Reset masky',
    zoomFit: 'Prispôsobiť',
    stageQueued: 'V poradí...',
    stageDownloading: 'Načítavam model (len prvýkrát)...',
    stageProcessing: 'Odstraňujem pozadie...',
    stageFirstRunNote: 'Model (~40 MB) sa uloží do prehliadača pre ďalšie použitie.',
    errorTitle: 'Spracovanie zlyhalo',
    retryButton: 'Skúsiť znova',
    panelBackground: 'Pozadie',
    bgTransparent: 'Priehľadné',
    bgColor: 'Farba',
    bgGradient: 'Prechod',
    bgBlur: 'Rozmazať',
    bgImage: 'Obrázok',
    bgCustomColor: 'Vlastná farba',
    bgBlurStrength: 'Intenzita rozmazania',
    bgUploadImage: 'Nahrať pozadie',
    bgChangeImage: 'Zmeniť pozadie',
    panelAdjustments: 'Úpravy',
    shadowToggle: 'Vrhaný tieň',
    shadowBlur: 'Rozptyl tieňa',
    shadowOpacity: 'Krytie tieňa',
    autoCropToggle: 'Orezať prázdne okraje pri exporte',
    reprocessButton: 'Spracovať znova',
    panelExport: 'Export',
    exportFormat: 'Formát',
    exportQuality: 'Kvalita',
    fullHdBadge: 'Plné rozlíšenie',
    downloadButton: 'Stiahnuť',
    copyButton: 'Kopírovať PNG',
    copiedButton: 'Skopírované',
    copyFailed: 'Kopírovanie nepodporované',
    batchAddMore: 'Pridať',
    batchDownloadZip: 'Stiahnuť všetko (.zip)',
    batchBackHome: 'Späť na úvod',
    splitOriginalLabel: 'Originál',
    splitResultLabel: 'Výrez',
    cacheHelpPrompt: 'Nefunguje niečo?',
    cacheClearButton: 'Vymazať cache',
    cacheClearing: 'Mažem...',
    madeBy: 'Vytvoril',
  },
  en: {
    pageTitle: 'NullBG — Free Background Remover | Transparent PNG Online',
    appName: 'NullBG',
    modelLabel: 'Model',
    modelFast: 'Fast',
    modelBalanced: 'Balanced',
    modelHq: 'High',
    githubLabel: 'GitHub',
    heroTitle: 'Remove image backgrounds.',
    heroSubtitle: 'Runs locally in your browser. Free, full resolution, no sign-up.',
    dropzoneTitle: 'Drop images here or browse',
    dropzoneSubtitle: 'PNG, JPG, WebP · batch supported',
    uploadButton: 'Upload images',
    pasteHint: 'Ctrl+V',
    urlToggle: 'From URL',
    urlPlaceholder: 'https://example.com/photo.jpg',
    urlLoadButton: 'Load',
    urlError: 'Failed to load image (check the URL or CORS headers).',
    samplesHeading: 'Or try a sample',
    samplePortrait: 'Portrait',
    sampleProduct: 'Product',
    samplePet: 'Pet',
    aboutTitle: 'About NullBG',
    aboutLead:
      'A lightweight background remover built to work without accounts, upload queues, or paid credits. Everything runs straight inside your browser.',
    aboutPoints: [
      {
        title: 'Private by default',
        body: 'Your photos stay on your device. Background segmentation runs locally via WebGPU or WebAssembly.',
      },
      {
        title: 'Full-resolution exports',
        body: 'Download transparent PNG, WebP, or JPEG files, swap backgrounds, add a drop shadow, or refine edges with a brush.',
      },
      {
        title: 'Open source & free',
        body: 'Published under GNU AGPL-3.0 with zero servers or tracking, hosted directly on GitHub Pages.',
      },
    ],
    faqTitle: 'Common questions',
    faqItems: [
      {
        q: 'Is NullBG really free and without watermarks?',
        a: 'Yes. Because processing runs on your own device instead of cloud GPUs, full-resolution downloads have no credits, limits, or watermarks.',
      },
      {
        q: 'Why does the first image take a few seconds longer?',
        a: 'On your first visit, the browser downloads the segmentation model (~40 MB) once and caches it locally. Subsequent images run much faster.',
      },
      {
        q: 'Which formats are supported?',
        a: 'You can upload PNG, JPG, or WebP (single images, batches, or pasted via Ctrl+V) and export as transparent PNG, WebP, or JPEG.',
      },
    ],
    footerOpenSource: 'Source',
    viewResult: 'Result',
    viewSplit: 'Compare',
    viewOriginal: 'Original',
    brushErase: 'Remove',
    brushRestore: 'Keep',
    brushOff: 'Pan',
    brushSize: 'Brush',
    brushSmart: 'Smart',
    brushManual: 'Manual',
    brushStrength: 'Reach',
    brushAi: 'AI object',
    aiSelectLoadingModel: 'Loading AI selector (~14 MB)...',
    aiSelectEncoding: 'Analyzing objects in photo...',
    aiSelectDecoding: 'Selecting object...',
    aiSelectError: 'AI object selection failed — try Smart mode.',
    aiSelectMobileNotice:
      'AI object needs more RAM and is available on desktop. Use Smart brush on mobile.',
    undo: 'Undo',
    redo: 'Redo',
    resetMask: 'Reset',
    zoomFit: 'Fit',
    stageQueued: 'Queued...',
    stageDownloading: 'Loading model (first time only)...',
    stageProcessing: 'Removing background...',
    stageFirstRunNote: 'Model (~40 MB) is cached locally for future runs.',
    errorTitle: 'Processing failed',
    retryButton: 'Try again',
    panelBackground: 'Background',
    bgTransparent: 'None',
    bgColor: 'Color',
    bgGradient: 'Gradient',
    bgBlur: 'Blur',
    bgImage: 'Image',
    bgCustomColor: 'Custom color',
    bgBlurStrength: 'Blur strength',
    bgUploadImage: 'Upload background',
    bgChangeImage: 'Change background',
    panelAdjustments: 'Adjustments',
    shadowToggle: 'Drop shadow',
    shadowBlur: 'Shadow blur',
    shadowOpacity: 'Shadow opacity',
    autoCropToggle: 'Auto-crop empty margins on export',
    reprocessButton: 'Re-run cutout',
    panelExport: 'Export',
    exportFormat: 'Format',
    exportQuality: 'Quality',
    fullHdBadge: 'Full resolution',
    downloadButton: 'Download',
    copyButton: 'Copy PNG',
    copiedButton: 'Copied',
    copyFailed: 'Copy not supported',
    batchAddMore: 'Add',
    batchDownloadZip: 'Download all (.zip)',
    batchBackHome: 'New session',
    splitOriginalLabel: 'Original',
    splitResultLabel: 'Cutout',
    cacheHelpPrompt: 'Something stuck?',
    cacheClearButton: 'Clear cache',
    cacheClearing: 'Clearing...',
    madeBy: 'Made by',
  },
};

export function detectDefaultLanguage(): Language {
  if (typeof navigator === 'undefined') return 'en';
  const lang = (navigator.language || '').toLowerCase();
  if (lang.startsWith('sk') || lang.startsWith('cs')) {
    return 'sk';
  }
  return 'en';
}
