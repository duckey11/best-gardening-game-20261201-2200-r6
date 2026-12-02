// Drawing only: the night sky, the moon, the three stone terraces, the 14
// blooms at their 5 stages, the owl, the well, the HUD (moon calendar,
// forecast, seed and harvest panels, coins, visitors, medals) and the
// shop / night-report / season-end overlays. State in, pixels out.
import { FIELD, FONT, PALETTE, TERRACE, bedRect } from './config.js';
import { PLANTS, PLANT_BY_ID, STAGES, stageOf } from './plants.js';
import { SHOP, VISITORS, WEATHER, phaseOf } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

// Fixed stars, drawn from a tiny table so the sky never flickers.
const STARS = [];
for (let i = 0; i < 90; i += 1) {
  const a = (i * 2654435761) % 1000 / 1000;
  const b = (i * 40503) % 1000 / 1000;
  STARS.push({ x: 210 + a * 850, y: 70 + b * 90, r: 0.6 + (a * 7 % 1) * 1.2, tw: (i % 5) * 0.7 });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function star(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const ang = (i * Math.PI) / 5 - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(ang) * rad;
    const py = y + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const w = Math.round(window.innerWidth * ratio);
    const h = Math.round(window.innerHeight * ratio);
    canvas.width = w;
    canvas.height = h;
    view.scale = Math.min(w / FIELD.width, h / FIELD.height);
    view.x = (w - FIELD.width * view.scale) / 2;
    view.y = (h - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align = 'left', bold = false) {
    const key = `${size}:${bold ? 1 : 0}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? '700 ' : ''}${size}px ${FONT}`);
    ctx.font = fonts.get(key);
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(value, x, y);
  }

  function panel(x, y, w, h, title) {
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    ctx.stroke();
    if (title) text(title, x + 12, y + 22, 13, PALETTE.gold, 'left', true);
  }

  // ---- the plant itself, drawn by shape at a growth stage ----
  function drawBloom(plant, cx, baseY, size, stage, glow) {
    const s = size * (0.45 + 0.14 * stage);
    const topY = baseY - s * 1.1;
    // Stem.
    ctx.strokeStyle = PALETTE.stem;
    ctx.lineWidth = Math.max(2, s * 0.08);
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.quadraticCurveTo(cx - s * 0.12, baseY - s * 0.5, cx, topY + s * 0.3);
    ctx.stroke();
    // Leaves.
    ctx.fillStyle = PALETTE.leaf;
    ctx.beginPath();
    ctx.ellipse(cx - s * 0.22, baseY - s * 0.35, s * 0.24, s * 0.09, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx + s * 0.22, baseY - s * 0.55, s * 0.24, s * 0.09, 0.5, 0, Math.PI * 2);
    ctx.fill();
    if (glow) {
      ctx.save();
      ctx.shadowColor = plant.glow;
      ctx.shadowBlur = 18;
      ctx.fillStyle = plant.glow;
      ctx.beginPath();
      ctx.arc(cx, topY, s * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = plant.color;
    ctx.strokeStyle = plant.color;
    const cy = topY;
    switch (plant.shape) {
      case 'petal5':
        for (let i = 0; i < 5; i += 1) {
          const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
          ctx.beginPath();
          ctx.ellipse(cx + Math.cos(a) * s * 0.32, cy + Math.sin(a) * s * 0.32, s * 0.26, s * 0.16, a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = plant.glow;
        ctx.beginPath();
        ctx.arc(cx, cy, s * 0.16, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'bell':
        ctx.beginPath();
        ctx.moveTo(cx - s * 0.12, cy - s * 0.3);
        ctx.quadraticCurveTo(cx - s * 0.42, cy + s * 0.25, cx - s * 0.3, cy + s * 0.42);
        ctx.lineTo(cx + s * 0.3, cy + s * 0.42);
        ctx.quadraticCurveTo(cx + s * 0.42, cy + s * 0.25, cx + s * 0.12, cy - s * 0.3);
        ctx.closePath();
        ctx.fill();
        break;
      case 'cap':
        ctx.beginPath();
        ctx.arc(cx, cy + s * 0.1, s * 0.42, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(cx - s * 0.15, cy - s * 0.05, s * 0.07, 0, Math.PI * 2);
        ctx.arc(cx + s * 0.18, cy + s * 0.02, s * 0.05, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'star':
        star(ctx, cx, cy, s * 0.5, plant.color);
        break;
      case 'cup':
        ctx.beginPath();
        ctx.moveTo(cx - s * 0.34, cy - s * 0.3);
        ctx.quadraticCurveTo(cx - s * 0.4, cy + s * 0.4, cx, cy + s * 0.45);
        ctx.quadraticCurveTo(cx + s * 0.4, cy + s * 0.4, cx + s * 0.34, cy - s * 0.3);
        ctx.lineTo(cx + s * 0.17, cy - s * 0.12);
        ctx.lineTo(cx, cy - s * 0.3);
        ctx.lineTo(cx - s * 0.17, cy - s * 0.12);
        ctx.closePath();
        ctx.fill();
        break;
      case 'spike':
        ctx.lineWidth = Math.max(2, s * 0.07);
        for (let i = -2; i <= 2; i += 1) {
          ctx.beginPath();
          ctx.moveTo(cx + i * s * 0.14, cy + s * 0.4);
          ctx.lineTo(cx + i * s * 0.2, cy - s * 0.45 + Math.abs(i) * s * 0.12);
          ctx.stroke();
        }
        break;
      case 'leaf':
        for (let i = -1; i <= 1; i += 1) {
          ctx.beginPath();
          ctx.ellipse(cx + i * s * 0.24, cy + Math.abs(i) * s * 0.12, s * 0.22, s * 0.3, i * 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      case 'daisy':
        for (let i = 0; i < 8; i += 1) {
          const a = (i * Math.PI * 2) / 8;
          ctx.beginPath();
          ctx.ellipse(cx + Math.cos(a) * s * 0.3, cy + Math.sin(a) * s * 0.3, s * 0.2, s * 0.1, a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#ffd34d';
        ctx.beginPath();
        ctx.arc(cx, cy, s * 0.16, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'orchid':
        for (let i = -1; i <= 1; i += 1) {
          ctx.beginPath();
          ctx.ellipse(cx + i * s * 0.3, cy - s * 0.05, s * 0.22, s * 0.34, i * 0.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = plant.glow;
        ctx.beginPath();
        ctx.ellipse(cx, cy + s * 0.28, s * 0.18, s * 0.12, 0, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'berry':
        ctx.fillStyle = plant.color;
        for (const [dx, dy] of [[-0.2, 0], [0.2, 0], [0, -0.22], [-0.1, 0.2], [0.12, 0.2]]) {
          ctx.beginPath();
          ctx.arc(cx + dx * s, cy + dy * s, s * 0.16, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      case 'rose':
        ctx.beginPath();
        ctx.arc(cx, cy, s * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = plant.glow;
        ctx.lineWidth = Math.max(1.5, s * 0.06);
        ctx.beginPath();
        ctx.arc(cx, cy, s * 0.24, 0.5, 5.2);
        ctx.stroke();
        break;
      case 'lotus':
        for (let i = -2; i <= 2; i += 1) {
          ctx.beginPath();
          ctx.ellipse(cx + i * s * 0.2, cy - Math.abs(i) * s * -0.02, s * 0.16, s * 0.36, i * 0.35, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      case 'fern':
        ctx.strokeStyle = plant.color;
        ctx.lineWidth = Math.max(2, s * 0.07);
        for (let i = -2; i <= 2; i += 1) {
          ctx.beginPath();
          ctx.moveTo(cx, cy + s * 0.4);
          ctx.quadraticCurveTo(cx + i * s * 0.3, cy - s * 0.1, cx + i * s * 0.45, cy - s * 0.5 + Math.abs(i) * s * 0.1);
          ctx.stroke();
        }
        break;
      default:
        ctx.beginPath();
        ctx.arc(cx, cy, s * 0.4, 0, Math.PI * 2);
        ctx.fill();
    }
  }

  function drawPlant(bed, rect, festivalNight) {
    const cx = rect.x + rect.w / 2;
    const baseY = rect.y + rect.h - 26;
    if (bed.rotten) {
      ctx.strokeStyle = '#8a6a4a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, baseY);
      ctx.quadraticCurveTo(cx + 14, baseY - 18, cx + 4, baseY - 30);
      ctx.stroke();
      text('wilted - click to uproot', cx, rect.y + 16, 11, PALETTE.warn, 'center');
      return;
    }
    if (!bed.plant) {
      // Bare soil: a few pebbles and the moisture sheen.
      ctx.fillStyle = '#4a382a';
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.arc(rect.x + 24 + i * 52, baseY - 6, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    const plant = PLANT_BY_ID[bed.plant];
    const stage = stageOf(plant, bed.points);
    if (stage === 0) {
      ctx.fillStyle = '#d8c9a8';
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.arc(cx - 12 + i * 12, baseY - 4, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      text(plant.name, cx, rect.y + 16, 11, PALETTE.muted, 'center');
      return;
    }
    if (stage === 1) {
      ctx.strokeStyle = PALETTE.stem;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, baseY);
      ctx.lineTo(cx, baseY - 22);
      ctx.stroke();
      ctx.fillStyle = PALETTE.leaf;
      ctx.beginPath();
      ctx.ellipse(cx - 9, baseY - 16, 9, 4, -0.5, 0, Math.PI * 2);
      ctx.ellipse(cx + 9, baseY - 20, 9, 4, 0.5, 0, Math.PI * 2);
      ctx.fill();
      text(plant.name, cx, rect.y + 16, 11, PALETTE.muted, 'center');
      return;
    }
    if (stage === 2) {
      drawBloom(plant, cx, baseY, 26, 1, false);
      ctx.fillStyle = plant.color;
      ctx.beginPath();
      ctx.arc(cx, baseY - 34, 7, 0, Math.PI * 2);
      ctx.fill();
      text(plant.name + ' (bud)', cx, rect.y + 16, 11, PALETTE.muted, 'center');
      return;
    }
    const festival = festivalNight;
    drawBloom(plant, cx, baseY, 34, stage, stage === 4 || festival);
    if (stage === 4) {
      text('READY', cx, rect.y + 16, 12, PALETTE.gold, 'center', true);
    } else {
      text(`${plant.name} - ${STAGES[stage]}`, cx, rect.y + 16, 11, PALETTE.muted, 'center');
    }
  }

  function drawSky(state, time) {
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, PALETTE.skyTop);
    grad.addColorStop(0.55, PALETTE.skyBottom);
    grad.addColorStop(1, '#10142a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Stars.
    for (const s of STARS) {
      const a = 0.45 + 0.4 * Math.sin(time * 0.8 + s.tw);
      ctx.fillStyle = `rgba(230,235,255,${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    // The big silver moon.
    const mx = 1005;
    const my = 112;
    ctx.save();
    ctx.shadowColor = PALETTE.moonGlow;
    ctx.shadowBlur = 34;
    ctx.fillStyle = PALETTE.moon;
    ctx.beginPath();
    ctx.arc(mx, my, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(160,170,200,0.5)';
    for (const [cx, cy, cr] of [[-12, -8, 7], [10, 12, 5], [14, -14, 4]]) {
      ctx.beginPath();
      ctx.arc(mx + cx, my + cy, cr, 0, Math.PI * 2);
      ctx.fill();
    }
    // Hills behind the terraces.
    ctx.fillStyle = PALETTE.hill;
    ctx.beginPath();
    ctx.moveTo(200, 170);
    ctx.quadraticCurveTo(420, 108, 640, 162);
    ctx.quadraticCurveTo(860, 205, 1080, 160);
    ctx.lineTo(1080, 180);
    ctx.lineTo(200, 180);
    ctx.closePath();
    ctx.fill();
    // The old owl on its fence perch, top-left of the terraces.
    const ox = 232;
    const oy = 148;
    ctx.strokeStyle = '#6a5a42';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(ox - 26, oy + 18);
    ctx.lineTo(ox + 26, oy + 18);
    ctx.stroke();
    ctx.fillStyle = '#7a6a52';
    ctx.beginPath();
    ctx.ellipse(ox, oy + 4, 13, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a7a62';
    ctx.beginPath();
    ctx.arc(ox, oy - 12, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd34d';
    ctx.beginPath();
    ctx.arc(ox - 4, oy - 13, 2.6, 0, Math.PI * 2);
    ctx.arc(ox + 4, oy - 13, 2.6, 0, Math.PI * 2);
    ctx.fill();
    text('Old Hoot the owl', ox + 34, oy + 8, 11, PALETTE.muted, 'left');
  }

  function drawBeds(state) {
    for (let i = 0; i < state.beds.length; i += 1) {
      const bed = state.beds[i];
      const r = bedRect(i);
      // Stone terrace slab.
      ctx.fillStyle = PALETTE.terrace;
      roundRect(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 8);
      ctx.fill();
      ctx.fillStyle = PALETTE.terraceTop;
      ctx.fillRect(r.x - 4, r.y - 4, r.w + 8, 6);
      // Soil.
      ctx.fillStyle = bed.moisture > 40 ? PALETTE.soilWet : PALETTE.soil;
      roundRect(ctx, r.x, r.y, r.w, r.h, 6);
      ctx.fill();
      drawPlant(bed, r, state.night === 28);
      // Moisture bar.
      ctx.fillStyle = '#141828';
      ctx.fillRect(r.x + 8, r.y + r.h - 14, r.w - 16, 6);
      ctx.fillStyle = PALETTE.water;
      ctx.fillRect(r.x + 8, r.y + r.h - 14, (r.w - 16) * (bed.moisture / 100), 6);
      // Fertility pips.
      for (let f = 0; f < 5; f += 1) {
        ctx.fillStyle = f < Math.round(bed.fertility / 20) ? '#c9a86a' : '#2a2f45';
        ctx.beginPath();
        ctx.arc(r.x + 14 + f * 12, r.y + r.h - 24, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      if (bed.lantern > 0) {
        ctx.fillStyle = '#ffd34d';
        ctx.beginPath();
        ctx.arc(r.x + r.w - 14, r.y + 14, 6, 0, Math.PI * 2);
        ctx.fill();
        text(`${bed.lantern}n`, r.x + r.w - 24, r.y + 18, 10, PALETTE.gold, 'right');
      }
      if (bed.net > 0) {
        ctx.strokeStyle = 'rgba(220,230,255,0.65)';
        ctx.lineWidth = 1;
        for (let gx = 0; gx < 4; gx += 1) {
          ctx.beginPath();
          ctx.moveTo(r.x + 10 + gx * 40, r.y + 6);
          ctx.lineTo(r.x + 10 + gx * 40, r.y + r.h - 30);
          ctx.stroke();
        }
      }
      if (bed.firefly) {
        ctx.fillStyle = '#ffe066';
        for (let k = 0; k < 3; k += 1) {
          ctx.beginPath();
          ctx.arc(r.x + 30 + k * 50, r.y + 30 + (k % 2) * 30, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  function drawTopBar(state) {
    ctx.fillStyle = '#0d1126';
    ctx.fillRect(0, 0, FIELD.width, 64);
    text('MOONPETAL TERRACE', 16, 26, 21, PALETTE.text, 'left', true);
    text('14 night blooms, 15 terrace beds, the moon waters while you sleep', 16, 48, 12, PALETTE.muted, 'left');
    // Moon calendar: 28 nights, 4 phases of 7.
    const cx0 = 392;
    const cw = 19;
    for (let n = 1; n <= 28; n += 1) {
      const x = cx0 + (n - 1) * cw;
      const isNow = n === state.night;
      const isPast = n < state.night;
      ctx.fillStyle = isNow ? PALETTE.gold : isPast ? '#2a3358' : '#1b2242';
      roundRect(ctx, x, 12, cw - 2, 20, 4);
      ctx.fill();
      text(String(n), x + (cw - 2) / 2, 27, 11, isNow ? '#14141f' : PALETTE.text, 'center', isNow);
      if ((n - 1) % 7 === 0) {
        text(['New', 'Crescent', 'Full', 'Waning'][(n - 1) / 7], x, 46, 10, PALETTE.muted, 'left');
      }
    }
    text(`Night ${state.night}/28`, cx0, 62, 11, PALETTE.gold, 'left', true);
    // Forecast for the next 3 nights.
    const fx = 968;
    text('Next 3 nights:', fx, 24, 12, PALETTE.muted, 'left', true);
    const f1 = state.night <= 28 ? WEATHER[state.weather[state.night - 1]] : '-';
    const f2 = state.night + 1 <= 28 ? WEATHER[state.weather[state.night]] : '-';
    const f3 = state.night + 2 <= 28 ? WEATHER[state.weather[state.night + 1]] : '-';
    text(`${f1}  |  ${f2}  |  ${f3}`, fx, 44, 11, PALETTE.text, 'left');
    text(`${phaseOf(state.night)} Moon`, 1180, 26, 13, PALETTE.gold, 'right', true);
    if (state.night === 28) text('MOON FESTIVAL', 1180, 48, 12, '#ff8fa3', 'right', true);
  }

  function drawLeftPanel(state) {
    panel(8, 72, 192, 640, 'SEEDS - click to pick');
    for (let i = 0; i < PLANTS.length; i += 1) {
      const p = PLANTS[i];
      const y = 104 + i * 30;
      const count = state.seeds[p.id] ?? 0;
      const sel = state.selected.kind === 'seed' && state.selected.id === p.id;
      if (sel) {
        ctx.fillStyle = '#2c3a6e';
        roundRect(ctx, 14, y - 2, 180, 28, 6);
        ctx.fill();
      }
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(26, y + 11, 6, 0, Math.PI * 2);
      ctx.fill();
      text(p.name, 38, y + 15, 12, count > 0 ? PALETTE.text : PALETTE.muted, 'left');
      text(count > 0 ? `x${count}` : 'shop', 188, y + 15, 11, count > 0 ? PALETTE.gold : PALETTE.muted, 'right');
      text(`${i + 1}`, 14, y + 15, 10, PALETTE.muted, 'left');
    }
    // Watering can gauge + well.
    const gy = 540;
    text('WATERING CAN', 20, gy, 12, PALETTE.gold, 'left', true);
    ctx.fillStyle = '#141828';
    ctx.fillRect(20, gy + 10, 168, 12);
    ctx.fillStyle = PALETTE.water;
    ctx.fillRect(20, gy + 10, 168 * (state.water / state.canCap), 12);
    text(`${state.water}/${state.canCap} pours`, 20, gy + 38, 12, PALETTE.text, 'left');
    text('Well: press R to refill', 20, gy + 58, 11, PALETTE.muted, 'left');
    text('Keys: 1-9 seeds, C can', 20, gy + 78, 11, PALETTE.muted, 'left');
    text('Space End Night, H harvest', 20, gy + 96, 11, PALETTE.muted, 'left');
    text('B shop, click a bed to act', 20, gy + 114, 11, PALETTE.muted, 'left');
  }

  function drawRightPanel(state) {
    panel(1080, 72, 192, 640, 'HARVEST & MARKET');
    text(`${state.coins} coins`, 1092, 118, 22, PALETTE.gold, 'left', true);
    text('click a row to sell one', 1092, 138, 10, PALETTE.muted, 'left');
    let y = 160;
    let any = false;
    for (const p of PLANTS) {
      const n = state.harvest[p.id] ?? 0;
      if (n <= 0) continue;
      any = true;
      text(p.name, 1092, y + 14, 12, PALETTE.text, 'left');
      text(`x${n} · ${state.prices[p.id]}c`, 1260, y + 14, 12, PALETTE.gold, 'right');
      y += 22;
    }
    if (!any) text('Nothing harvested yet.', 1092, 176, 12, PALETTE.muted, 'left');
    // Sell-all button.
    ctx.fillStyle = '#3a2f10';
    roundRect(ctx, 1092, 500, 168, 30, 6);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.stroke();
    text('SELL ALL', 1176, 520, 13, PALETTE.gold, 'center', true);
    // Visitors.
    text('NIGHT MARKET VISITORS', 1092, 556, 11, PALETTE.gold, 'left', true);
    state.visitors.forEach((v, i) => {
      const vy = 574 + i * 20;
      text(v.name, 1092, vy, 11, PALETTE.text, 'left');
      text(`wants ${PLANT_BY_ID[v.wanted].name}`, 1260, vy, 10, PALETTE.muted, 'right');
    });
    // Medals.
    const earned = Object.values(state.medals).filter(Boolean).length;
    text(`Medals ${earned}/7`, 1092, 700, 12, PALETTE.gold, 'left', true);
    for (let i = 0; i < 7; i += 1) {
      ctx.fillStyle = state.medals[Object.keys(state.medals)[i]] ? PALETTE.gold : '#2a2f45';
      ctx.beginPath();
      ctx.arc(1188 + i * 12, 694, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawBottomBar(state) {
    const labels = [
      ['end', 'End Night (Space)'],
      ['harvest', 'Harvest All (H)'],
      ['refill', 'Refill (R)'],
      ['shop', 'Shop (B)'],
    ];
    labels.forEach(([id, label], i) => {
      const x = 216 + i * 158;
      ctx.fillStyle = id === 'end' ? '#3a2f10' : '#1b2242';
      roundRect(ctx, x, 656, 148, 44, 8);
      ctx.fill();
      ctx.strokeStyle = id === 'end' ? PALETTE.gold : PALETTE.panelEdge;
      ctx.stroke();
      text(label, x + 74, 683, 13, id === 'end' ? PALETTE.gold : PALETTE.text, 'center', true);
    });
    const last = state.log[state.log.length - 1] ?? '';
    text(last, 216, 640, 13, PALETTE.text, 'left');
    const sel = state.selected;
    const selText = sel.kind === 'seed' ? `Holding: ${PLANT_BY_ID[sel.id].name} seeds`
      : sel.kind === 'can' ? 'Holding: watering can'
      : sel.kind === 'hand' ? 'Holding: harvest hand'
      : `Holding: ${sel.kind}`;
    text(selText, 860, 640, 13, PALETTE.muted, 'left');
  }

  function drawCursor(state) {
    const m = state.mouse;
    if (!m.inside) return;
    if (state.selected.kind === 'can') {
      // Watering can in hand, with its water level.
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.scale(1.4, 1.4);
      ctx.fillStyle = '#7a8aa8';
      roundRect(ctx, -16, -10, 30, 18, 4);
      ctx.fill();
      ctx.fillStyle = '#5a6a88';
      ctx.fillRect(-22, -4, 8, 6);
      ctx.beginPath();
      ctx.moveTo(14, -6);
      ctx.lineTo(26, 2);
      ctx.lineTo(14, 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.water;
      ctx.fillRect(-14, -8, 26 * (state.water / state.canCap), 4);
      if (state.water > 0) {
        ctx.fillStyle = 'rgba(110,198,232,0.8)';
        for (let d = 0; d < 3; d += 1) {
          ctx.beginPath();
          ctx.arc(30 + d * 4, 10 + d * 6, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    } else if (state.selected.kind === 'seed') {
      const p = PLANT_BY_ID[state.selected.id];
      ctx.fillStyle = '#c9a86a';
      ctx.beginPath();
      ctx.arc(m.x, m.y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(m.x, m.y, 5, 0, Math.PI * 2);
      ctx.fill();
      text(p.name, m.x + 14, m.y + 4, 11, PALETTE.text, 'left');
    } else {
      ctx.strokeStyle = PALETTE.text;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(m.x, m.y, 9, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawFireworks(state, time) {
    for (const f of state.fireworks) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 2 + f.t * 6);
      ctx.fillStyle = f.hue;
      ctx.globalAlpha = 0.55 + 0.45 * pulse;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r * (0.8 + pulse * 0.6), 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  function drawShop(state) {
    ctx.fillStyle = 'rgba(5,8,20,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(300, 90, 680, 540, 'MOON MARKET SHOP - click to buy, Esc to close');
    SHOP.forEach((item, i) => {
      const y = 140 + i * 54;
      const owned = (item.id === 'bigcan' && state.shopOwned.bigcan)
        || (item.id === 'fireflyjar' && state.shopOwned.fireflyjar);
      ctx.fillStyle = '#1e2547';
      roundRect(ctx, 320, y, 640, 46, 8);
      ctx.fill();
      text(item.name, 336, y + 20, 15, owned ? PALETTE.muted : PALETTE.text, 'left', true);
      text(item.desc, 336, y + 38, 12, PALETTE.muted, 'left');
      text(owned ? 'OWNED' : `${item.price} coins`, 940, y + 28, 14, owned ? PALETTE.muted : PALETTE.gold, 'right', true);
    });
    text('SEED BAGS - click to buy one', 320, 440, 13, PALETTE.gold, 'left', true);
    PLANTS.forEach((p, i) => {
      const x = 320 + (i % 7) * 92;
      const y = 452 + Math.floor(i / 7) * 52;
      ctx.fillStyle = '#1e2547';
      roundRect(ctx, x, y, 86, 44, 6);
      ctx.fill();
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(x + 12, y + 14, 5, 0, Math.PI * 2);
      ctx.fill();
      text(p.name, x + 22, y + 17, 10, PALETTE.text, 'left');
      text(`${p.seedPrice}c`, x + 43, y + 36, 11, PALETTE.gold, 'center');
    });
    text(`Coins: ${state.coins}`, 320, 600, 14, PALETTE.gold, 'left', true);
  }

  function drawReport(state) {
    const rep = state.report;
    if (!rep) return;
    ctx.fillStyle = 'rgba(5,8,20,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(340, 170, 600, 380, rep.title);
    rep.lines.forEach((line, i) => {
      text(line, 370, 230 + i * 30, 14, PALETTE.text, 'left');
    });
    text('Click or press Space to continue', 640, 510, 14, PALETTE.gold, 'center', true);
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(5,8,20,0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text('MOONPETAL', 640, 250, 64, PALETTE.text, 'center', true);
    text('TERRACE', 640, 320, 64, PALETTE.gold, 'center', true);
    text('14 night blooms, 15 terrace beds, the moon waters while you sleep', 640, 360, 16, PALETTE.muted, 'center');
    text('Plant by moonlight. Water from the old well. Sell at the night market.', 640, 392, 15, PALETTE.text, 'center');
    text('Click a seed, click a bed, press Space to end the night.', 640, 420, 15, PALETTE.text, 'center');
    text('Click or press Space to begin', 640, 470, 16, PALETTE.gold, 'center', true);
    if (best > 0) text(`Best season earnings: ${best} coins`, 640, 500, 14, PALETTE.muted, 'center');
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(5,8,20,0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(340, 150, 600, 420, 'The season ends - Moon Festival done');
    text(`Coins earned: ${state.stats.earned}`, 640, 240, 18, PALETTE.gold, 'center', true);
    text(`Blooms harvested: ${state.stats.harvested}   Sold: ${state.stats.sold}`, 640, 272, 15, PALETTE.text, 'center');
    text(`Kinds planted: ${state.stats.plantedKinds.length}/14`, 640, 300, 15, PALETTE.text, 'center');
    const earned = Object.entries(state.medals).filter(([, v]) => v).length;
    text(`Medals earned: ${earned}/7`, 640, 330, 15, PALETTE.gold, 'center', true);
    text('Press Space to tend a new season', 640, 520, 16, PALETTE.gold, 'center', true);
  }

  function draw(state, screen, best, time) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSky(state, time);
    drawBeds(state);
    if (state.night === 28) drawFireworks(state, time);
    drawTopBar(state);
    drawLeftPanel(state);
    drawRightPanel(state);
    drawBottomBar(state);
    if (state.shopOpen) drawShop(state);
    else if (state.report) drawReport(state);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_OVER) drawOver(state, best);
    if (screen === SCREEN_PLAY) drawCursor(state);
  }

  resize();
  window.addEventListener('resize', resize);
  return {
    draw,
    toLogical(clientX, clientY) {
      return { x: (clientX - view.x) / view.scale, y: (clientY - view.y) / view.scale };
    },
  };
}

// ---- click routing: one place that knows every clickable rect ----
export function clickTarget(x, y, state) {
  // Shop overlay first.
  if (state.shopOpen) {
    if (x >= 300 && x <= 980 && y >= 90 && y <= 630) {
      for (let i = 0; i < SHOP.length; i += 1) {
        const sy = 140 + i * 54;
        if (x >= 320 && x <= 960 && y >= sy && y <= sy + 46) return { type: 'shopItem', id: SHOP[i].id };
      }
      for (let i = 0; i < PLANTS.length; i += 1) {
        const sx = 320 + (i % 7) * 92;
        const sy = 452 + Math.floor(i / 7) * 52;
        if (x >= sx && x <= sx + 86 && y >= sy && y <= sy + 44) return { type: 'shopSeed', id: PLANTS[i].id };
      }
      return { type: 'shopBg' };
    }
    return { type: 'closeShop' };
  }
  if (state.report) return { type: 'report' };
  // Seed rows (left panel).
  for (let i = 0; i < PLANTS.length; i += 1) {
    const sy = 104 + i * 30;
    if (x >= 14 && x <= 194 && y >= sy - 2 && y <= sy + 26) return { type: 'seed', id: PLANTS[i].id };
  }
  // Harvest rows (right panel): click to sell one.
  let hy = 160;
  for (const p of PLANTS) {
    const n = state.harvest[p.id] ?? 0;
    if (n <= 0) continue;
    if (x >= 1092 && x <= 1260 && y >= hy && y <= hy + 22) return { type: 'harvest', id: p.id };
    hy += 22;
  }
  // Sell-all button.
  if (x >= 1092 && x <= 1260 && y >= 500 && y <= 530) return { type: 'button', id: 'sell' };
  // Bottom bar buttons.
  const buttons = ['end', 'harvest', 'refill', 'shop'];
  for (let i = 0; i < buttons.length; i += 1) {
    const bx = 216 + i * 158;
    if (x >= bx && x <= bx + 148 && y >= 656 && y <= 700) return { type: 'button', id: buttons[i] };
  }
  // Beds.
  for (let i = 0; i < state.beds.length; i += 1) {
    const r = bedRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return { type: 'bed', index: i };
  }
  return null;
}
