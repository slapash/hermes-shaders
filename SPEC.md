# Hermes Shaders — MVP Spec Sheet

## 1. Product Summary
Hermes Shaders is a conversational procedural visual studio built for the Hermes Agent Creative Hackathon.

The product helps a user shape a live procedural visual using natural language plus manual sliders. Instead of image generation, the system renders a real-time p5.js WebGL shader and lets Hermes adjust exposed parameters to move the visual closer to the user's intent.

Core loop:
1. User describes a mood, style, or transformation.
2. Hermes reads the current visual state.
3. Hermes returns a structured parameter update.
4. The p5.js shader updates instantly.
5. The user fine-tunes with sliders and can save presets.

## 2. MVP Goal
Deliver one polished, demo-friendly creative tool that:
- runs in the browser
- uses one fullscreen procedural shader
- exposes 12 meaningful controls
- lets Hermes change those controls through a strict JSON schema
- supports preset save/load and change history
- showcases agentic collaboration rather than raw code generation

## 3. Non-Goals for MVP
Do not implement:
- arbitrary GLSL generation by Hermes
- multiple shader engines
- multi-scene 3D workflows
- complex authentication
- multiplayer collaboration
- cloud rendering
- backend persistence beyond simple file/local storage

## 4. Core UX
### Layout
- Main canvas: live shader output
- Right panel top: chat area / prompt box
- Right panel middle: grouped sliders
- Right panel bottom: presets, history, explain changes
- Footer: randomize, revert, save snapshot, duplicate preset

### User Actions
- Type a request such as "make it feel like moonlight reflecting on water"
- Manually adjust sliders
- Click preset chips
- Save current state as preset
- Request variations
- Revert to previous state

## 5. Rendering Layer
### Library
- p5.js in WEBGL mode

### Shader Type
- One fullscreen fragment shader on a rectangle

### Visual Style
The shader should create an abstract animated field capable of looking dreamy, cosmic, underwater, sacred, eerie, cozy, or glitchy.

### Shader Building Blocks
- animated UV coordinates
- soft domain warping
- layered noise / fbm-like texture
- palette mapping
- glow-like bright zones
- vignette
- grain
- optional symmetry

## 6. Exposed State Schema
The canonical visual state is:

```ts
export type VisualState = {
  hue: number;          // 0..1
  saturation: number;   // 0..2
  brightness: number;   // 0..2
  contrast: number;     // 0..2

  noiseScale: number;   // 0.2..6
  warpStrength: number; // 0..1
  flowSpeed: number;    // 0..2
  pulse: number;        // 0..1

  glow: number;         // 0..1
  vignette: number;     // 0..1
  grain: number;        // 0..1
  symmetry: number;     // 0..1
};
```

## 7. Agent-Controllable Parameters
Hermes may only modify these 12 parameters.

Hermes must not directly edit:
- GLSL source code
- hidden constants
- rendering pipeline structure
- external assets
- random seed unless explicitly requested

## 8. Parameter Semantics
- `hue`: shifts palette family
- `saturation`: muted vs vivid
- `brightness`: darker vs lighter image
- `contrast`: soft wash vs punchy separation
- `noiseScale`: broad forms vs fine detail
- `warpStrength`: calm vs fluid/turbulent distortion
- `flowSpeed`: animation speed
- `pulse`: rhythmic breathing / intensity oscillation
- `glow`: luminous haze / soft bloom feel
- `vignette`: cinematic edge darkening / central focus
- `grain`: texture / filmic dust
- `symmetry`: centered sacred/kaleidoscopic quality

## 9. Hermes Tool Contract
### Tool: `get_visual_state`
Returns:
```json
{
  "state": {
    "hue": 0.58,
    "saturation": 0.9,
    "brightness": 1.0,
    "contrast": 0.85,
    "noiseScale": 2.1,
    "warpStrength": 0.22,
    "flowSpeed": 0.18,
    "pulse": 0.15,
    "glow": 0.44,
    "vignette": 0.28,
    "grain": 0.08,
    "symmetry": 0.1
  },
  "preset_name": "Moonwater",
  "history_length": 7
}
```

### Tool: `update_visual_state`
Input:
```json
{
  "changes": {
    "glow": 0.62,
    "flowSpeed": 0.12,
    "symmetry": 0.42
  },
  "reasoning_summary": "Added glow, slowed motion, and increased symmetry to make the scene feel calmer and more sacred."
}
```

Rules:
- only include changed fields
- every value must be clamped to allowed range
- prefer small steps unless the user explicitly requests a dramatic shift
- include a plain-language explanation

### Optional Tool: `save_preset`
Input:
```json
{
  "name": "Sacred Moonwater"
}
```

## 10. Hermes Behavior Rules
Hermes should:
- interpret subjective language into parameter changes
- prefer relative refinements over dramatic resets
- preserve successful qualities unless asked to remove them
- explain changes in aesthetic language
- produce valid JSON only when invoking a state update tool

Hermes should not:
- claim pixel-perfect understanding
- rewrite shader code during the main flow
- overfit on one adjective by changing every control at once
- make huge parameter jumps without user intent

## 11. Semantic Bias Layer
The frontend or middleware may maintain aesthetic priors such as:

```ts
const semanticBiases = {
  dreamy:   { glow: +0.2, contrast: -0.2, flowSpeed: -0.2, warpStrength: +0.1 },
  sacred:   { symmetry: +0.4, glow: +0.15, vignette: +0.1, grain: -0.1 },
  eerie:    { brightness: -0.2, saturation: -0.1, grain: +0.1, pulse: +0.1 },
  cozy:     { brightness: +0.1, contrast: -0.1, glow: +0.1, flowSpeed: -0.2 },
  glitchy:  { warpStrength: +0.3, contrast: +0.2, grain: +0.15, pulse: +0.2 },
  watery:   { warpStrength: +0.2, flowSpeed: +0.1, contrast: -0.1, glow: +0.1 }
}
```

Hermes can use these as priors, then refine.

## 12. Presets for MVP
Ship with at least 5 presets:
- Moonwater
- Sacred Bloom
- Deep Space Mist
- Soft Signal
- Neon Abyss

Each preset is a complete `VisualState` object.

## 13. History and Revert
Every Hermes update and slider change should push the previous state into history.

Support:
- undo one step
- restore preset
- compare current state with prior state textually

## 14. Validation Rules
- clamp all parameters to their ranges
- reject unknown parameter names
- log Hermes reasoning summary with each change
- rate-limit agent updates if needed
- default to last stable state on malformed output

## 15. Demo Script
1. Load default preset.
2. User requests: "make it feel like moonlight reflecting on water, calmer and more sacred."
3. Hermes updates 5–7 parameters.
4. Canvas responds in real time.
5. User tweaks 2 sliders.
6. User asks for 3 variations.
7. Hermes creates variations or suggests parameter branches.
8. Save final preset.

## 16. Deployment Target
Containerized static frontend deployed behind Docker and exposed publicly at:
- `fun.omarbenaidy.com`

Recommended stack:
- Nginx container serving static app
- optional separate Hermes bridge service later
- Cloudflare Tunnel routing to the local container port
