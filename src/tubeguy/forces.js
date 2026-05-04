// Per-tick forces: idle wind/sway and the mouse "slap" interaction.
// Gravity is disabled at the engine level; constraints keep the chain in a straight
// equilibrium, and these forces perturb it.

export function createMouseTracker(canvas) {
  const state = {
    x: -9999,
    y: -9999,
    vx: 0,
    vy: 0,
    isInside: false,
    _lastX: -9999,
    _lastY: -9999,
    _lastTime: 0,
  };

  const onMove = (event) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    state.x = (event.clientX - rect.left) * scaleX;
    state.y = (event.clientY - rect.top) * scaleY;
    state.isInside = true;
  };
  const onLeave = () => {
    state.isInside = false;
  };

  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerleave", onLeave);

  function tick() {
    const now = performance.now();
    const dt = Math.max(1, now - state._lastTime);
    state.vx = ((state.x - state._lastX) / dt) * 16;
    state.vy = ((state.y - state._lastY) / dt) * 16;
    state._lastX = state.x;
    state._lastY = state.y;
    state._lastTime = now;

    // velocity decay so the slap doesn't keep applying after the cursor stops
    state.vx *= 0.6;
    state.vy *= 0.6;
  }

  function destroy() {
    canvas.removeEventListener("pointermove", onMove);
    canvas.removeEventListener("pointerleave", onLeave);
  }

  return { state, tick, destroy };
}

export function applyForces({ guy, config, mouse, time }) {
  applyWindToChain(guy.segments, config, time, 0);
  applyWindToBody(guy.head, config, time, guy.segments.length, 1.4);

  applyArmWind(guy.leftArm, config, time);
  applyArmWind(guy.rightArm, config, time);
  applyHairWind(guy.hair, config, time);

  if (mouse.state.isInside) {
    applySlapToBodies(guy.segments, mouse, config);
    applySlapToBody(guy.head, mouse, config);
    applySlapToBodies(guy.leftArm.bodies, mouse, config);
    applySlapToBodies(guy.rightArm.bodies, mouse, config);
    applySlapToBodies(guy.hair.bodies, mouse, config, 0.5);
  }
}

function applyWindToChain(segments, config, time, indexOffset) {
  for (let i = 0; i < segments.length; i += 1) {
    applyWindToBody(segments[i], config, time, i + indexOffset, 1);
  }
}

function applyWindToBody(body, config, time, phaseIndex, scale) {
  const Matter = window.Matter;
  const { Body } = Matter;

  const omega = config.swayFrequencyHz * Math.PI * 2;
  const sway =
    Math.sin(time * omega + phaseIndex * 0.5) * config.swayAmplitude * scale;
  // Small upward "puff" so the upper body rides high when undisturbed.
  const lift = -config.liftPerSegment * scale * (1 + phaseIndex * 0.04);

  Body.applyForce(body, body.position, {
    x: sway * body.mass,
    y: lift * body.mass,
  });
}

function applyArmWind(arm, config, time) {
  const Matter = window.Matter;
  const { Body } = Matter;
  const omega = config.swayFrequencyHz * Math.PI * 2 * 1.8;

  // Outward force keeps the arm extended; vertical wave makes it flap.
  // No baseline lift — arms should hang/extend, not rise into the head.
  for (let i = 0; i < arm.bodies.length; i += 1) {
    const b = arm.bodies[i];
    const wave = Math.sin(time * omega + i * 0.7 + arm.direction * 1.7);
    const reach = (i + 1) / arm.bodies.length;
    const fx = arm.direction * config.swayAmplitude * 2.2 * reach * b.mass;
    const fy = wave * config.swayAmplitude * 1.8 * reach * b.mass;
    Body.applyForce(b, b.position, { x: fx, y: fy });
  }
}

function applyHairWind(hair, config, time) {
  const Matter = window.Matter;
  const { Body } = Matter;
  for (let i = 0; i < hair.bodies.length; i += 1) {
    const b = hair.bodies[i];
    const wave = Math.sin(time * 5 + i * 0.9);
    Body.applyForce(b, b.position, {
      x: wave * config.swayAmplitude * 0.6 * b.mass,
      y: -config.liftPerSegment * 1.4 * b.mass,
    });
  }
}

function applySlapToBodies(bodies, mouse, config, scale = 1) {
  for (const b of bodies) applySlapToBody(b, mouse, config, scale);
}

function applySlapToBody(body, mouse, config, scale = 1) {
  const Matter = window.Matter;
  const { Body } = Matter;

  const dx = body.position.x - mouse.state.x;
  const dy = body.position.y - mouse.state.y;
  const dist = Math.hypot(dx, dy);
  if (dist > config.slapRadius) return;

  const closeness = 1 - dist / config.slapRadius;
  const fxDir = mouse.state.vx * config.slapDirectionForce * closeness * scale * body.mass;
  const fyDir = mouse.state.vy * config.slapDirectionForce * closeness * scale * body.mass;

  const norm = dist > 0.01 ? 1 / dist : 0;
  const fxRad = dx * norm * config.slapRadialForce * closeness * scale * body.mass;
  const fyRad = dy * norm * config.slapRadialForce * closeness * scale * body.mass;

  Body.applyForce(body, body.position, {
    x: fxDir + fxRad,
    y: fyDir + fyRad,
  });
}
