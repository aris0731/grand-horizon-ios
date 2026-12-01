// Grand Horizon AAA Procedural PBR Material & Texture Kit (Zero Network Cost)
// Follows threejs-aaa-graphics-builder authoring recipes: crisp wood planks, riveted naval steel,
// carbon stealth hex plates, painted hero sail crests, embossed "?" mystery crates, and island terrain.
import * as THREE from "three";

const cache = new Map();

function makeCanvasTexture(key, width, height, drawFn, { repeat = [1, 1], srgb = true } = {}) {
  if (cache.has(key)) return cache.get(key);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  drawFn(ctx, width, height);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = 8;
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  cache.set(key, tex);
  return tex;
}

export function getWoodDeckTextures() {
  const map = makeCanvasTexture("wood_deck_map", 512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#8a4b20";
    ctx.fillRect(0, 0, w, h);
    const planks = 12;
    const pw = w / planks;
    for (let i = 0; i < planks; i++) {
      const shade = ((i * 37) % 24) - 12;
      ctx.fillStyle = `rgb(${138 + shade}, ${76 + Math.round(shade * 0.6)}, ${34 + Math.round(shade * 0.35)})`;
      ctx.fillRect(i * pw + 1, 0, pw - 2, h);
      // Wood grain streaks
      ctx.strokeStyle = "rgba(55,25,8,0.22)";
      ctx.lineWidth = 1.2;
      for (let g = 0; g < 6; g++) {
        const gx = i * pw + 4 + ((g * 7 + i * 3) % Math.max(4, pw - 8));
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.bezierCurveTo(gx + 3, h * 0.33, gx - 3, h * 0.66, gx, h);
        ctx.stroke();
      }
      // Plank seam
      ctx.fillStyle = "#2f1506";
      ctx.fillRect(i * pw, 0, 2, h);
      // Cross-plank joints & brass nails
      const jointY = ((i * 113) % h);
      ctx.fillRect(i * pw, jointY, pw, 2);
      ctx.fillStyle = "#d97706";
      ctx.fillRect(i * pw + 6, (jointY + 8) % h, 3, 3);
      ctx.fillRect(i * pw + pw - 9, (jointY + 8) % h, 3, 3);
    }
  }, { repeat: [2, 4], srgb: true });

  const bumpMap = makeCanvasTexture("wood_deck_bump", 512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#909090";
    ctx.fillRect(0, 0, w, h);
    const pw = w / 12;
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = "#181818";
      ctx.fillRect(i * pw, 0, 2, h);
      ctx.fillRect(i * pw, (i * 113) % h, pw, 2);
    }
  }, { repeat: [2, 4], srgb: false });

  return { map, bumpMap };
}

export function getNavalSteelTextures(baseHex = "#334155") {
  const key = `steel_${baseHex}`;
  const map = makeCanvasTexture(`${key}_map`, 512, 512, (ctx, w, h) => {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);
    // Panel grid
    const cols = 4, rows = 8;
    const cw = w / cols, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const delta = (((r * 17 + c * 31) % 14) - 7) * 0.015;
        ctx.fillStyle = delta > 0 ? `rgba(255,255,255,${delta})` : `rgba(0,0,0,${-delta})`;
        ctx.fillRect(c * cw + 2, r * rh + 2, cw - 4, rh - 4);
        ctx.strokeStyle = "rgba(8,15,28,0.45)";
        ctx.lineWidth = 2;
        ctx.strokeRect(c * cw + 1, r * rh + 1, cw - 2, rh - 2);
        // Corner rivets
        ctx.fillStyle = "rgba(255,255,255,0.22)";
        for (const [rx, ry] of [[8, 8], [cw - 8, 8], [8, rh - 8], [cw - 8, rh - 8]]) {
          ctx.beginPath();
          ctx.arc(c * cw + rx, r * rh + ry, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    // Subtle waterline weathering stripe
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "rgba(255,255,255,0.06)");
    grad.addColorStop(0.7, "rgba(0,0,0,0.0)");
    grad.addColorStop(1, "rgba(10,18,30,0.26)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }, { repeat: [2, 2], srgb: true });

  const bumpMap = makeCanvasTexture("steel_bump_shared", 512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#888888";
    ctx.fillRect(0, 0, w, h);
    const cw = w / 4, rh = h / 8;
    ctx.strokeStyle = "#222222";
    ctx.lineWidth = 3;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 4; c++) {
        ctx.strokeRect(c * cw + 1, r * rh + 1, cw - 2, rh - 2);
        ctx.fillStyle = "#e0e0e0";
        for (const [rx, ry] of [[8, 8], [cw - 8, 8], [8, rh - 8], [cw - 8, rh - 8]]) {
          ctx.beginPath();
          ctx.arc(c * cw + rx, r * rh + ry, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }, { repeat: [2, 2], srgb: false });

  return { map, bumpMap };
}

export function getFlightDeckTexture() {
  return makeCanvasTexture("flight_deck_map", 512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(0, 0, w, h);
    // Subtle asphalt/non-skid speckle
    for (let i = 0; i < 1600; i++) {
      const x = (i * 97) % w, y = (i * 193) % h;
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.08)";
      ctx.fillRect(x, y, 2, 2);
    }
    // Runway centerline dashes
    ctx.fillStyle = "#f8fafc";
    for (let y = 24; y < h; y += 54) ctx.fillRect(w * 0.5 - 5, y, 10, 30);
    // Side hazard stripes
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(28, 0, 12, h);
    ctx.fillRect(w - 40, 0, 12, h);
    // Arresting wires
    ctx.fillStyle = "#94a3b8";
    for (const wy of [120, 148, 176]) ctx.fillRect(48, wy, w - 96, 4);
    // Landing "H" pad circle
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.78, 52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#fde047";
    ctx.font = "900 58px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("88", w * 0.5, h * 0.24);
  }, { repeat: [1, 1], srgb: true });
}

export function getSailCrestTexture(archetype = "pirate_adventure", primary = "#ef4444", accent = "#fbbf24") {
  const key = `sail_${archetype}_${primary}_${accent}`;
  return makeCanvasTexture(key, 512, 512, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#fffbeb");
    grad.addColorStop(1, "#fde68a");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Cloth stitching bands
    ctx.strokeStyle = "rgba(120, 53, 15, 0.2)";
    ctx.lineWidth = 3;
    for (let y = 64; y < h; y += 64) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    // Colored top/bottom trim stripes
    ctx.fillStyle = primary;
    ctx.fillRect(0, 0, w, 40);
    ctx.fillRect(0, h - 40, w, 40);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 40, w, 12);
    ctx.fillRect(0, h - 52, w, 12);

    // Bold Center Emblem
    ctx.save();
    ctx.translate(w / 2, h / 2);
    if (archetype === "pirate_adventure") {
      // Stylized Sun Compass Crest
      ctx.fillStyle = primary;
      ctx.beginPath(); ctx.arc(0, 0, 108, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#1e1b4b"; ctx.lineWidth = 10; ctx.stroke();
      ctx.fillStyle = accent;
      for (let i = 0; i < 8; i++) {
        ctx.save(); ctx.rotate((i * Math.PI) / 4);
        ctx.beginPath(); ctx.moveTo(-18, -82); ctx.lineTo(0, -148); ctx.lineTo(18, -82); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = "#fff7ed";
      ctx.beginPath(); ctx.arc(0, 0, 58, 0, Math.PI * 2); ctx.fill();
      // Anchor silhouette inside
      ctx.strokeStyle = primary; ctx.lineWidth = 14;
      ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(0, 34); ctx.moveTo(-26, -12); ctx.lineTo(26, -12); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 14, 28, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    } else if (archetype === "party_turbo") {
      // Rainbow 5-Point Star Crest
      ctx.fillStyle = "#2563eb";
      ctx.beginPath(); ctx.arc(0, 0, 124, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#fde047"; ctx.lineWidth = 12; ctx.stroke();
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 102 : 44;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#1e1b4b"; ctx.lineWidth = 8; ctx.stroke();
    } else {
      // Shinobi Lightning Crest
      ctx.fillStyle = "#0f172a";
      ctx.beginPath(); ctx.arc(0, 0, 120, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#22d3ee"; ctx.lineWidth = 10; ctx.stroke();
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.moveTo(15, -92); ctx.lineTo(-48, 8); ctx.lineTo(2, 8); ctx.lineTo(-22, 92); ctx.lineTo(52, -12); ctx.lineTo(2, -12);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }, { repeat: [1, 1], srgb: true });
}

export function getMysteryBoxTexture() {
  return makeCanvasTexture("mystery_box_q", 256, 256, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#fef08a");
    grad.addColorStop(0.5, "#f59e0b");
    grad.addColorStop(1, "#d97706");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Beveled metallic border & corner bolts
    ctx.strokeStyle = "#78350f";
    ctx.lineWidth = 18;
    ctx.strokeRect(9, 9, w - 18, h - 18);
    ctx.strokeStyle = "#fef9c3";
    ctx.lineWidth = 6;
    ctx.strokeRect(22, 22, w - 44, h - 44);
    ctx.fillStyle = "#451a03";
    for (const [bx, by] of [[34, 34], [w - 34, 34], [34, h - 34], [w - 34, h - 34]]) {
      ctx.beginPath(); ctx.arc(bx, by, 8, 0, Math.PI * 2); ctx.fill();
    }

    // Bold Embossed "?" Glyph
    ctx.font = "900 162px 'Segoe UI', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#451a03";
    ctx.fillText("?", w * 0.5 + 6, h * 0.54 + 6);
    ctx.fillStyle = "#ffffff";
    ctx.fillText("?", w * 0.5, h * 0.54);
    ctx.strokeStyle = "#78350f";
    ctx.lineWidth = 5;
    ctx.strokeText("?", w * 0.5, h * 0.54);
  }, { repeat: [1, 1], srgb: true });
}

export function getIslandCliffTexture() {
  return makeCanvasTexture("island_cliff_map", 256, 256, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#15803d");
    grad.addColorStop(0.45, "#22c55e");
    grad.addColorStop(0.62, "#64748b");
    grad.addColorStop(0.88, "#475569");
    grad.addColorStop(1, "#fcd34d");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      const x = (i * 71) % w, y = (i * 131) % h;
      ctx.fillStyle = y < h * 0.55 ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.14)";
      ctx.fillRect(x, y, 10, 4);
    }
  }, { repeat: [2, 1], srgb: true });
}

export function getBridgeWindowTexture() {
  return makeCanvasTexture("bridge_windows", 256, 128, (ctx, w, h) => {
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, w, h);
    for (let x = 16; x < w - 16; x += 36) {
      const grad = ctx.createLinearGradient(x, 22, x, h - 22);
      grad.addColorStop(0, "#38bdf8");
      grad.addColorStop(0.5, "#0284c7");
      grad.addColorStop(1, "#0ea5e9");
      ctx.fillStyle = grad;
      ctx.fillRect(x, 24, 24, h - 48);
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.fillRect(x + 3, 28, 7, 16);
    }
  }, { repeat: [1, 1], srgb: true });
}

export function getKrakenSkinTexture() {
  return makeCanvasTexture("kraken_skin", 256, 256, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#581c87");
    grad.addColorStop(0.5, "#7e22ce");
    grad.addColorStop(1, "#3b0764");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    // Bioluminescent spots
    for (let i = 0; i < 48; i++) {
      const x = (i * 53) % w, y = (i * 97) % h;
      const r = 4 + (i % 7);
      ctx.fillStyle = i % 3 === 0 ? "rgba(244,114,182,0.45)" : "rgba(56,189,248,0.32)";
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
  }, { repeat: [2, 2], srgb: true });
}

export function getDragonScaleTexture() {
  return makeCanvasTexture("dragon_scale", 256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#0369a1";
    ctx.fillRect(0, 0, w, h);
    const step = 32;
    for (let row = 0; row < h / step + 1; row++) {
      for (let col = 0; col < w / step + 1; col++) {
        const cx = col * step + (row % 2 ? step * 0.5 : 0);
        const cy = row * step;
        const g = ctx.createRadialGradient(cx, cy - 6, 2, cx, cy, step * 0.7);
        g.addColorStop(0, "#38bdf8");
        g.addColorStop(0.6, "#0284c7");
        g.addColorStop(1, "#082f49");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, step * 0.58, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(186,230,253,0.35)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
  }, { repeat: [3, 2], srgb: true });
}
