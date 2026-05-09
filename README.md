# TubeGuy

An interactive wacky-waving-inflatable-arm-flailing-tube-guy. Move your cursor near him and he flexes away from your mouse — slap him fast and he'll really wobble.

- Vanilla JS, no framework. ~13kb minified, ~5kb gzipped.
- Matter.js loaded from CDN (not bundled).
- Drops into Webflow via three small snippets.

## Local dev (with demo controls)

```sh
bun install
bun run dev
```

Open the dev URL Vite prints. The page renders a full-window canvas with a floating controls panel — sliders for shape, color pickers, slap sensitivity, and preset themes. Use it to tune values for a client demo, then mirror the chosen values in the production `init()` call.

## Build

```sh
bun run build
```

Output: `dist/tubeguy.iife.js` — a single self-contained file exposing `window.TubeGuy.init(options)`.

## Webflow integration (three snippets)

### 1. Site-wide custom code (`Project Settings → Custom Code → Head Code`)

Loads Matter.js on every page.

```html
<script src="https://cdn.jsdelivr.net/npm/matter-js@0.19.0/build/matter.min.js"></script>
```

### 2. Page-level custom code (`Page Settings → Custom Code → Footer Code`)

Loads TubeGuy and initializes it. After you publish (see next section) replace `USER`, `REPO`, and `VERSION` with your GitHub coordinates and tag.

```html
<script src="https://cdn.jsdelivr.net/gh/USER/REPO@VERSION/dist/tubeguy.iife.js"></script>
<script>
  document.addEventListener("DOMContentLoaded", function () {
    window.TubeGuy.init({
      canvas: "#tubeguy-canvas",
      // any overrides go here — see Configuration below
      // bodyColorTop: "#ffd944",
      // hairColor: "#e02020",
    });
  });
</script>
```

### 3. Embed component (drop into your hero)

A `<div>` placeholder works (script injects a canvas inside it):

```html
<div id="tubeguy-canvas"></div>
```

When you give the lib a `<div>` and don't pass explicit `width`/`height` to `init()`, the injected canvas gets `width:100%; height:100%; display:block` and its internal resolution is matched to the parent's pixel size. Style the div however you want (e.g. `100vw × 100vh`, fixed `400 × 700`, absolutely positioned in a hero) and the tube guy renders centered inside it.

Or use a `<canvas>` directly:

```html
<canvas id="tubeguy-canvas" width="320" height="560"></canvas>
```

Direct `<canvas>` mode is opt-in: the lib uses your canvas as-is, no auto-fit. Style/size it yourself.

Either way, position it with normal Webflow layout (e.g. absolutely positioned in a hero section).

## Export & publish (GitHub → jsDelivr)

This is how the page-level `<script src="...">` URL becomes real.

1. **Build the artifact**

   ```sh
   bun run build
   ```

   This writes `dist/tubeguy.iife.js`. Commit it to the repo (it's intentionally checked in so jsDelivr can serve it).

2. **Push to a public GitHub repo**

   ```sh
   git add dist/tubeguy.iife.js
   git commit -m "build: tubeguy v0.1.0"
   git push origin main
   ```

3. **Tag a release**

   jsDelivr serves files from a specific tag, so version-pin to avoid surprise breakage in production.

   ```sh
   git tag v0.1.0
   git push origin v0.1.0
   ```

4. **Use the jsDelivr URL**

   ```
   https://cdn.jsdelivr.net/gh/USER/REPO@v0.1.0/dist/tubeguy.iife.js
   ```

   Replace `USER` and `REPO`. Paste this into the snippet from step 2 of the Webflow integration above.

5. **Iterating later** — bump `version` in `package.json`, rebuild, commit `dist/`, push, and tag a new version (`v0.1.1`, `v0.2.0`, etc.). Update the `@version` segment in the Webflow snippet to roll forward. jsDelivr aggressively caches by tag, so reuse a tag at your peril.

> **Tip:** jsDelivr also accepts `@latest` (e.g. `gh/USER/REPO@latest/...`) which always serves `main`. Don't use this in production — a bad commit will break the live site instantly.

## Configuration

Pass any of these to `init(options)`:

| Group | Option | Default | Notes |
|---|---|---|---|
| Layout | `canvas` | `"#tubeguy-canvas"` | Canvas, container div, or selector. |
| Layout | `width`, `height` | `320`, `560` | Internal canvas resolution (px). Ignored in container-div mode unless explicitly set — auto-fits to parent. |
| Layout | `baseX`, `baseY` | `0.5`, `0.94` | Anchor position as fraction of canvas. |
| Shape | `segmentCount` | `10` | Body segments. More = floppier. |
| Shape | `segmentRadius` | `26` | Tube thickness. |
| Shape | `headRadius` | `38` | Head size. |
| Shape | `armSegmentCount` | `4` | Segments per arm. |
| Colors | `bodyColorTop`, `bodyColorBottom` | yellow gradient | Body fill. |
| Colors | `bodyHighlight`, `bodyShadow` | tinted lights | Side stripes. |
| Colors | `hairColor` | `#e02020` | Hair tassels. |
| Colors | `armTrimColor` | `#e02020` | Cuffs near each hand. |
| Colors | `blowerColor` | `#181818` | Blower box. |
| Behavior | `slapRadius` | `70` | How close the cursor must be (px). |
| Behavior | `slapDirectionForce` | `0.012` | How hard a moving cursor slaps. |
| Behavior | `slapRadialForce` | `0.0009` | Hover-only push (cursor-near nudge). |
| Behavior | `swayAmplitude` | `0.0022` | Idle wobble strength. |
| Behavior | `swayFrequencyHz` | `0.55` | Idle wobble speed. |
| Pixel style | `pixelScale` | `1` | `1` = smooth (default). `>1` renders to a 1/N offscreen and nearest-neighbor upscales — `4` gives a chunky N64 look. |
| Pixel style | `shadeBands` | `0` | `0` = smooth gradients (default). `>=2` replaces body/arm gradients with hard color steps (cel/toon facets). `4` pairs well with `pixelScale: 4`. |
| Pixel style | `crispFace` | `true` | When `pixelScale > 1`, draw eyes/mouth at full visible-canvas resolution so the face stays readable. Set `false` to pixelate the face along with the body. No effect when `pixelScale = 1`. |

Full list with comments lives in `src/tubeguy/config.js`.

## File map

```
src/tubeguy/      — shipped library (bundled into dist/tubeguy.iife.js)
  config.js       — defaults (theme + tuning)
  physics.js      — Matter.js bodies + constraints (chain, head, arms, hair, floor)
  forces.js       — per-tick wind/sway + mouse-slap forces
  renderer.js     — 2D canvas drawing (smooth tube via beziers, face, etc.)
  shading.js      — gradient helpers with optional cel/toon banding
  render-target.js — visible-canvas vs offscreen-low-res buffer (pixelScale)
  index.js        — public init() — wires it all into a rAF loop

src/dev/          — local-preview-only (NOT shipped)
  controls.js     — demo controls panel (sliders, color pickers, presets)

src/main.js       — local dev entry (full-window canvas + controls)
index.html        — local dev preview page
dist/             — built IIFE artifact (commit this for jsDelivr)
```
