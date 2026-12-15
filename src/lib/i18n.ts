import type { Language } from '../types/editor';

export interface Translations {
  appName: string;
  tagline: string;
  privacyBadge: string;
  modelLabel: string;
  modelFast: string;
  modelBalanced: string;
  modelHq: string;
  githubLabel: string;
  heroBadge: string;
  heroTitleStart: string;
  heroTitleAccent: string;
  heroSubtitle: string;
  benefitUnlimited: string;
  benefitPrivate: string;
  benefitNoWatermark: string;
  benefitOpenSource: string;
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
  featurePrivacyTitle: string;
  featurePrivacyDesc: string;
  featureFreeTitle: string;
  featureFreeDesc: string;
  featureGithubTitle: string;
  featureGithubDesc: string;
  footerOpenSource: string;
  footerLicense: string;
  viewResult: string;
  viewSplit: string;
  viewOriginal: string;
  brushErase: string;
  brushRestore: string;
  brushOff: string;
  brushSize: string;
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
    appName: 'NullBG',
    tagline: 'Open-Source AI Odstránenie Pozadia',
    privacyBadge: '100% Lokálne v prehliadači',
    modelLabel: 'Kvalita AI',
    modelFast: 'Rýchla (Quint8)',
    modelBalanced: 'Vyvážená (FP16)',
    modelHq: 'Najvyššia (FP32)',
    githubLabel: 'GitHub',
    heroBadge: 'Zadarmo • Open-Source (AGPL-3.0) • Bez servera',
    heroTitleStart: 'Odstráň pozadie z fotky ',
    heroTitleAccent: 'zadarmo a v plnom HD',
    heroSubtitle:
      'Bezplatný open-source nástroj na odstránenie pozadia z obrázkov. AI beží priamo v tvojom prehliadači cez WebGPU a WebAssembly — fotky sa nikam neodosielajú.',
    benefitUnlimited: 'Neobmedzené HD exporty',
    benefitPrivate: 'Nulový upload na server',
    benefitNoWatermark: 'Bez vodoznaku a registrácie',
    benefitOpenSource: 'Hostovateľné na GitHub Pages',
    dropzoneTitle: 'Nahraj obrázok alebo ho sem potiahni',
    dropzoneSubtitle: 'Podporuje PNG, JPG, WebP — aj viac fotiek naraz',
    uploadButton: 'Vybrať obrázky',
    pasteHint: 'Alebo stlač Ctrl + V pre vloženie zo schránky',
    urlToggle: 'Načítať z URL adresy',
    urlPlaceholder: 'https://example.com/photo.jpg',
    urlLoadButton: 'Načítať',
    urlError: 'Obrázok sa nepodarilo načítať (skontroluj URL alebo CORS).',
    samplesHeading: 'Nemáš po ruke fotku? Vyskúšaj ukážku:',
    samplePortrait: 'Portrét',
    sampleProduct: 'Produkt',
    samplePet: 'Psík',
    featurePrivacyTitle: '100% Súkromie na zariadení',
    featurePrivacyDesc:
      'Neurónová sieť ISNet beží lokálne na tvojej GPU/CPU. Žiadne fotky neopúšťajú tvoj počítač ani mobil.',
    featureFreeTitle: 'Plné rozlíšenie bez obmedzení',
    featureFreeDesc:
      'Žiadne kredity, žiadne zmenšené náhľady. Stiahni si originálne rozlíšenie v PNG, WebP alebo JPEG zadarmo.',
    featureGithubTitle: 'Otvorený kód & GitHub Pages',
    featureGithubDesc:
      'Otvorený zdrojový kód pod licenciou GNU AGPL-3.0 s jednoduchým nasadením na GitHub Pages.',
    footerOpenSource: 'NullBG je otvorený projekt pre každého.',
    footerLicense: 'Licencia GNU AGPL-3.0 • Powered by @imgly/background-removal',
    viewResult: 'Výsledok',
    viewSplit: 'Porovnanie',
    viewOriginal: 'Originál',
    brushErase: 'Vymazať',
    brushRestore: 'Obnoviť',
    brushOff: 'Kurzor',
    brushSize: 'Štetec',
    undo: 'Späť',
    redo: 'Znova',
    resetMask: 'Reset masky',
    zoomFit: 'Prispôsobiť',
    stageQueued: 'Čaká v poradí...',
    stageDownloading: 'Sťahujem AI model (len pri prvom spustení)...',
    stageProcessing: 'Odstraňujem pozadie pomocou AI...',
    stageFirstRunNote: 'Prvé spustenie stiahne AI model (~40 MB) a uloží ho do cache prehliadača.',
    errorTitle: 'Spracovanie zlyhalo',
    retryButton: 'Skúsiť znova',
    panelBackground: 'Pozadie',
    bgTransparent: 'Priehľadné',
    bgColor: 'Farba',
    bgGradient: 'Prechod',
    bgBlur: 'Rozmazať',
    bgImage: 'Vlastný obr.',
    bgCustomColor: 'Vlastná farba',
    bgBlurStrength: 'Intenzita rozmazania',
    bgUploadImage: 'Nahrať pozadie',
    bgChangeImage: 'Zmeniť obrázok pozadia',
    panelAdjustments: 'Úpravy',
    shadowToggle: 'Vrhaný tieň',
    shadowBlur: 'Rozptyl tieňa',
    shadowOpacity: 'Krytie tieňa',
    autoCropToggle: 'Orezať prázdne okraje pri exporte',
    reprocessButton: 'Prepočítať aktuálnym AI modelom',
    panelExport: 'Export',
    exportFormat: 'Formát súboru',
    exportQuality: 'Kvalita kompresie',
    fullHdBadge: 'Plné rozlíšenie zadarmo',
    downloadButton: 'Stiahnuť',
    copyButton: 'Kopírovať PNG',
    copiedButton: 'Skopírované!',
    copyFailed: 'Kopírovanie nepodporované',
    batchAddMore: 'Pridať ďalšie',
    batchDownloadZip: 'Stiahnuť všetko (.zip)',
    batchBackHome: 'Nový projekt',
    splitOriginalLabel: 'Originál',
    splitResultLabel: 'Bez pozadia',
    cacheHelpPrompt: 'Máš problém so spracovaním?',
    cacheClearButton: 'Skús vymazať cache',
    cacheClearing: 'Mažem cache...',
    madeBy: 'Vytvoril',
  },
  en: {
    appName: 'NullBG',
    tagline: 'Open-Source AI Background Remover',
    privacyBadge: '100% Local in Browser',
    modelLabel: 'AI Quality',
    modelFast: 'Fast (Quint8)',
    modelBalanced: 'Balanced (FP16)',
    modelHq: 'Max Precision (FP32)',
    githubLabel: 'GitHub',
    heroBadge: 'Free • Open-Source (AGPL-3.0) • Zero Server',
    heroTitleStart: 'Remove image backgrounds ',
    heroTitleAccent: 'free in full HD',
    heroSubtitle:
      'A free, open-source AI background remover. Inference runs directly in your browser via WebGPU and WebAssembly — your photos never leave your device.',
    benefitUnlimited: 'Unlimited HD exports',
    benefitPrivate: 'Zero server uploads',
    benefitNoWatermark: 'No watermarks or sign-ups',
    benefitOpenSource: 'GitHub Pages ready',
    dropzoneTitle: 'Upload an image or drag & drop here',
    dropzoneSubtitle: 'Supports PNG, JPG, WebP — single or batch upload',
    uploadButton: 'Upload Images',
    pasteHint: 'Or press Ctrl + V to paste from clipboard',
    urlToggle: 'Load from image URL',
    urlPlaceholder: 'https://example.com/photo.jpg',
    urlLoadButton: 'Load',
    urlError: 'Failed to load image (check the URL or CORS headers).',
    samplesHeading: 'No image handy? Try one of these:',
    samplePortrait: 'Portrait',
    sampleProduct: 'Product',
    samplePet: 'Pet',
    featurePrivacyTitle: '100% On-Device Privacy',
    featurePrivacyDesc:
      'The ISNet neural network runs locally on your GPU/CPU. No images are ever uploaded to external servers.',
    featureFreeTitle: 'Unlimited Full-Resolution HD',
    featureFreeDesc:
      'No credits, no paywalls, no compressed previews. Export full-resolution PNG, WebP, or JPEG for free.',
    featureGithubTitle: 'Open Source & GitHub Pages',
    featureGithubDesc:
      'Open-source under GNU AGPL-3.0 with automatic static deployment on GitHub Pages.',
    footerOpenSource: 'NullBG is free and open-source software for everyone.',
    footerLicense: 'Licensed under GNU AGPL-3.0 • Powered by @imgly/background-removal',
    viewResult: 'Result',
    viewSplit: 'Split Compare',
    viewOriginal: 'Original',
    brushErase: 'Erase',
    brushRestore: 'Restore',
    brushOff: 'Pan / View',
    brushSize: 'Brush',
    undo: 'Undo',
    redo: 'Redo',
    resetMask: 'Reset Mask',
    zoomFit: 'Fit',
    stageQueued: 'Queued...',
    stageDownloading: 'Downloading AI model (first run only)...',
    stageProcessing: 'Removing background with AI...',
    stageFirstRunNote: 'First run downloads the AI model (~40 MB) and caches it in your browser.',
    errorTitle: 'Processing failed',
    retryButton: 'Try again',
    panelBackground: 'Background',
    bgTransparent: 'Transparent',
    bgColor: 'Color',
    bgGradient: 'Gradient',
    bgBlur: 'Blur',
    bgImage: 'Image',
    bgCustomColor: 'Custom color',
    bgBlurStrength: 'Blur strength',
    bgUploadImage: 'Upload background',
    bgChangeImage: 'Change background image',
    panelAdjustments: 'Adjustments',
    shadowToggle: 'Drop Shadow',
    shadowBlur: 'Shadow blur',
    shadowOpacity: 'Shadow opacity',
    autoCropToggle: 'Auto-crop empty margins on export',
    reprocessButton: 'Re-run with current AI model',
    panelExport: 'Export',
    exportFormat: 'Format',
    exportQuality: 'Quality',
    fullHdBadge: 'Full Resolution Free',
    downloadButton: 'Download',
    copyButton: 'Copy PNG',
    copiedButton: 'Copied!',
    copyFailed: 'Copy not supported',
    batchAddMore: 'Add images',
    batchDownloadZip: 'Download All (.zip)',
    batchBackHome: 'New session',
    splitOriginalLabel: 'Original',
    splitResultLabel: 'Cutout',
    cacheHelpPrompt: 'Having a problem?',
    cacheClearButton: 'Try clearing cache',
    cacheClearing: 'Clearing cache...',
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
