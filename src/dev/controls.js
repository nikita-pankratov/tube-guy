// Demo controls panel — dev/preview only, never bundled into the shipped IIFE.
// Builds sliders, color pickers, presets, and a reset button. Notifies the host
// page via onChange/onReset callbacks; the host decides whether to live-mutate
// the widget's config or destroy & re-init for structural changes.

const SECTIONS = [
  {
    title: "Shape",
    note: "(rebuilds on change)",
    controls: [
      { key: "segmentCount", label: "Body length", type: "range", min: 5, max: 18, step: 1, structural: true },
      { key: "segmentRadius", label: "Body thickness", type: "range", min: 14, max: 44, step: 1, structural: true },
      { key: "headRadius", label: "Head size", type: "range", min: 22, max: 68, step: 1, structural: true },
      { key: "armSegmentCount", label: "Arm length", type: "range", min: 2, max: 7, step: 1, structural: true },
    ],
  },
  {
    title: "Colors",
    controls: [
      { key: "bodyColorTop", label: "Body (top)", type: "color" },
      { key: "bodyColorBottom", label: "Body (bottom)", type: "color" },
      { key: "hairColor", label: "Hair", type: "color" },
      { key: "armTrimColor", label: "Cuffs", type: "color" },
    ],
  },
  {
    title: "Behavior",
    controls: [
      { key: "slapRadius", label: "Slap radius (px)", type: "range", min: 30, max: 220, step: 5, format: (v) => `${v}px` },
      { key: "slapDirectionForce", label: "Slap force", type: "range", min: 0.002, max: 0.05, step: 0.001, format: (v) => v.toFixed(3) },
      { key: "swayAmplitude", label: "Idle wobble", type: "range", min: 0, max: 0.008, step: 0.0002, format: (v) => v.toFixed(4) },
      { key: "swayFrequencyHz", label: "Wobble speed (Hz)", type: "range", min: 0.1, max: 2.5, step: 0.05, format: (v) => `${v.toFixed(2)} Hz` },
    ],
  },
  {
    title: "Pixel style",
    controls: [
      { key: "pixelScale", label: "Pixel size", type: "range", min: 1, max: 8, step: 1, format: (v) => (v === 1 ? "off" : `${v}×`) },
      { key: "shadeBands", label: "Shading bands", type: "range", min: 0, max: 8, step: 1, format: (v) => (v < 2 ? "smooth" : `${v} steps`) },
      { key: "crispFace", label: "Crisp face", type: "boolean" },
    ],
  },
];

const PRESETS = [
  {
    id: "sale",
    label: "Yellow Sale",
    config: {
      bodyColorTop: "#ffd944",
      bodyColorBottom: "#f5b400",
      hairColor: "#e02020",
      armTrimColor: "#e02020",
    },
  },
  {
    id: "orange",
    label: "Classic Orange",
    config: {
      bodyColorTop: "#ff9c3a",
      bodyColorBottom: "#e25b09",
      hairColor: "#ff9c3a",
      armTrimColor: "#e25b09",
    },
  },
  {
    id: "mint",
    label: "Mint",
    config: {
      bodyColorTop: "#b6f4d2",
      bodyColorBottom: "#2dbb7a",
      hairColor: "#076a44",
      armTrimColor: "#076a44",
    },
  },
  {
    id: "magenta",
    label: "Magenta",
    config: {
      bodyColorTop: "#ff7adf",
      bodyColorBottom: "#c8009a",
      hairColor: "#22084a",
      armTrimColor: "#22084a",
    },
  },
  {
    id: "smooth",
    label: "Smooth (off)",
    config: {
      pixelScale: 1,
      shadeBands: 0,
      crispFace: true,
    },
  },
  {
    id: "n64",
    label: "N64 mode",
    config: {
      pixelScale: 4,
      shadeBands: 4,
      crispFace: true,
    },
  },
];

export function mountControls({ container, config, onChange, onReset, onPreset }) {
  container.innerHTML = "";
  const root = document.createElement("div");
  root.className = "tg-panel";

  root.appendChild(buildHeader());
  root.appendChild(buildPresets({ onPreset }));

  const sections = SECTIONS.map((section) => {
    const node = buildSection(section, config, onChange);
    root.appendChild(node.el);
    return node;
  });

  root.appendChild(buildResetButton({ onReset }));
  container.appendChild(root);

  return {
    refresh(nextConfig) {
      for (const section of sections) section.refresh(nextConfig);
    },
  };
}

function buildHeader() {
  const el = document.createElement("div");
  el.className = "tg-header";
  el.innerHTML = `
    <div class="tg-title">TubeGuy</div>
    <div class="tg-subtitle">demo controls</div>
    <button type="button" class="tg-collapse" aria-label="Toggle panel">−</button>
  `;
  const btn = el.querySelector(".tg-collapse");
  btn.addEventListener("click", () => {
    const panel = el.closest(".tg-panel");
    const collapsed = panel.classList.toggle("is-collapsed");
    btn.textContent = collapsed ? "+" : "−";
  });
  return el;
}

function buildPresets({ onPreset }) {
  const el = document.createElement("div");
  el.className = "tg-presets";
  el.innerHTML = `<div class="tg-section-title">Presets</div>`;
  const row = document.createElement("div");
  row.className = "tg-preset-row";
  for (const preset of PRESETS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tg-preset";
    btn.textContent = preset.label;
    btn.addEventListener("click", () => onPreset(preset.config));
    row.appendChild(btn);
  }
  el.appendChild(row);
  return el;
}

function buildSection(section, config, onChange) {
  const el = document.createElement("div");
  el.className = "tg-section";

  const title = document.createElement("div");
  title.className = "tg-section-title";
  title.textContent = section.title;
  if (section.note) {
    const note = document.createElement("span");
    note.className = "tg-section-note";
    note.textContent = ` ${section.note}`;
    title.appendChild(note);
  }
  el.appendChild(title);

  const controlNodes = section.controls.map((spec) => {
    const node = buildControl(spec, config, onChange);
    el.appendChild(node.el);
    return node;
  });

  return {
    el,
    refresh(nextConfig) {
      for (const node of controlNodes) node.refresh(nextConfig);
    },
  };
}

function buildControl(spec, config, onChange) {
  const row = document.createElement("label");
  row.className = "tg-row";

  const label = document.createElement("span");
  label.className = "tg-label";
  label.textContent = spec.label;
  row.appendChild(label);

  if (spec.type === "range") {
    const input = document.createElement("input");
    input.type = "range";
    input.min = String(spec.min);
    input.max = String(spec.max);
    input.step = String(spec.step);
    input.value = String(config[spec.key]);

    const value = document.createElement("span");
    value.className = "tg-value";
    value.textContent = formatValue(spec, config[spec.key]);

    input.addEventListener("input", () => {
      const v = Number(input.value);
      value.textContent = formatValue(spec, v);
      onChange(spec.key, v, !!spec.structural);
    });

    row.appendChild(input);
    row.appendChild(value);

    return {
      el: row,
      refresh(nextConfig) {
        const v = nextConfig[spec.key];
        input.value = String(v);
        value.textContent = formatValue(spec, v);
      },
    };
  }

  if (spec.type === "color") {
    const input = document.createElement("input");
    input.type = "color";
    input.value = config[spec.key];
    input.addEventListener("input", () => {
      onChange(spec.key, input.value, !!spec.structural);
    });
    row.appendChild(input);
    return {
      el: row,
      refresh(nextConfig) {
        input.value = nextConfig[spec.key];
      },
    };
  }

  if (spec.type === "boolean") {
    const input = document.createElement("input");
    input.type = "checkbox";
    input.checked = !!config[spec.key];
    input.addEventListener("change", () => {
      onChange(spec.key, input.checked, !!spec.structural);
    });
    row.appendChild(input);
    return {
      el: row,
      refresh(nextConfig) {
        input.checked = !!nextConfig[spec.key];
      },
    };
  }

  return { el: row, refresh() {} };
}

function buildResetButton({ onReset }) {
  const el = document.createElement("button");
  el.type = "button";
  el.className = "tg-reset";
  el.textContent = "Reset to defaults";
  el.addEventListener("click", onReset);
  return el;
}

function formatValue(spec, value) {
  if (spec.format) return spec.format(value);
  return String(value);
}
