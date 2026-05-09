// Render target. When pixelScale === 1 the renderer draws directly onto the
// visible canvas. When pixelScale > 1 it draws into an offscreen canvas at
// 1/N resolution and we nearest-neighbor blit onto the visible canvas, giving
// chunky N64-era pixelation while keeping draw code in logical coords.

export function createRenderTarget(canvas) {
  const visibleCtx = canvas.getContext("2d");
  let offscreen = null;
  let offscreenCtx = null;
  let lastPixelScale = 1;
  let lastWidth = 0;
  let lastHeight = 0;

  function ensure(config) {
    const ps = Math.max(1, Math.floor(config.pixelScale || 1));
    const w = config.width;
    const h = config.height;

    if (ps !== lastPixelScale || w !== lastWidth || h !== lastHeight) {
      if (ps > 1) {
        const ow = Math.max(1, Math.floor(w / ps));
        const oh = Math.max(1, Math.floor(h / ps));
        offscreen = document.createElement("canvas");
        offscreen.width = ow;
        offscreen.height = oh;
        offscreenCtx = offscreen.getContext("2d");
        offscreenCtx.scale(ow / w, oh / h);
      } else {
        offscreen = null;
        offscreenCtx = null;
      }
      canvas.style.imageRendering = ps > 1 ? "pixelated" : "";
      visibleCtx.imageSmoothingEnabled = ps === 1;
      lastPixelScale = ps;
      lastWidth = w;
      lastHeight = h;
    }
  }

  return {
    drawCtx(config) {
      ensure(config);
      return offscreenCtx || visibleCtx;
    },
    visibleCtx() {
      return visibleCtx;
    },
    commit(config) {
      if (!offscreen) return;
      visibleCtx.imageSmoothingEnabled = false;
      visibleCtx.clearRect(0, 0, config.width, config.height);
      visibleCtx.drawImage(offscreen, 0, 0, config.width, config.height);
    },
  };
}
