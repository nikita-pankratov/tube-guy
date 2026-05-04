// Local dev entry. Mounts a full-window TubeGuy and a demo controls panel.
// This file is NOT included in the shipped IIFE library — it lives outside
// src/tubeguy/ and is only loaded by index.html during dev/preview.

import { init } from "./tubeguy/index.js";
import { defaultConfig } from "./tubeguy/config.js";
import { mountControls } from "./dev/controls.js";

const canvasEl = document.getElementById("tubeguy-canvas");
const panelEl = document.getElementById("controls");

const userConfig = {};
let widget = startWidget();

const controls = mountControls({
  container: panelEl,
  config: widget.config,
  onChange(key, value, isStructural) {
    userConfig[key] = value;
    if (isStructural) {
      widget.destroy();
      widget = startWidget();
      controls.refresh(widget.config);
    } else {
      widget.config[key] = value;
    }
  },
  onPreset(presetConfig) {
    Object.assign(userConfig, presetConfig);
    Object.assign(widget.config, presetConfig);
    controls.refresh(widget.config);
  },
  onReset() {
    for (const key of Object.keys(userConfig)) delete userConfig[key];
    widget.destroy();
    widget = startWidget();
    controls.refresh(widget.config);
  },
});

window.addEventListener("resize", debounce(() => {
  widget.destroy();
  widget = startWidget();
  controls.refresh(widget.config);
}, 200));

function startWidget() {
  const dims = currentViewportDims();
  return init({
    canvas: canvasEl,
    width: dims.width,
    height: dims.height,
    baseX: devBaseX(dims.width),
    baseY: clampBaseYToHeight(dims.height),
    ...userConfig,
  });
}

function devBaseX(viewportWidth) {
  // Center the guy in the area NOT covered by the controls panel (right side).
  const panelSpace = 360;
  const usable = Math.max(200, viewportWidth - panelSpace);
  return Math.max(0.15, Math.min(0.5, usable / 2 / viewportWidth));
}

function currentViewportDims() {
  return {
    width: Math.max(320, window.innerWidth),
    height: Math.max(420, window.innerHeight),
  };
}

function clampBaseYToHeight(height) {
  // Anchor sits ~80px above the canvas bottom regardless of viewport size.
  const desiredFromBottom = 80;
  return Math.min(0.97, Math.max(0.7, 1 - desiredFromBottom / height));
}

function debounce(fn, ms) {
  let id = 0;
  return (...args) => {
    clearTimeout(id);
    id = window.setTimeout(() => fn(...args), ms);
  };
}
