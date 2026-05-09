// Custom canvas renderer. Reads physics body positions and draws a smooth tube
// (variable-radius bezier through the chain), plus head, face, arms, hair, blower.

import { linearGradient, radialGradient } from "./shading.js";

export function clear(ctx, config) {
  ctx.clearRect(0, 0, config.width, config.height);
}

export function drawShadow(ctx, guy, config) {
  const { x, y } = guy.anchor;
  const w = config.blowerWidth + 30;
  const h = 22;
  // Shadow stays smooth even in N64 mode — banding the floor blob looks like a
  // glitch, not a stylization.
  const grad = radialGradient(
    ctx,
    x, y + 24, 4,
    x, y + 24, w / 2,
    [
      [0, config.shadowColor],
      [1, "rgba(0,0,0,0)"],
    ],
    0,
  );
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(x, y + 30, w / 2, h / 2, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawBlower(ctx, guy, config) {
  const { x, y } = guy.anchor;
  const w = config.blowerWidth;
  const h = config.blowerHeight;
  const top = y + 4;
  const r = 8;

  ctx.save();
  ctx.fillStyle = config.blowerColor;
  roundRect(ctx, x - w / 2, top, w, h, r);
  ctx.fill();

  const grad = linearGradient(
    ctx,
    0, top, 0, top + h,
    [
      [0, "rgba(255,255,255,0.18)"],
      [0.5, "rgba(255,255,255,0)"],
    ],
    config.shadeBands,
  );
  ctx.fillStyle = grad;
  roundRect(ctx, x - w / 2, top, w, h, r);
  ctx.fill();

  // Grill outline
  ctx.strokeStyle = config.blowerHighlight;
  ctx.lineWidth = 2;
  roundRect(ctx, x - w / 2 + 10, top + 10, w - 20, h - 20, 6);
  ctx.stroke();

  // Feet
  ctx.fillStyle = config.blowerColor;
  roundRect(ctx, x - w / 2 + 4, top + h - 2, 14, 10, 3);
  ctx.fill();
  roundRect(ctx, x + w / 2 - 18, top + h - 2, 14, 10, 3);
  ctx.fill();
  ctx.restore();
}

export function drawBody(ctx, guy, config) {
  const center = buildCenterline(guy, config);
  const top = center[center.length - 1];

  ctx.save();

  traceTubePath(ctx, center);
  const grad = linearGradient(
    ctx,
    0, top.y - top.r, 0, center[0].y,
    [
      [0, config.bodyColorTop],
      [0.55, config.bodyColorTop],
      [1, config.bodyColorBottom],
    ],
    config.shadeBands,
  );
  ctx.fillStyle = grad;
  ctx.fill();

  // Highlight stripe (narrower tube offset to one side of the centerline)
  const highlightCenter = center.map((p) => ({ ...p, r: p.r * 0.35 }));
  drawTubeShape(ctx, offsetTube(highlightCenter, center, 0.55), config.bodyHighlight, 0.55);

  // Shadow stripe on the opposite side
  const shadowCenter = center.map((p) => ({ ...p, r: p.r * 0.45 }));
  drawTubeShape(ctx, offsetTube(shadowCenter, center, -0.55), config.bodyShadow, 0.18);

  ctx.restore();
}

function offsetTube(target, reference, offsetFactor) {
  // Shifts each point in `target` perpendicular to the chain direction at the
  // matching index in `reference`. Used for highlight/shadow stripes.
  return target.map((p, i) => {
    const next = reference[Math.min(reference.length - 1, i + 1)];
    const prev = reference[Math.max(0, i - 1)];
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const len = Math.hypot(tx, ty) || 1;
    const px = -ty / len;
    const py = tx / len;
    return {
      ...p,
      x: p.x + px * p.r * offsetFactor,
      y: p.y + py * p.r * offsetFactor,
    };
  });
}

export function drawFace(ctx, guy, config) {
  const head = guy.head.position;

  ctx.save();
  ctx.translate(head.x, head.y);
  ctx.rotate(guy.head.angle);

  // Eyes
  const eyeY = -2;
  const eyeOffset = config.headRadius * 0.42;
  const eyeR = config.headRadius * 0.22;
  drawEye(ctx, -eyeOffset, eyeY, eyeR, config);
  drawEye(ctx, eyeOffset, eyeY, eyeR, config);

  // Mouth: wide open smile
  const mouthY = config.headRadius * 0.32;
  const mouthW = config.headRadius * 0.78;
  const mouthH = config.headRadius * 0.48;
  ctx.beginPath();
  ctx.moveTo(-mouthW / 2, mouthY);
  ctx.quadraticCurveTo(0, mouthY + mouthH * 1.3, mouthW / 2, mouthY);
  ctx.lineTo(mouthW / 2, mouthY);
  ctx.closePath();
  ctx.fillStyle = config.faceWhite;
  ctx.fill();

  // Tongue
  ctx.beginPath();
  ctx.moveTo(-mouthW * 0.32, mouthY + mouthH * 0.4);
  ctx.quadraticCurveTo(0, mouthY + mouthH * 1.15, mouthW * 0.32, mouthY + mouthH * 0.4);
  ctx.closePath();
  ctx.fillStyle = config.faceMouth;
  ctx.fill();

  ctx.restore();
}

function drawEye(ctx, x, y, r, config) {
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.78, r, 0, 0, Math.PI * 2);
  ctx.fillStyle = config.faceWhite;
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.15, r * 0.42, r * 0.55, 0, 0, Math.PI * 2);
  ctx.fillStyle = config.facePupil;
  ctx.fill();
}

export function drawArms(ctx, guy, config) {
  drawArm(ctx, guy, guy.leftArm, config);
  drawArm(ctx, guy, guy.rightArm, config);
}

function drawArm(ctx, guy, arm, config) {
  const root = guy.segments[guy.segments.length - 1];
  const center = [
    {
      x: root.position.x + arm.direction * config.segmentRadius,
      y: root.position.y,
      r: config.armSegmentRadius * 1.05,
    },
    ...arm.bodies.map((b) => ({
      x: b.position.x,
      y: b.position.y,
      r: config.armSegmentRadius,
    })),
  ];
  // Slight taper toward the hand
  for (let i = 1; i < center.length; i += 1) {
    center[i].r = config.armSegmentRadius * (1 - i / (center.length * 1.4));
  }

  const top = center[center.length - 1];

  ctx.save();

  traceTubePath(ctx, center);
  const grad = linearGradient(
    ctx,
    center[0].x, center[0].y, top.x, top.y,
    [
      [0, config.bodyColorBottom],
      [0.5, config.bodyColorTop],
      [1, config.bodyColorTop],
    ],
    config.shadeBands,
  );
  ctx.fillStyle = grad;
  ctx.fill();

  // Red trim band near the hand
  const trimStart = Math.max(0, center.length - 2);
  const trimCenter = center.slice(trimStart).map((p) => ({ ...p, r: p.r * 1.02 }));
  traceTubePath(ctx, trimCenter);
  ctx.fillStyle = config.armTrimColor;
  ctx.fill();

  ctx.restore();
}

export function drawHair(ctx, guy, config) {
  const { tasselCount, tasselSegments, bodies } = guy.hair;
  const headPos = guy.head.position;
  const headAngle = guy.head.angle;
  const cosA = Math.cos(headAngle);
  const sinA = Math.sin(headAngle);

  for (let t = 0; t < tasselCount; t += 1) {
    const slice = bodies.slice(t * tasselSegments, (t + 1) * tasselSegments);
    if (slice.length === 0) continue;

    // Tassel anchors were stored in the head's LOCAL frame at construction (head.angle=0).
    // Recreate that local point and transform by current head.angle to get its world pos.
    const buildAngle = -Math.PI / 2 + (t - (tasselCount - 1) / 2) * 0.32;
    const lx = Math.cos(buildAngle) * config.headRadius;
    const ly = Math.sin(buildAngle) * config.headRadius;
    const rootX = headPos.x + lx * cosA - ly * sinA;
    const rootY = headPos.y + lx * sinA + ly * cosA;

    const center = [
      { x: rootX, y: rootY, r: 7 },
      ...slice.map((b, i) => ({
        x: b.position.x,
        y: b.position.y,
        r: Math.max(1, 6 - i * 1.5),
      })),
    ];

    ctx.save();
    traceTubePath(ctx, center);
    ctx.fillStyle = config.hairColor;
    ctx.fill();
    ctx.restore();
  }
}

// ----- Geometry helpers -----

function buildCenterline(guy, config) {
  return [
    { x: guy.anchor.x, y: guy.anchor.y, r: config.segmentRadius * 0.96 },
    ...guy.segments.map((s) => ({
      x: s.position.x,
      y: s.position.y,
      r: config.segmentRadius,
    })),
    {
      x: guy.head.position.x,
      y: guy.head.position.y,
      r: config.headRadius,
    },
  ];
}

function computeEdges(center) {
  const left = [];
  const right = [];
  for (let i = 0; i < center.length; i += 1) {
    const prev = center[Math.max(0, i - 1)];
    const next = center[Math.min(center.length - 1, i + 1)];
    let tx = next.x - prev.x;
    let ty = next.y - prev.y;
    const len = Math.hypot(tx, ty) || 1;
    tx /= len;
    ty /= len;
    const px = -ty;
    const py = tx;
    left.push({
      x: center[i].x + px * center[i].r,
      y: center[i].y + py * center[i].r,
    });
    right.push({
      x: center[i].x - px * center[i].r,
      y: center[i].y - py * center[i].r,
    });
  }
  return { left, right };
}

function smoothPolyline(ctx, points, opts = {}) {
  if (points.length === 0) return;
  if (!opts.continue) {
    ctx.moveTo(points[0].x, points[0].y);
  } else {
    ctx.lineTo(points[0].x, points[0].y);
  }
  for (let i = 0; i < points.length - 1; i += 1) {
    const mx = (points[i].x + points[i + 1].x) / 2;
    const my = (points[i].y + points[i + 1].y) / 2;
    if (i === 0 && !opts.continue) {
      ctx.lineTo(mx, my);
    } else {
      ctx.quadraticCurveTo(points[i].x, points[i].y, mx, my);
    }
  }
  ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y);
}

// Traces a closed tube outline through the given centerline with ROUNDED caps
// at both ends (the top cap arcs through the chain's tangent direction; the
// bottom cap arcs through the opposite direction). Calls beginPath() itself —
// caller fills/strokes after returning.
function traceTubePath(ctx, center) {
  const { left, right } = computeEdges(center);
  const last = center.length - 1;
  const top = center[last];
  const bottom = center[0];

  const topLeftAngle = Math.atan2(left[last].y - top.y, left[last].x - top.x);
  const topRightAngle = Math.atan2(right[last].y - top.y, right[last].x - top.x);
  const bottomLeftAngle = Math.atan2(left[0].y - bottom.y, left[0].x - bottom.x);
  const bottomRightAngle = Math.atan2(right[0].y - bottom.y, right[0].x - bottom.x);

  ctx.beginPath();
  smoothPolyline(ctx, left);
  ctx.arc(top.x, top.y, Math.max(top.r, 1), topLeftAngle, topRightAngle, true);
  smoothPolyline(ctx, [...right].reverse(), { continue: true });
  ctx.arc(bottom.x, bottom.y, Math.max(bottom.r, 1), bottomRightAngle, bottomLeftAngle, true);
  ctx.closePath();
}

function drawTubeShape(ctx, center, fillColor, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  traceTubePath(ctx, center);
  ctx.fillStyle = fillColor;
  ctx.fill();
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
