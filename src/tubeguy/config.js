// Default theme + dimensions for TubeGuy. All values overridable via initTubeGuy options.

export const defaultConfig = {
  // canvas + layout
  width: 320,
  height: 560,
  baseX: 0.5,        // anchor x as fraction of canvas width
  baseY: 0.94,       // anchor y as fraction of canvas height (bottom of blower top)

  // body chain
  segmentCount: 10,
  segmentRadius: 26, // tube radius
  segmentSpacing: 38, // distance between segment centers
  headRadius: 38,
  blowerWidth: 96,
  blowerHeight: 52,

  // arms
  armSegmentCount: 4,
  armSegmentRadius: 14,
  armSegmentSpacing: 22,

  // physics tuning. Gravity is off; constraints hold the chain in upright
  // equilibrium, wind/lift just nudges it around.
  liftPerSegment: 0.0006,    // tiny upward bias so it "wants to be tall"
  swayAmplitude: 0.0022,     // horizontal sway force amplitude
  swayFrequencyHz: 0.55,
  damping: 0.07,             // air resistance (per body)
  constraintStiffness: 0.55,
  constraintDamping: 0.18,

  // slap
  slapRadius: 70,            // px — how close mouse must be to push a segment
  slapDirectionForce: 0.012, // multiplied by mouse speed
  slapRadialForce: 0.0009,   // gentle continuous radial push when cursor is near

  // colors (yellow reference)
  bodyColorTop: "#ffd944",
  bodyColorBottom: "#f5b400",
  bodyHighlight: "#fff7c2",
  bodyShadow: "#c98a00",
  hairColor: "#e02020",
  hairHighlight: "#ff5555",
  armTrimColor: "#e02020",
  faceWhite: "#ffffff",
  faceMouth: "#c8324a",
  facePupil: "#1a1a1a",
  blowerColor: "#181818",
  blowerHighlight: "#3a3a3a",
  shadowColor: "rgba(0,0,0,0.22)",

  // pixel-style rendering (off by default — defaults preserve the smooth look).
  // pixelScale=N renders to an offscreen canvas at 1/N resolution, then
  // nearest-neighbor upscales it onto the visible canvas. 1 = smooth, 4 = N64.
  // shadeBands=N replaces smooth body/arm gradients with N flat color steps
  // (cel/toon shading). 0 or 1 = smooth, 4 = chunky faceted look.
  // crispFace draws eyes/mouth at full visible-canvas resolution instead of
  // through the pixelation pass — keeps the face readable in N64 mode. No
  // visual effect when pixelScale=1.
  pixelScale: 1,
  shadeBands: 0,
  crispFace: true,
};
