// Builds the Matter.js bodies + constraints that make up a tube guy.
// Returns references to every body so the renderer/forces modules can read positions
// and apply forces. Has no side effects beyond adding to the world.

export function buildTubeGuy(world, config) {
  const Matter = window.Matter;
  const { Bodies, Constraint, Composite } = Matter;

  const cw = config.width;
  const ch = config.height;
  const baseX = cw * config.baseX;
  const groundY = ch * config.baseY;

  const noCollide = { group: -1 };

  // Blower base (static, drawn but not moved)
  const blowerY = groundY + config.blowerHeight / 2;
  const blower = Bodies.rectangle(
    baseX,
    blowerY,
    config.blowerWidth,
    config.blowerHeight,
    {
      isStatic: true,
      collisionFilter: noCollide,
      label: "blower",
    },
  );

  // Anchor point — sits INSIDE the blower box. The renderer draws the body
  // first and the blower on top, so the tube's bottom appears tucked into the
  // blower instead of floating above it.
  const anchorY = groundY + Math.round(config.blowerHeight * 0.4);
  const anchor = Bodies.circle(baseX, anchorY, 1, {
    isStatic: true,
    collisionFilter: noCollide,
    label: "anchor",
  });

  // Floor — a wide static slab just below the anchor. Keeps slapped chain
  // segments and arms from dipping below the blower-top line. Uses default
  // collision filter (no group) so it interacts with all chain bodies even
  // though they share group:-1 amongst themselves.
  const floorY = anchorY + Math.max(8, config.segmentRadius * 0.5);
  const floor = Bodies.rectangle(cw / 2, floorY, cw * 4, 20, {
    isStatic: true,
    label: "floor",
  });

  // Body chain (segments going up from the anchor).
  // Lock segment rotation (inertia=Infinity) so the chain doesn't twist; segments
  // are circles so visual rotation is irrelevant, and locking it prevents arm
  // attachment points from spinning around weirdly.
  const segments = [];
  for (let i = 0; i < config.segmentCount; i += 1) {
    const y = anchorY - (i + 1) * config.segmentSpacing;
    const seg = Bodies.circle(
      baseX + (i % 2 === 0 ? 0.4 : -0.4),
      y,
      config.segmentRadius,
      {
        frictionAir: config.damping,
        collisionFilter: noCollide,
        label: `body-${i}`,
        inertia: Infinity,
        inverseInertia: 0,
      },
    );
    segments.push(seg);
  }

  // Head (slightly bigger circle on top)
  const headY = anchorY - (config.segmentCount + 1) * config.segmentSpacing;
  const head = Bodies.circle(baseX, headY, config.headRadius, {
    frictionAir: config.damping,
    collisionFilter: noCollide,
    label: "head",
  });

  // Constraints: anchor → seg[0] → seg[1] → ... → seg[N-1] → head
  const bodyConstraints = [];
  bodyConstraints.push(
    Constraint.create({
      bodyA: anchor,
      bodyB: segments[0],
      length: config.segmentSpacing,
      stiffness: config.constraintStiffness,
      damping: config.constraintDamping,
    }),
  );
  for (let i = 0; i < segments.length - 1; i += 1) {
    bodyConstraints.push(
      Constraint.create({
        bodyA: segments[i],
        bodyB: segments[i + 1],
        length: config.segmentSpacing,
        stiffness: config.constraintStiffness,
        damping: config.constraintDamping,
      }),
    );
  }
  // Two-point constraint between top segment and head. Offsets at top-of-segment
  // and bottom-of-head create torque that keeps the head's rotation aligned with
  // the chain direction (instead of letting it spin freely from inertia).
  const segOffset = config.segmentRadius * 0.4;
  const headOffset = config.headRadius * 0.4;
  bodyConstraints.push(
    Constraint.create({
      bodyA: segments[segments.length - 1],
      bodyB: head,
      pointA: { x: 0, y: -segOffset },
      pointB: { x: 0, y: headOffset },
      length: Math.max(2, config.segmentSpacing - segOffset - headOffset),
      stiffness: config.constraintStiffness * 1.4,
      damping: config.constraintDamping * 1.6,
    }),
  );

  // Arms — short chains attached near the top of the body, just below the head.
  const armRoot = segments[segments.length - 1];
  const leftArm = buildArm({
    Matter,
    config,
    rootBody: armRoot,
    direction: -1,
    noCollide,
    label: "left",
  });
  const rightArm = buildArm({
    Matter,
    config,
    rootBody: armRoot,
    direction: 1,
    noCollide,
    label: "right",
  });

  // Hair — short flexible chain on top of the head. Multiple tassels.
  const hair = buildHair({ Matter, config, head, noCollide });

  Composite.add(world, [
    blower,
    anchor,
    floor,
    ...segments,
    head,
    ...bodyConstraints,
    ...leftArm.bodies,
    ...leftArm.constraints,
    ...rightArm.bodies,
    ...rightArm.constraints,
    ...hair.bodies,
    ...hair.constraints,
  ]);

  return {
    blower,
    anchor: { x: baseX, y: anchorY },
    segments,
    head,
    leftArm,
    rightArm,
    hair,
  };
}

function buildArm({ Matter, config, rootBody, direction, noCollide, label }) {
  const { Bodies, Constraint } = Matter;
  const startX = rootBody.position.x + direction * config.segmentRadius;
  const startY = rootBody.position.y;
  const bodies = [];
  const constraints = [];

  for (let i = 0; i < config.armSegmentCount; i += 1) {
    const x = startX + direction * (i + 1) * config.armSegmentSpacing;
    const seg = Bodies.circle(x, startY, config.armSegmentRadius, {
      frictionAir: config.damping,
      collisionFilter: noCollide,
      label: `arm-${label}-${i}`,
    });
    bodies.push(seg);
  }

  // root → bodies[0]
  constraints.push(
    Constraint.create({
      bodyA: rootBody,
      bodyB: bodies[0],
      pointA: { x: direction * config.segmentRadius, y: 0 },
      length: config.armSegmentSpacing * 0.6,
      stiffness: 0.7,
      damping: 0.2,
    }),
  );
  for (let i = 0; i < bodies.length - 1; i += 1) {
    constraints.push(
      Constraint.create({
        bodyA: bodies[i],
        bodyB: bodies[i + 1],
        length: config.armSegmentSpacing,
        stiffness: 0.55,
        damping: 0.18,
      }),
    );
  }

  return { bodies, constraints, direction };
}

function buildHair({ Matter, config, head, noCollide }) {
  const { Bodies, Constraint } = Matter;
  const bodies = [];
  const constraints = [];
  const tasselCount = 5;
  const tasselSegments = 3;
  const tasselRadius = 6;
  const tasselSpacing = 11;

  for (let t = 0; t < tasselCount; t += 1) {
    const angle = -Math.PI / 2 + (t - (tasselCount - 1) / 2) * 0.32;
    const rootX = head.position.x + Math.cos(angle) * config.headRadius;
    const rootY = head.position.y + Math.sin(angle) * config.headRadius;

    let prev = null;
    for (let i = 0; i < tasselSegments; i += 1) {
      const x = rootX + Math.cos(angle) * (i + 1) * tasselSpacing;
      const y = rootY + Math.sin(angle) * (i + 1) * tasselSpacing;
      const seg = Bodies.circle(x, y, tasselRadius, {
        frictionAir: config.damping * 1.5,
        collisionFilter: noCollide,
        label: `hair-${t}-${i}`,
      });
      bodies.push(seg);

      if (i === 0) {
        constraints.push(
          Constraint.create({
            bodyA: head,
            bodyB: seg,
            pointA: {
              x: Math.cos(angle) * config.headRadius,
              y: Math.sin(angle) * config.headRadius,
            },
            length: tasselSpacing * 0.5,
            stiffness: 0.8,
            damping: 0.2,
          }),
        );
      } else {
        constraints.push(
          Constraint.create({
            bodyA: prev,
            bodyB: seg,
            length: tasselSpacing,
            stiffness: 0.5,
            damping: 0.15,
          }),
        );
      }
      prev = seg;
    }
  }

  return { bodies, constraints, tasselCount, tasselSegments };
}
