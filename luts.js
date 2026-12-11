/**
 * 7 Complete Physical Media Styles (LUT + Optical Shader Mode + Signature Defaults)
 * Inspired by: Super 8 Reel, Retrospectiva Lo-Fi, Handycam Y2K, Vinil/Postal '70,
 * ARC Raiders Cassette Futurism, VHS '89, and Kodak 35mm.
 */

const LUT_SIZE = 32;

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function mix(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function sCurve(v, strength) {
  const s = smoothstep(0, 1, v);
  return mix(v, s, strength);
}

function buildLUTData(transformFn) {
  const width = LUT_SIZE * LUT_SIZE;
  const height = LUT_SIZE;
  const data = new Uint8Array(width * height * 4);

  for (let b = 0; b < LUT_SIZE; b++) {
    const fb = b / (LUT_SIZE - 1);
    for (let g = 0; g < LUT_SIZE; g++) {
      const fg = g / (LUT_SIZE - 1);
      for (let r = 0; r < LUT_SIZE; r++) {
        const fr = r / (LUT_SIZE - 1);
        const [or, og, ob] = transformFn(fr, fg, fb);
        const x = b * LUT_SIZE + r;
        const idx = (g * width + x) * 4;
        data[idx] = Math.round(clamp01(or) * 255);
        data[idx + 1] = Math.round(clamp01(og) * 255);
        data[idx + 2] = Math.round(clamp01(ob) * 255);
        data[idx + 3] = 255;
      }
    }
  }
  return data;
}

const BUILTIN_STYLES = [
  {
    id: "none",
    name: "Sem efeito",
    tag: "Câmera Limpa",
    swatch: "linear-gradient(135deg, #2a2a2c, #18181a)",
    shaderMode: -1,
    hudStyle: "none",
    defaults: { grain: 0, chroma: 0, glitch: 0, vignette: 0 },
    data: buildLUTData((r, g, b) => [r, g, b]),
  },
  {
    id: "super8_reel",
    name: "Super 8 Reel",
    tag: "Película 8mm + Perfuração",
    swatch: "linear-gradient(135deg, #2b1d14, #d99b52)",
    shaderMode: 0,
    hudStyle: "super8",
    defaults: { grain: 42, chroma: 20, glitch: 12, vignette: 45 },
    data: buildLUTData((r, g, b) => {
      // Warm nostalgic Super 8: amber-sepia skin, muted slate-blue sky, lifted warm brown blacks
      let nr = sCurve(r, 0.35);
      let ng = sCurve(g, 0.32);
      let nb = sCurve(b, 0.28);

      const luma = 0.299 * nr + 0.587 * ng + 0.114 * nb;
      nr = mix(luma, nr, 0.82) * 1.06 + 0.065;
      ng = mix(luma, ng, 0.8) * 0.96 + 0.048;
      nb = mix(luma, nb, 0.72) * 0.78 + 0.045;
      return [nr, ng, nb];
    }),
  },
  {
    id: "retrospectiva_lofi",
    name: "Retrospectiva Lo-Fi",
    tag: "Moldura Preta Arredondada",
    swatch: "linear-gradient(135deg, #0d0d0d 35%, #d9c589 100%)",
    shaderMode: 1,
    hudStyle: "minimal",
    defaults: { grain: 26, chroma: 14, glitch: 0, vignette: 22 },
    data: buildLUTData((r, g, b) => {
      // Sun-bleached 90s/2000s candid snapshot: buttery highlights, deep crisp shadows, muted blues
      let nr = sCurve(r, 0.62);
      let ng = sCurve(g, 0.58);
      let nb = sCurve(b, 0.52);

      const luma = 0.299 * nr + 0.587 * ng + 0.114 * nb;
      const hi = smoothstep(0.45, 1.0, luma);
      nr = mix(luma, nr, 0.88) * 1.02 + hi * 0.06 + 0.015;
      ng = mix(luma, ng, 0.88) * 1.0 + hi * 0.04 + 0.012;
      nb = mix(luma, nb, 0.82) * 0.9 - hi * 0.03 + 0.018;
      return [nr, ng, nb];
    }),
  },
  {
    id: "handycam_y2k",
    name: "Handycam Y2K",
    tag: "MiniDV Noturno + Bloom",
    swatch: "linear-gradient(135deg, #161c26, #e69d45)",
    shaderMode: 2,
    hudStyle: "minidv",
    defaults: { grain: 30, chroma: 26, glitch: 10, vignette: 48 },
    data: buildLUTData((r, g, b) => {
      // Y2K night camcorder: deep metallic slate blacks + warm tungsten skin/streetlamp glow
      let nr = sCurve(r, 0.7);
      let ng = sCurve(g, 0.65);
      let nb = sCurve(b, 0.62);

      const luma = 0.299 * nr + 0.587 * ng + 0.114 * nb;
      const sh = 1 - smoothstep(0.0, 0.45, luma);
      const hi = smoothstep(0.45, 1.0, luma);

      nr = nr * 0.96 - sh * 0.04 + hi * 0.14;
      ng = ng * 0.96 + sh * 0.0 + hi * 0.05;
      nb = nb * 1.02 + sh * 0.08 - hi * 0.08;
      return [nr, ng, nb];
    }),
  },
  {
    id: "vinil_postal_70",
    name: "Vinil / Postal '70",
    tag: "Papel Linho + Poeira Fosca",
    swatch: "linear-gradient(135deg, #4b6163, #d89a9e)",
    shaderMode: 3,
    hudStyle: "none",
    defaults: { grain: 38, chroma: 10, glitch: 0, vignette: 42 },
    data: buildLUTData((r, g, b) => {
      // Aged 70s printed postcard: very matte, lifted milky teal-charcoal blacks, dusty rose/cream highs
      let nr = sCurve(r, 0.2);
      let ng = sCurve(g, 0.2);
      let nb = sCurve(b, 0.2);

      const luma = 0.299 * nr + 0.587 * ng + 0.114 * nb;
      nr = mix(luma, nr, 0.72) * 0.78 + 0.135;
      ng = mix(luma, ng, 0.7) * 0.76 + 0.138;
      nb = mix(luma, nb, 0.66) * 0.74 + 0.142;

      // Slight dusty warm highlight compression
      const hi = smoothstep(0.55, 1.0, luma);
      nr += hi * 0.04;
      ng += hi * 0.02;
      nb -= hi * 0.025;
      return [nr, ng, nb];
    }),
  },
  {
    id: "arc_cassette_79",
    name: "ARC // Cassette 79",
    tag: "Retro-Futurista + CRT",
    swatch: "linear-gradient(135deg, #163d4a, #e8832a)",
    shaderMode: 4,
    hudStyle: "arc",
    defaults: { grain: 36, chroma: 42, glitch: 24, vignette: 44 },
    data: buildLUTData((r, g, b) => {
      // Cassette futurism: strong petrol-teal shadows + warm burnt amber highlights
      let nr = sCurve(r, 0.65);
      let ng = sCurve(g, 0.6);
      let nb = sCurve(b, 0.55);

      const luma = 0.299 * nr + 0.587 * ng + 0.114 * nb;
      const sh = 1 - smoothstep(0.0, 0.52, luma);
      const hi = smoothstep(0.35, 0.95, luma);

      nr = nr * 0.95 - sh * 0.1 + hi * 0.18 + 0.025;
      ng = ng * 0.95 + sh * 0.05 + hi * 0.04 + 0.025;
      nb = nb * 0.95 + sh * 0.14 - hi * 0.14 + 0.03;
      return [nr, ng, nb];
    }),
  },
  {
    id: "vhs_tape_89",
    name: "VHS Tape '89",
    tag: "Fita + Tracking + Scanline",
    swatch: "linear-gradient(135deg, #1b2868, #e040fb)",
    shaderMode: 5,
    hudStyle: "vhs",
    defaults: { grain: 44, chroma: 64, glitch: 52, vignette: 38 },
    data: buildLUTData((r, g, b) => {
      // Analog VHS tape: cool cyan shadows, punchy magenta-tinted mids/highs
      let nr = sCurve(r, 0.6);
      let ng = sCurve(g, 0.55);
      let nb = sCurve(b, 0.58);

      const luma = 0.299 * nr + 0.587 * ng + 0.114 * nb;
      const sh = 1 - smoothstep(0.05, 0.5, luma);
      const hi = smoothstep(0.42, 0.95, luma);

      nr = nr * 0.96 - sh * 0.05 + hi * 0.15 + 0.03;
      ng = ng * 0.88 + sh * 0.04 - hi * 0.06 + 0.025;
      nb = nb * 1.1 + sh * 0.14 + hi * 0.1 + 0.035;
      return [nr, ng, nb];
    }),
  },
  {
    id: "kodak_35mm",
    name: "Kodak 35mm",
    tag: "Filme Quente + Halation",
    swatch: "linear-gradient(135deg, #b8621b, #f4d06f)",
    shaderMode: 6,
    hudStyle: "kodak",
    defaults: { grain: 28, chroma: 16, glitch: 0, vignette: 36 },
    data: buildLUTData((r, g, b) => {
      // Classic Kodak Gold 200 / 35mm: rich golden warmth + subtle lifted shadows
      let nr = sCurve(r, 0.45);
      let ng = sCurve(g, 0.4);
      let nb = sCurve(b, 0.35);

      nr = nr * 1.14 + 0.05;
      ng = ng * 1.03 + 0.03;
      nb = nb * 0.78 + 0.02;
      return [nr, ng, nb];
    }),
  },
];

/**
 * Parses a standard .cube 3D LUT file and resamples it to 32x32x32 packed RGBA.
 */
function parseCubeLUT(text, fallbackName = "Custom .cube") {
  const lines = text.split(/\r?\n/);
  let size = 0;
  let title = fallbackName;
  const entries = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    if (line.startsWith("TITLE")) {
      const m = line.match(/TITLE\s+"?([^"]+)"?/i);
      if (m) title = m[1];
      continue;
    }
    if (line.startsWith("LUT_3D_SIZE")) {
      size = parseInt(line.split(/\s+/)[1], 10);
      continue;
    }
    if (/^[+-]?\d/.test(line)) {
      const parts = line.split(/\s+/).map(Number);
      if (parts.length >= 3 && !Number.isNaN(parts[0])) {
        entries.push([parts[0], parts[1], parts[2]]);
      }
    }
  }

  if (!size || entries.length < size * size * size) {
    throw new Error("Arquivo .cube inválido ou não é uma LUT 3D.");
  }

  const sampleSrc = (fr, fg, fb) => {
    const r = clamp01(fr) * (size - 1);
    const g = clamp01(fg) * (size - 1);
    const b = clamp01(fb) * (size - 1);

    const r0 = Math.floor(r), r1 = Math.min(size - 1, r0 + 1), rt = r - r0;
    const g0 = Math.floor(g), g1 = Math.min(size - 1, g0 + 1), gt = g - g0;
    const b0 = Math.floor(b), b1 = Math.min(size - 1, b0 + 1), bt = b - b0;

    const get = (ri, gi, bi) => entries[(bi * size + gi) * size + ri];

    const c000 = get(r0, g0, b0), c100 = get(r1, g0, b0);
    const c010 = get(r0, g1, b0), c110 = get(r1, g1, b0);
    const c001 = get(r0, g0, b1), c101 = get(r1, g0, b1);
    const c011 = get(r0, g1, b1), c111 = get(r1, g1, b1);

    const out = [0, 0, 0];
    for (let k = 0; k < 3; k++) {
      const c00 = mix(c000[k], c100[k], rt);
      const c10 = mix(c010[k], c110[k], rt);
      const c01 = mix(c001[k], c101[k], rt);
      const c11 = mix(c011[k], c111[k], rt);
      const c0 = mix(c00, c10, gt);
      const c1 = mix(c01, c11, gt);
      out[k] = mix(c0, c1, bt);
    }
    return out;
  };

  return {
    id: `custom_${Date.now()}`,
    name: title,
    tag: "Custom .cube",
    swatch: "linear-gradient(135deg, #f0a830, #e04b36)",
    shaderMode: 6,
    hudStyle: "kodak",
    defaults: { grain: 25, chroma: 15, glitch: 0, vignette: 30 },
    data: buildLUTData(sampleSrc),
  };
}

window.RetroLUTs = {
  LUT_SIZE,
  BUILTIN_STYLES,
  parseCubeLUT,
};
