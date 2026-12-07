// Every tuning number, colour and layout rect in one place. The playfield is a fixed
// 1280x480 logical area (the screenshots are exactly 1280x480); the renderer scales it to
// fit the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 480 };

/** Game clock: minutes after midnight. 04:47 = 287, ferry leaves 05:30 = 330. */
export const CLOCK_START = 287;
export const CLOCK_DEADLINE = 330;
/** Game-minutes added by each meaningful action. */
export const CLOCK_PER_ACTION = 2;

export const PALETTE = {
  backdrop: '#17100a',
  hud: '#1d130b',
  hudLine: '#6b4a26',
  gold: '#f2c94c',
  goldDim: '#b98a2e',
  cream: '#f7ead2',
  text: '#f7ead2',
  muted: '#c9b18c',
  panel: '#241708',
  panelEdge: '#8a6a35',
  dialog: '#20140a',
  skyTop: '#3a2a5e',
  skyMid: '#b4502e',
  skyLow: '#f2a24c',
  sea: '#1e4d5c',
  wood: '#6e4522',
  woodDark: '#4a2c14',
  counter: '#7a4e28',
  flame: '#ff9a2a',
  flameCore: '#ffe08a',
};

export const FONT_SERIF = "Georgia, 'Times New Roman', serif";
export const FONT_SANS = "system-ui, -apple-system, 'Segoe UI', sans-serif";

/** Hotspot rectangles in logical coordinates (x, y, w, h). */
export const HOTSPOTS = {
  sack: { x: 52, y: 196, w: 128, h: 112, label: 'KARUNG KOPI', hint: 'Karung biji kopi robusta' },
  stove: { x: 208, y: 218, w: 150, h: 92, label: 'KOMPOR', hint: 'Kompor minyak tanah' },
  kettle: { x: 232, y: 150, w: 104, h: 72, label: 'CERET', hint: 'Ceret air panas' },
  drawer: { x: 636, y: 240, w: 128, h: 70, label: 'LACI TERKUNCI', hint: 'Laci meja kasir' },
  darma: { x: 976, y: 108, w: 208, h: 202, label: 'PAK DARMA', hint: 'Kepala pelabuhan' },
};

/** Inventory slots (4), drawn in the bottom strip. */
export const INV_SLOTS = [
  { x: 300, y: 406, w: 96, h: 66 },
  { x: 404, y: 406, w: 96, h: 66 },
  { x: 508, y: 406, w: 96, h: 66 },
  { x: 612, y: 406, w: 96, h: 66 },
];

export const ITEMS = {
  lighter: { id: 'lighter', name: 'KOREK API', short: 'Korek' },
  key: { id: 'key', name: 'KUNCI KUNINGAN', short: 'Kunci' },
  cup: { id: 'cup', name: 'CANGKIR PUSAKA', short: 'Cangkir' },
  coffee: { id: 'coffee', name: 'KOPI TUBRUK', short: 'Kopi' },
  beans: { id: 'beans', name: 'BIJI KOPI', short: 'Biji' },
};

export const BEST_KEY = 'kopi-terakhir-bu-lastri.best';
