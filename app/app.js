const PARAMS = {
  hue: [0, 1, 0.58],
  saturation: [0, 2, 0.9],
  brightness: [0, 2, 1.0],
  contrast: [0, 2, 0.85],
  noiseScale: [0.2, 6, 2.1],
  warpStrength: [0, 1, 0.22],
  flowSpeed: [0, 2, 0.18],
  pulse: [0, 1, 0.15],
  glow: [0, 1, 0.44],
  vignette: [0, 1, 0.28],
  grain: [0, 1, 0.08],
  symmetry: [0, 1, 0.10],
};

const PRESETS = {
  Moonwater: {
    hue: 0.58, saturation: 0.82, brightness: 1.02, contrast: 0.75,
    noiseScale: 1.9, warpStrength: 0.24, flowSpeed: 0.16, pulse: 0.12,
    glow: 0.48, vignette: 0.24, grain: 0.05, symmetry: 0.08,
  },
  "Sacred Bloom": {
    hue: 0.08, saturation: 1.05, brightness: 1.08, contrast: 0.78,
    noiseScale: 1.5, warpStrength: 0.18, flowSpeed: 0.12, pulse: 0.08,
    glow: 0.62, vignette: 0.30, grain: 0.03, symmetry: 0.45,
  },
  "Deep Space Mist": {
    hue: 0.72, saturation: 0.78, brightness: 0.78, contrast: 1.12,
    noiseScale: 3.1, warpStrength: 0.31, flowSpeed: 0.11, pulse: 0.20,
    glow: 0.30, vignette: 0.42, grain: 0.12, symmetry: 0.04,
  },
  "Soft Signal": {
    hue: 0.92, saturation: 0.68, brightness: 1.10, contrast: 0.66,
    noiseScale: 1.2, warpStrength: 0.12, flowSpeed: 0.09, pulse: 0.10,
    glow: 0.55, vignette: 0.18, grain: 0.04, symmetry: 0.16,
  },
  "Neon Abyss": {
    hue: 0.84, saturation: 1.45, brightness: 0.88, contrast: 1.18,
    noiseScale: 2.8, warpStrength: 0.42, flowSpeed: 0.36, pulse: 0.26,
    glow: 0.51, vignette: 0.34, grain: 0.16, symmetry: 0.12,
  }
};

let state = Object.fromEntries(Object.entries(PARAMS).map(([k, [, , v]]) => [k, v]));
let history = [];
let sketchShader;

function clampState(next) {
  const out = { ...state };
  for (const [key, value] of Object.entries(next)) {
    if (!(key in PARAMS)) continue;
    const [min, max] = PARAMS[key];
    out[key] = Math.max(min, Math.min(max, Number(value)));
  }
  return out;
}

function pushHistory() {
  history.push(JSON.parse(JSON.stringify(state)));
  if (history.length > 100) history.shift();
}

function applyState(next, reason = "Updated visual state.") {
  pushHistory();
  state = clampState(next);
  syncControls();
  document.getElementById('agentLog').textContent = reason + "\n\n" + JSON.stringify(state, null, 2);
}

function syncControls() {
  for (const key of Object.keys(PARAMS)) {
    const el = document.querySelector(`[data-key="${key}"]`);
    const valueEl = document.querySelector(`[data-value="${key}"]`);
    if (el) el.value = state[key];
    if (valueEl) valueEl.textContent = Number(state[key]).toFixed(2);
  }
}

function buildControls() {
  const wrap = document.getElementById('controls');
  wrap.innerHTML = '';
  Object.entries(PARAMS).forEach(([key, [min, max]]) => {
    const div = document.createElement('div');
    div.className = 'control';
    div.innerHTML = `
      <div class="control-header">
        <span>${key}</span>
        <span data-value="${key}">${state[key].toFixed(2)}</span>
      </div>
      <input data-key="${key}" type="range" min="${min}" max="${max}" step="0.01" value="${state[key]}" />
    `;
    wrap.appendChild(div);
  });
  wrap.addEventListener('input', (e) => {
    const key = e.target.dataset.key;
    if (!key) return;
    state = clampState({ ...state, [key]: parseFloat(e.target.value) });
    syncControls();
  });
}

function buildPresets() {
  const list = document.getElementById('presetList');
  list.innerHTML = '';
  Object.entries(PRESETS).forEach(([name, preset]) => {
    const btn = document.createElement('button');
    btn.className = 'chip';
    btn.textContent = name;
    btn.onclick = () => applyState({ ...state, ...preset }, `Loaded preset: ${name}`);
    list.appendChild(btn);
  });
}

function mockHermes(prompt) {
  const p = prompt.toLowerCase();
  const changes = {};
  const reasons = [];

  if (p.includes('moon') || p.includes('water')) {
    changes.hue = 0.58; changes.warpStrength = state.warpStrength + 0.08; changes.glow = state.glow + 0.08;
    changes.contrast = state.contrast - 0.08; reasons.push('shifted toward moonlit watery tones');
  }
  if (p.includes('calm') || p.includes('calmer') || p.includes('slow')) {
    changes.flowSpeed = state.flowSpeed - 0.08; changes.pulse = state.pulse - 0.05; reasons.push('slowed motion');
  }
  if (p.includes('sacred')) {
    changes.symmetry = state.symmetry + 0.28; changes.glow = (changes.glow ?? state.glow) + 0.10; reasons.push('increased symmetry and glow');
  }
  if (p.includes('dream') || p.includes('dreamy')) {
    changes.glow = (changes.glow ?? state.glow) + 0.12; changes.contrast = (changes.contrast ?? state.contrast) - 0.12; reasons.push('softened contrast for dreaminess');
  }
  if (p.includes('glitch')) {
    changes.warpStrength = state.warpStrength + 0.22; changes.grain = state.grain + 0.10; changes.pulse = state.pulse + 0.14; reasons.push('added distortion and grain');
  }
  if (p.includes('cozy')) {
    changes.brightness = state.brightness + 0.08; changes.contrast = (changes.contrast ?? state.contrast) - 0.10; changes.flowSpeed = (changes.flowSpeed ?? state.flowSpeed) - 0.05; reasons.push('made the image softer and warmer-feeling');
  }

  if (Object.keys(changes).length === 0) {
    changes.glow = state.glow + 0.06;
    changes.warpStrength = state.warpStrength + 0.04;
    reasons.push('made a small exploratory adjustment');
  }

  return {
    changes,
    reasoning_summary: reasons.join(', ') + '.'
  };
}

const vertShader = `
precision mediump float;
attribute vec3 aPosition;
void main() {
  gl_Position = vec4(aPosition, 1.0);
}
`;

const fragShader = `
precision mediump float;

uniform vec2 u_resolution;
uniform float u_time;
uniform float u_hue;
uniform float u_saturation;
uniform float u_brightness;
uniform float u_contrast;
uniform float u_noiseScale;
uniform float u_warpStrength;
uniform float u_flowSpeed;
uniform float u_pulse;
uniform float u_glow;
uniform float u_vignette;
uniform float u_grain;
uniform float u_symmetry;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p *= 2.0;
    a *= 0.5;
  }
  return v;
}

vec3 hsv2rgb(vec3 c) {
  vec4 K = vec4(1.0, 2.0/3.0, 1.0/3.0, 3.0);
  vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
  return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution.xy;
  vec2 p = uv * 2.0 - 1.0;
  p.x *= u_resolution.x / u_resolution.y;

  if (u_symmetry > 0.01) {
    p.x = mix(p.x, abs(p.x), u_symmetry);
  }

  float t = u_time * (0.15 + u_flowSpeed * 1.2);
  vec2 q = p * u_noiseScale;
  q += vec2(
    fbm(q + vec2(t, -t)) - 0.5,
    fbm(q + vec2(-t, t)) - 0.5
  ) * u_warpStrength * 2.0;

  float n = fbm(q + vec2(0.0, t * 0.6));
  float pulse = 0.5 + 0.5 * sin(u_time * (0.6 + u_pulse * 4.0));
  float field = smoothstep(0.15, 0.95, n + pulse * 0.12);

  float hue = fract(u_hue + field * 0.18);
  float sat = clamp(u_saturation, 0.0, 2.0);
  float val = clamp(field * u_brightness + u_glow * field * field, 0.0, 2.0);

  vec3 color = hsv2rgb(vec3(hue, clamp(sat, 0.0, 1.5), clamp(val, 0.0, 1.2)));

  color = mix(vec3(0.5), color, u_contrast * 1.2);

  float d = distance(uv, vec2(0.5));
  color *= 1.0 - d * u_vignette * 1.6;

  float g = (hash(gl_FragCoord.xy + u_time) - 0.5) * u_grain * 0.18;
  color += g;

  gl_FragColor = vec4(color, 1.0);
}
`;

new p5((p) => {
  p.setup = () => {
    const parent = document.getElementById('canvas-wrap');
    const c = p.createCanvas(parent.clientWidth, parent.clientHeight, p.WEBGL);
    c.parent('canvas-wrap');
    p.noStroke();
    sketchShader = p.createShader(vertShader, fragShader);
    buildControls();
    buildPresets();
    syncControls();

    document.getElementById('sendBtn').onclick = () => {
      const prompt = document.getElementById('chatInput').value.trim();
      if (!prompt) return;
      const result = mockHermes(prompt);
      applyState({ ...state, ...result.changes }, `Hermes: ${result.reasoning_summary}`);
    };

    document.getElementById('undoBtn').onclick = () => {
      const prev = history.pop();
      if (!prev) return;
      state = prev;
      syncControls();
      document.getElementById('agentLog').textContent = 'Reverted to previous state.\n\n' + JSON.stringify(state, null, 2);
    };
  };

  p.windowResized = () => {
    const parent = document.getElementById('canvas-wrap');
    p.resizeCanvas(parent.clientWidth, parent.clientHeight);
  };

  p.draw = () => {
    p.shader(sketchShader);
    sketchShader.setUniform('u_resolution', [p.width, p.height]);
    sketchShader.setUniform('u_time', p.millis() / 1000);
    sketchShader.setUniform('u_hue', state.hue);
    sketchShader.setUniform('u_saturation', state.saturation);
    sketchShader.setUniform('u_brightness', state.brightness);
    sketchShader.setUniform('u_contrast', state.contrast);
    sketchShader.setUniform('u_noiseScale', state.noiseScale);
    sketchShader.setUniform('u_warpStrength', state.warpStrength);
    sketchShader.setUniform('u_flowSpeed', state.flowSpeed);
    sketchShader.setUniform('u_pulse', state.pulse);
    sketchShader.setUniform('u_glow', state.glow);
    sketchShader.setUniform('u_vignette', state.vignette);
    sketchShader.setUniform('u_grain', state.grain);
    sketchShader.setUniform('u_symmetry', state.symmetry);
    p.rect(-p.width / 2, -p.height / 2, p.width, p.height);
  };
});
