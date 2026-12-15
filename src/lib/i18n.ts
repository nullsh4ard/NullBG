import type { Language } from '../types/editor';

export interface Translations {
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
  footerOpenSource: string;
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
    footerOpenSource: 'Zdrojový kód',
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
    footerOpenSource: 'Source',
    viewResult: 'Result',
    viewSplit: 'Compare',
    viewOriginal: 'Original',
    brushErase: 'Erase',
    brushRestore: 'Restore',
    brushOff: 'Pan',
    brushSize: 'Brush',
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
