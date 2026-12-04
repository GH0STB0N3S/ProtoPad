/**
 * config.js — ProtoPad
 * All constants and static configuration live here and only here.
 * No other module defines constants. Import from this module; never redefine.
 *
 * Depends on: nothing
 * May be imported by: all modules
 */

const config = (() => {
  // ── App identity ────────────────────────────────────────────────────────────
  const APP_NAME        = 'ProtoPad';
  const STORAGE_KEY     = 'protopad.v1';
  const SAVE_DEBOUNCE_MS = 300;

  // ── Sheet defaults ───────────────────────────────────────────────────────────
  const SHEET_DEFAULTS = { cols: 8, rows: 25 };

  // ── FreePad constants ────────────────────────────────────────────────────────
  const FREEPAD_TWO_FINGER_UNDO_MAX_DELTA_PX = 8; // movement below this = undo, not scroll
  const FREEPAD_LAYER_PANEL_WIDTH_PX         = 240;
  const FREEPAD_DEFAULT_STROKE_WIDTH         = 2;
  const FREEPAD_MAX_STROKE_WIDTH             = 20;
  const FREEPAD_MIN_STROKE_WIDTH             = 0.5;

  // ── .fpad container format ───────────────────────────────────────────────────
  const FPAD_MANIFEST_VERSION = '1.0';
  const FPAD_MANIFEST_NAME    = 'manifest.json';
  const FPAD_LAYERS_NAME      = 'layers.json';
  const FPAD_CONTENT_DIR      = 'content/';
  const FPAD_ASSETS_DIR       = 'assets/';

  // ── Supported layer file types in FreePad ────────────────────────────────────
  // Each entry: { type, label, icon, mimeTypes[], extensions[], toolTab }
  const FREEPAD_LAYER_TYPES = Object.freeze([
    { type: 'draw',  label: 'Drawing',   icon: '✏️',  mimeTypes: [],                           extensions: [],                   toolTab: 'draw'  },
    { type: 'image', label: 'Image',     icon: '🖼️',  mimeTypes: ['image/png','image/jpeg','image/gif','image/webp','image/svg+xml'], extensions: ['png','jpg','jpeg','gif','webp','svg'], toolTab: 'image' },
    { type: 'doc',   label: 'Document',  icon: '📄',  mimeTypes: ['text/plain','text/html','text/markdown'], extensions: ['txt','html','md'],  toolTab: 'doc'   },
    { type: 'docx',  label: 'Word',      icon: '📝',  mimeTypes: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'], extensions: ['docx'], toolTab: 'doc' },
    { type: 'pdf',   label: 'PDF',       icon: '📕',  mimeTypes: ['application/pdf'],          extensions: ['pdf'],              toolTab: 'doc'   },
    { type: 'sheet', label: 'Sheet',     icon: '📊',  mimeTypes: ['text/csv','text/tab-separated-values'], extensions: ['csv','tsv'],      toolTab: 'sheet' },
    { type: 'xlsx',  label: 'Spreadsheet', icon: '📈', mimeTypes: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'], extensions: ['xlsx'], toolTab: 'sheet' },
    { type: 'model3d', label: '3D Model', icon: '🧊', mimeTypes: ['model/gltf+json','model/gltf-binary'], extensions: ['gltf','glb','obj','stl'], toolTab: 'model3d' },
    { type: 'dxf',   label: 'CAD/DXF',   icon: '📐',  mimeTypes: ['image/vnd.dxf'],            extensions: ['dxf'],              toolTab: 'cad'   },
    { type: 'audio', label: 'Audio',     icon: '🎵',  mimeTypes: ['audio/mpeg','audio/wav','audio/ogg'], extensions: ['mp3','wav','ogg'],  toolTab: 'media' },
    { type: 'video', label: 'Video',     icon: '🎬',  mimeTypes: ['video/mp4','video/webm'],   extensions: ['mp4','webm'],       toolTab: 'media' },
    { type: 'json',  label: 'JSON',      icon: '{}',  mimeTypes: ['application/json'],         extensions: ['json'],             toolTab: 'data'  },
    { type: 'xml',   label: 'XML',       icon: '</>',  mimeTypes: ['application/xml','text/xml'], extensions: ['xml'],           toolTab: 'data'  },
    { type: 'fpad',  label: 'FreePad',   icon: '🗂️',  mimeTypes: ['application/octet-stream'], extensions: ['fpad'],             toolTab: 'fpad'  },
  ]);

  // ── Template registry ────────────────────────────────────────────────────────
  // Populated by templates; config only holds the shape.
  const TEMPLATES = {};

  return Object.freeze({
    APP_NAME,
    STORAGE_KEY,
    SAVE_DEBOUNCE_MS,
    SHEET_DEFAULTS,
    FREEPAD_TWO_FINGER_UNDO_MAX_DELTA_PX,
    FREEPAD_LAYER_PANEL_WIDTH_PX,
    FREEPAD_DEFAULT_STROKE_WIDTH,
    FREEPAD_MAX_STROKE_WIDTH,
    FREEPAD_MIN_STROKE_WIDTH,
    FPAD_MANIFEST_VERSION,
    FPAD_MANIFEST_NAME,
    FPAD_LAYERS_NAME,
    FPAD_CONTENT_DIR,
    FPAD_ASSETS_DIR,
    FREEPAD_LAYER_TYPES,
    TEMPLATES,
  });
})();
