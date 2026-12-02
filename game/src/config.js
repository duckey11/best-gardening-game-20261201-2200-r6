// Every tuning number and colour for Moonpetal Terrace in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to fit.
export const FIELD = { width: 1280, height: 720 };

export const SEED = 20261201;
export const NIGHTS = 28;
export const PHASES = ['New', 'Crescent', 'Full', 'Waning'];
export const PHASE_LEN = 7;
export const BEDS = 15;
export const COLS = 5;
export const ROWS = 3;
export const CAN_CAP = 10;
export const CAN_BIG_CAP = 15;
export const START_COINS = 40;
export const MOISTURE_DECAY = 20;
export const DEW_BONUS = 20;
export const WATER_POUR = 35;
export const METEOR_FERTILITY = 12;
export const COMPOST_FERTILITY = 30;
export const FERTILITY_DECAY = 5;

export const PALETTE = {
  backdrop: '#0b0e1e',
  skyTop: '#141a38',
  skyBottom: '#232c52',
  moon: '#e8ecf7',
  moonGlow: '#c9d4f2',
  hill: '#1a2140',
  terrace: '#5a4a38',
  terraceTop: '#7a6a52',
  soil: '#3a2c22',
  soilWet: '#2c2118',
  bedEdge: '#8a7a62',
  panel: '#171d33',
  panelEdge: '#39406a',
  text: '#eef1fb',
  muted: '#9aa3c4',
  gold: '#f2c94c',
  water: '#6ec6e8',
  warn: '#ff7a6e',
  leaf: '#7fc97a',
  stem: '#5da85a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

// Geometry of the three stone terraces (5 beds x 3 rows). The sky band above
// them (y 64..170) holds the moon, stars, hills and the old owl's fence.
export const TERRACE = { x: 208, y: 170, bedW: 164, bedH: 128, gapX: 10, gapY: 26, rowStep: 150 };
export const PANEL_LEFT = { x: 8, y: 72, w: 192, h: 640 };
export const PANEL_RIGHT = { x: 1080, y: 72, w: 192, h: 640 };
export const BAR_BOTTOM = { x: 208, y: 648, w: 864, h: 64 };

export function bedRect(index) {
  const col = index % COLS;
  const row = Math.floor(index / COLS);
  return {
    x: TERRACE.x + col * (TERRACE.bedW + TERRACE.gapX),
    y: TERRACE.y + row * TERRACE.rowStep,
    w: TERRACE.bedW,
    h: TERRACE.bedH,
    row,
    col,
  };
}

// The old owl guards the beds nearest its fence perch.
export const OWL_GUARD_BEDS = [0, 1, 5];

export const BEST_KEY = 'moonpetal-terrace.best';
