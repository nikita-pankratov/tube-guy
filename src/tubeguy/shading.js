// Gradient helpers with optional cel/toon "banding". When bands < 2 the
// helpers behave exactly like ctx.createLinearGradient/createRadialGradient
// with the given color stops; when bands >= 2 each stop transition becomes a
// hard step, producing N64-era faceted vertex-shading instead of smooth fills.

export function linearGradient(ctx, x0, y0, x1, y1, stops, bands) {
  const grad = ctx.createLinearGradient(x0, y0, x1, y1);
  applyStops(grad, stops, bands);
  return grad;
}

export function radialGradient(ctx, x0, y0, r0, x1, y1, r1, stops, bands) {
  const grad = ctx.createRadialGradient(x0, y0, r0, x1, y1, r1);
  applyStops(grad, stops, bands);
  return grad;
}

function applyStops(grad, stops, bands) {
  if (!bands || bands < 2) {
    for (const [t, c] of stops) grad.addColorStop(t, c);
    return;
  }
  // Sample the smooth gradient at each band's midpoint, then emit a flat-color
  // pair of stops bracketing that band. The tiny epsilon on the upper stop is
  // what produces the hard step instead of a soft transition.
  const epsilon = 0.0001;
  for (let i = 0; i < bands; i += 1) {
    const t0 = i / bands;
    const t1 = (i + 1) / bands;
    const color = sampleStops(stops, (t0 + t1) / 2);
    grad.addColorStop(t0, color);
    grad.addColorStop(Math.min(1, t1) - epsilon, color);
  }
}

function sampleStops(stops, t) {
  if (t <= stops[0][0]) return stops[0][1];
  if (t >= stops[stops.length - 1][0]) return stops[stops.length - 1][1];
  for (let i = 0; i < stops.length - 1; i += 1) {
    const [t0, c0] = stops[i];
    const [t1, c1] = stops[i + 1];
    if (t >= t0 && t <= t1) {
      const u = t1 === t0 ? 0 : (t - t0) / (t1 - t0);
      return mixColor(c0, c1, u);
    }
  }
  return stops[stops.length - 1][1];
}

function mixColor(a, b, t) {
  const ca = parseColor(a);
  const cb = parseColor(b);
  const r = Math.round(ca[0] + (cb[0] - ca[0]) * t);
  const g = Math.round(ca[1] + (cb[1] - ca[1]) * t);
  const bl = Math.round(ca[2] + (cb[2] - ca[2]) * t);
  const al = ca[3] + (cb[3] - ca[3]) * t;
  if (al >= 1) {
    return `#${[r, g, bl].map((n) => clampByte(n).toString(16).padStart(2, "0")).join("")}`;
  }
  return `rgba(${clampByte(r)},${clampByte(g)},${clampByte(bl)},${clamp01(al).toFixed(3)})`;
}

// Returns [r, g, b, a] with r/g/b in 0..255 and a in 0..1. Accepts #rgb, #rrggbb,
// rgb(...), rgba(...). Anything else falls back to opaque black so a typo can't
// crash a render frame.
function parseColor(str) {
  if (typeof str !== "string") return [0, 0, 0, 1];
  const s = str.trim();
  if (s.startsWith("#")) {
    const hex = s.slice(1);
    if (hex.length === 3) {
      return [
        parseInt(hex[0] + hex[0], 16),
        parseInt(hex[1] + hex[1], 16),
        parseInt(hex[2] + hex[2], 16),
        1,
      ];
    }
    if (hex.length === 6) {
      return [
        parseInt(hex.slice(0, 2), 16),
        parseInt(hex.slice(2, 4), 16),
        parseInt(hex.slice(4, 6), 16),
        1,
      ];
    }
  }
  const m = s.match(/^rgba?\(([^)]+)\)$/i);
  if (m) {
    const parts = m[1].split(",").map((p) => Number(p.trim()));
    return [parts[0] || 0, parts[1] || 0, parts[2] || 0, parts.length > 3 ? parts[3] : 1];
  }
  return [0, 0, 0, 1];
}

function clampByte(n) {
  return Math.max(0, Math.min(255, n | 0));
}

function clamp01(n) {
  return Math.max(0, Math.min(1, n));
}
