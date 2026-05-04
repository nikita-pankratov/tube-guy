// Public API. Wires physics + forces + renderer into a single rAF loop bound to a canvas.
// Usage: TubeGuy.init({ canvas: document.getElementById("tubeguy-canvas") });

import { defaultConfig } from "./config.js";
import { buildTubeGuy } from "./physics.js";
import { applyForces, createMouseTracker } from "./forces.js";
import {
  clear,
  drawArms,
  drawBlower,
  drawBody,
  drawFace,
  drawHair,
  drawShadow,
} from "./renderer.js";

export function init(options = {}) {
  const Matter = window.Matter;
  if (!Matter) {
    throw new Error(
      "TubeGuy: Matter.js not found on window. Add <script src=\"https://cdn.jsdelivr.net/npm/matter-js@0.19.0/build/matter.min.js\"></script> before this script.",
    );
  }

  const canvas = resolveCanvas(options.canvas);
  const config = { ...defaultConfig, ...options };

  // Resolve canvas dimensions (allow CSS sizing while keeping internal resolution crisp)
  applyCanvasSize(canvas, config);

  const engine = Matter.Engine.create();
  engine.gravity.x = 0;
  engine.gravity.y = 0;
  engine.gravity.scale = 0;

  const guy = buildTubeGuy(engine.world, config);
  const mouse = createMouseTracker(canvas);
  const ctx = canvas.getContext("2d");

  let running = true;
  let lastTime = performance.now();
  let elapsed = 0;

  const tick = (now) => {
    if (!running) return;
    const dt = Math.min(33, now - lastTime);
    lastTime = now;
    elapsed += dt / 1000;

    mouse.tick();
    applyForces({ guy, config, mouse, time: elapsed });
    Matter.Engine.update(engine, dt);

    // Z order: ground shadow at the back, then anything that should peek out
    // from BEHIND the body (arms, hair), then the body itself, then the blower
    // on top of the body's lower portion, then the face on top of the head.
    clear(ctx, config);
    drawShadow(ctx, guy, config);
    drawArms(ctx, guy, config);
    drawHair(ctx, guy, config);
    drawBody(ctx, guy, config);
    drawBlower(ctx, guy, config);
    drawFace(ctx, guy, config);

    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  return {
    canvas,
    config,
    destroy() {
      running = false;
      mouse.destroy();
      Matter.World.clear(engine.world, false);
      Matter.Engine.clear(engine);
    },
  };
}

function resolveCanvas(target) {
  // Accept: HTMLCanvasElement, container HTMLElement (we'll inject a canvas),
  // CSS selector string, or fall back to #tubeguy-canvas.
  let el = target;
  if (typeof target === "string") {
    el = document.querySelector(target);
    if (!el) throw new Error(`TubeGuy: selector "${target}" did not match any element.`);
  } else if (!target) {
    el = document.getElementById("tubeguy-canvas");
    if (!el) {
      throw new Error(
        "TubeGuy: no target provided. Pass options.canvas (element or selector) or add <div id=\"tubeguy-canvas\">.",
      );
    }
  }
  if (el instanceof HTMLCanvasElement) return el;
  if (el instanceof HTMLElement) {
    // Container mode: inject a canvas. Reuse one if a previous init left it behind.
    const existing = el.querySelector("canvas[data-tubeguy]");
    if (existing) return existing;
    const canvas = document.createElement("canvas");
    canvas.dataset.tubeguy = "true";
    el.appendChild(canvas);
    return canvas;
  }
  throw new Error("TubeGuy: target is not an HTMLElement or canvas selector.");
}

function applyCanvasSize(canvas, config) {
  // Set internal pixel resolution to config dimensions. CSS display size is
  // left entirely to the host page (or the canvas's intrinsic size if no CSS).
  if (canvas.width !== config.width) canvas.width = config.width;
  if (canvas.height !== config.height) canvas.height = config.height;
}
