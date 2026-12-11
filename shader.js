/**
 * WebGL Multi-Style Tactile Media Shader Pipeline
 * Text & HUD (u_overlay) are composited INTO the physical camera medium BEFORE
 * optical softness, chromatic aberration, VHS bleed, bloom/halation, LUT color
 * harmony, paper/film surface textures, scanlines, grain, and vignette — so
 * typography physically lives inside the exact same camera/film universe.
 */

const VERTEX_SHADER = `
  attribute vec2 a_pos;
  varying vec2 v_uv;
  void main() {
    v_uv = a_pos * 0.5 + 0.5;
    v_uv.y = 1.0 - v_uv.y;
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision mediump float;

  varying vec2 v_uv;

  uniform sampler2D u_media;
  uniform sampler2D u_overlay;
  uniform sampler2D u_lut;

  uniform float u_time;
  uniform float u_styleMode;
  uniform float u_lutIntensity;
  uniform float u_grain;
  uniform float u_chroma;
  uniform float u_glitch;
  uniform float u_vignette;
  uniform float u_mirror;
  uniform float u_zoom;
  uniform vec2 u_pan;
  uniform float u_bypass;
  uniform float u_spliceFlash;
  uniform vec2 u_mediaAspectScale;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float hash11(float p) {
    p = fract(p * 0.1031);
    p *= p + 33.33;
    p *= p + p;
    return fract(p);
  }

  float sdRoundedBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  vec3 samplePackedLUT(sampler2D lutTex, vec3 color) {
    const float size = 32.0;
    const float maxIdx = size - 1.0;
    vec3 c = clamp(color, 0.0, 1.0);

    float bVal = c.b * maxIdx;
    float b0 = floor(bVal);
    float b1 = min(maxIdx, b0 + 1.0);
    float bf = bVal - b0;

    float sliceWidth = 1.0 / size;
    float u0 = b0 * sliceWidth + (c.r * maxIdx + 0.5) / (size * size);
    float u1 = b1 * sliceWidth + (c.r * maxIdx + 0.5) / (size * size);
    float v = (c.g * maxIdx + 0.5) / size;

    vec3 col0 = texture2D(lutTex, vec2(u0, v)).rgb;
    vec3 col1 = texture2D(lutTex, vec2(u1, v)).rgb;
    return mix(col0, col1, bf);
  }

  vec2 toMediaUV(vec2 uv) {
    vec2 centered = (uv - 0.5) / max(1.0, u_zoom);
    centered -= u_pan;
    if (u_mirror > 0.5) {
      centered.x = -centered.x;
    }
    return clamp(centered * u_mediaAspectScale + 0.5, 0.0, 1.0);
  }

  /**
   * Samples the unified physical scene (framed media + matte + text/HUD overlay)
   * at a given screen-space UV so every optical effect (softness, chromatic aberration,
   * VHS bleed, bloom, halation) affects BOTH photo/video AND text identically.
   */
  vec3 sampleScene(vec2 uv, float mode) {
    vec2 mediaUV = uv;
    float frameMask = 1.0;
    vec3 matteColor = vec3(0.0);
    float sprocketGlow = 0.0;

    if (mode == 0.0) {
      // Super 8 physical film gate + glowing sprocket hole
      vec2 p = (uv - vec2(0.54, 0.5)) * vec2(0.5625, 1.0);
      float gateDist = sdRoundedBox(p, vec2(0.228, 0.415), 0.032);
      frameMask = 1.0 - smoothstep(-0.004, 0.006, gateDist);
      matteColor = vec3(0.04, 0.03, 0.025);

      vec2 sp = (uv - vec2(0.072, 0.64)) * vec2(0.5625, 1.0);
      float spDist = sdRoundedBox(sp, vec2(0.028, 0.042), 0.01);
      float spCore = 1.0 - smoothstep(-0.002, 0.005, spDist);
      float spHalo = exp(-max(0.0, spDist) * 26.0) * 0.45;
      sprocketGlow = clamp(spCore + spHalo, 0.0, 1.0);

      mediaUV = (uv - vec2(0.54, 0.5)) * vec2(1.12, 1.08) + 0.5;
    } else if (mode == 1.0) {
      // Retrospectiva Lo-Fi rounded inner window on solid black matte
      vec2 p = (uv - vec2(0.5, 0.47)) * vec2(0.5625, 1.0);
      float boxDist = sdRoundedBox(p, vec2(0.21, 0.31), 0.028);
      frameMask = 1.0 - smoothstep(-0.003, 0.004, boxDist);
      matteColor = vec3(0.0, 0.0, 0.0);
      mediaUV = (uv - vec2(0.5, 0.47)) * vec2(1.26, 1.48) + 0.5;
    } else if (mode == 4.0) {
      // ARC CRT edge clip
      if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
        frameMask = 0.0;
        matteColor = vec3(0.015, 0.02, 0.025);
      }
    }

    vec3 base = texture2D(u_media, toMediaUV(mediaUV)).rgb;
    vec3 framed = mix(matteColor, base, frameMask);

    if (mode == 0.0 && sprocketGlow > 0.001) {
      framed = mix(framed, vec3(0.98, 0.94, 0.86), sprocketGlow);
    }

    // Composite text & HUD with subtle ink/optical opacity (0.93) so underlying film breathes through
    vec4 ov = texture2D(u_overlay, clamp(uv, 0.0, 1.0));
    float inkAlpha = ov.a * (mode == 3.0 ? 0.88 : 0.94);
    return mix(framed, ov.rgb, inkAlpha);
  }

  vec3 sampleSoftBlur(vec2 uv, float radius, float mode) {
    vec3 s = sampleScene(uv, mode) * 0.28;
    s += sampleScene(uv + vec2(radius, 0.0), mode) * 0.12;
    s += sampleScene(uv - vec2(radius, 0.0), mode) * 0.12;
    s += sampleScene(uv + vec2(0.0, radius * 0.56), mode) * 0.12;
    s += sampleScene(uv - vec2(0.0, radius * 0.56), mode) * 0.12;
    s += sampleScene(uv + vec2(radius * 0.7, radius * 0.4), mode) * 0.06;
    s += sampleScene(uv - vec2(radius * 0.7, radius * 0.4), mode) * 0.06;
    s += sampleScene(uv + vec2(radius * 0.7, -radius * 0.4), mode) * 0.06;
    s += sampleScene(uv - vec2(radius * 0.7, -radius * 0.4), mode) * 0.06;
    return s;
  }

  void main() {
    vec2 uv = v_uv;
    float mode = floor(u_styleMode + 0.5);

    // Hold-to-compare Original bypass
    if (u_bypass > 0.5) {
      vec3 orig = texture2D(u_media, toMediaUV(uv)).rgb;
      gl_FragColor = vec4(orig, 1.0);
      return;
    }

    // Clean "No Effect" mode (still composites text layers cleanly!)
    if (u_styleMode < -0.5) {
      vec3 raw = texture2D(u_media, toMediaUV(uv)).rgb;
      vec4 ov = texture2D(u_overlay, clamp(uv, 0.0, 1.0));
      gl_FragColor = vec4(mix(raw, ov.rgb, ov.a), 1.0);
      return;
    }

    // 1. Style-specific physical motion / screen geometry (moves BOTH media & text together!)
    if (mode == 0.0) {
      // Super 8 projector gate weave
      float frameStep = floor(u_time * 16.0);
      vec2 weave = vec2(
        (hash11(frameStep * 1.37) - 0.5) * 0.0055,
        (hash11(frameStep * 2.91) - 0.5) * 0.004
      );
      uv += weave;
    } else if (mode == 4.0) {
      // ARC // Cassette 79 CRT tube curvature
      vec2 dc = uv - 0.5;
      float r2 = dot(dc, dc);
      uv = 0.5 + dc * (1.0 + 0.14 * r2);
    }

    // VHS tape wobble & bottom head-switching tracking band
    float vhsTrackingBand = 0.0;
    if (mode == 5.0) {
      float wave = sin(uv.y * 22.0 + u_time * 7.0) * 0.0025;
      uv.x += wave;
      if (v_uv.y > 0.915) {
        vhsTrackingBand = smoothstep(0.915, 0.94, v_uv.y);
        float trackJitter = (hash11(floor(v_uv.y * 160.0) + floor(u_time * 30.0)) - 0.5) * 0.09;
        uv.x += trackJitter * vhsTrackingBand;
      }
    }

    // Global analog glitch tear + live film-splice jump
    float glitchBurst = step(0.82, hash11(floor(u_time * 9.0)));
    float glitchActive = max(u_glitch * (0.3 + 0.7 * glitchBurst), u_spliceFlash * 0.95);
    if (u_spliceFlash > 0.02) {
      // Brief vertical reel-jump & horizontal jitter on film cut
      uv.y = fract(uv.y + u_spliceFlash * 0.14);
      uv.x += (hash11(floor(u_time * 60.0)) - 0.5) * 0.05 * u_spliceFlash;
    }
    if (glitchActive > 0.005) {
      float band = floor(uv.y * 28.0);
      float bandNoise = hash11(band + floor(u_time * 18.0));
      if (bandNoise > 1.0 - glitchActive * 0.48) {
        float shift = (hash11(band * 3.7 + u_time) - 0.5) * 0.085 * glitchActive;
        uv.x += shift;
      }
    }

    // 2. Optical Chromatic Aberration (affects photo AND text)
    vec2 dir = v_uv - 0.5;
    float dist = length(dir);
    float modeChromaBoost = (mode == 5.0) ? 0.007 : (mode == 4.0 ? 0.004 : 0.0);
    float caAmount = (0.001 + 0.01 * u_chroma + modeChromaBoost) * (0.4 + dist * 1.4) + glitchActive * 0.008;
    vec2 caOffset = normalize(dir + vec2(0.0001)) * caAmount;

    float rCh = sampleScene(uv + caOffset, mode).r;
    float gCh = sampleScene(uv, mode).g;
    float bCh = sampleScene(uv - caOffset, mode).b;
    vec3 col = vec3(rCh, gCh, bCh);

    // 3. Lens Softness & Analog Ink/Optical Bleed (removes sharp digital edges from text too!)
    if (mode == 0.0 || mode == 1.0) {
      vec3 soft = sampleSoftBlur(uv, mode == 0.0 ? 0.005 : 0.0034, mode);
      col = mix(col, soft, mode == 0.0 ? 0.42 : 0.28);
    } else if (mode == 3.0 || mode == 6.0) {
      // Subtle printed ink bleed (Vinil '70) or 35mm optical micro-softness (Kodak)
      vec3 soft = sampleSoftBlur(uv, 0.0022, mode);
      col = mix(col, soft, mode == 3.0 ? 0.3 : 0.18);
    } else if (mode == 5.0) {
      // VHS horizontal chroma smear / color bleed on photo AND text
      vec3 bleed = (
        sampleScene(uv + vec2(0.011, 0.0), mode) +
        sampleScene(uv - vec2(0.011, 0.0), mode) +
        sampleScene(uv + vec2(0.02, 0.0), mode)
      ) / 3.0;
      float lumaOrig = dot(col, vec3(0.299, 0.587, 0.114));
      float lumaBleed = dot(bleed, vec3(0.299, 0.587, 0.114));
      col = mix(col, bleed + (lumaOrig - lumaBleed), 0.55);
    }

    // 4. Night Light Bloom & Warm Film Halation (bright text glows softly like film/CRT!)
    if (mode == 2.0) {
      vec3 blur1 = sampleSoftBlur(uv, 0.0085, mode);
      vec3 blur2 = sampleSoftBlur(uv, 0.018, mode);
      vec3 bloomSrc = (blur1 + blur2) * 0.5;
      float hi = max(0.0, dot(bloomSrc, vec3(0.299, 0.587, 0.114)) - 0.55);
      col += bloomSrc * hi * (0.9 + u_vignette * 0.8);
    } else if (u_vignette > 0.01) {
      vec3 blurSample = sampleSoftBlur(uv, 0.0055, mode);
      float hi = max(0.0, dot(blurSample, vec3(0.3, 0.5, 0.2)) - 0.68);
      float halStrength = (mode == 6.0 || mode == 0.0) ? 0.78 : 0.45;
      col += vec3(1.0, 0.36, 0.12) * hi * u_vignette * halStrength;
    }

    // 5. Unified Color Grading (LUT harmonizes text white/black points with the camera film!)
    vec3 graded = samplePackedLUT(u_lut, col);
    // Keep pure black matte dark on Retrospectiva while still grading image & text inside
    float isPureBlackMatte = (mode == 1.0 && dot(col, vec3(1.0)) < 0.003) ? 1.0 : 0.0;
    col = mix(col, graded, u_lutIntensity * (1.0 - isPureBlackMatte));

    // 6. Physical Surface Textures (applied OVER both photo & text so text is physically embedded!)
    if (mode == 0.0) {
      // Super 8 animated vertical film scratches & white dust
      float tStep = floor(u_time * 16.0);
      float scratchPos1 = hash11(tStep * 7.13);
      float scratchPos2 = hash11(tStep * 13.71);
      float s1 = smoothstep(0.0022, 0.0, abs(v_uv.x - scratchPos1)) * step(0.45, hash11(tStep * 3.1));
      float s2 = smoothstep(0.0016, 0.0, abs(v_uv.x - scratchPos2)) * step(0.62, hash11(tStep * 5.9));
      col += vec3(0.38, 0.34, 0.28) * (s1 * 0.6 + s2 * 0.45);

      vec2 dustGrid = floor(v_uv * vec2(110.0, 195.0));
      float dustRand = hash12(dustGrid + tStep * 0.37);
      if (dustRand > 0.9965) {
        col += vec3(0.45, 0.42, 0.36);
      }
    } else if (mode == 3.0) {
      // Vinil / Postal '70: woven linen paper grain + vintage print dust + scratches + worn edges
      float warp = sin(v_uv.x * 520.0) * 0.5 + 0.5;
      float weft = sin(v_uv.y * 920.0) * 0.5 + 0.5;
      float paperNoise = hash12(floor(v_uv * vec2(360.0, 640.0)));
      float weave = ((warp * 0.5 + weft * 0.5) - 0.5) * 0.08 + (paperNoise - 0.5) * 0.06;
      col += weave;

      vec2 speckCell = floor(v_uv * vec2(160.0, 280.0));
      float speck = hash12(speckCell + 19.4);
      if (speck > 0.9935) {
        col = mix(col, vec3(0.92, 0.89, 0.84), 0.72);
      }

      float scratchLine = smoothstep(0.0014, 0.0, abs(v_uv.x - 0.24 - sin(v_uv.y * 9.0) * 0.008));
      col = mix(col, vec3(0.85, 0.82, 0.78), scratchLine * 0.18);

      float edgeDist = min(min(v_uv.x, 1.0 - v_uv.x), min(v_uv.y, 1.0 - v_uv.y));
      float wearNoise = hash12(floor(v_uv * vec2(90.0, 160.0))) * 0.025;
      float wornEdge = 1.0 - smoothstep(0.005, 0.045 + wearNoise, edgeDist);
      col = mix(col, vec3(0.84, 0.8, 0.73), wornEdge * 0.35);
    } else if (mode == 4.0) {
      // ARC Cassette CRT scanlines + phosphor subpixels
      float scan = sin(v_uv.y * 620.0) * 0.5 + 0.5;
      float subpix = sin(v_uv.x * 460.0) * 0.5 + 0.5;
      col *= 1.0 - (0.085 * scan + 0.03 * subpix);
    } else if (mode == 5.0) {
      // VHS scanlines + bottom tracking static snow
      float scan = sin(v_uv.y * 420.0 + u_time * 10.0) * 0.5 + 0.5;
      col *= 1.0 - (0.14 * scan);
      if (vhsTrackingBand > 0.01) {
        float snow = hash12(v_uv * vec2(320.0, 180.0) + fract(u_time * 40.0) * 90.0);
        col = mix(col, vec3(snow), vhsTrackingBand * 0.45);
      }
    } else if (mode == 2.0) {
      // Handycam MiniDV subtle interlace
      float interlace = sin(v_uv.y * 740.0 + u_time * 24.0) * 0.5 + 0.5;
      col *= 1.0 - 0.035 * interlace;
    }

    // 7. Animated organic film grain (over image AND text, kept clean on Retrospectiva pure black matte)
    if (u_grain > 0.005 && isPureBlackMatte < 0.5) {
      float n = hash12(v_uv * vec2(720.0, 1280.0) + fract(u_time * 24.0) * 100.0);
      float grain = (n - 0.5) * (0.24 * u_grain);
      col += grain;
    }

    // 8. Vignette (unifies brightness of edges across photo AND text)
    if (u_vignette > 0.01 && isPureBlackMatte < 0.5) {
      float vig = smoothstep(0.95, 0.28, dist);
      col *= mix(1.0, vig, u_vignette * 0.58);
    }

    // Brief warm film-burn flash on live splice cut
    if (u_spliceFlash > 0.01) {
      col += vec3(1.0, 0.55, 0.22) * u_spliceFlash * 0.55;
    }

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;

class RetroShaderRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl = canvas.getContext("webgl", {
      preserveDrawingBuffer: true,
      alpha: false,
      antialias: false,
    });

    if (!this.gl) {
      throw new Error("WebGL não suportado neste navegador.");
    }

    this._initProgram();
    this._initBuffers();
    this.mediaTex = this._createTexture(true);
    this.overlayTex = this._createTexture(true);
    this.lutTex = this._createLUTTexture(window.RetroLUTs.BUILTIN_STYLES[0].data);
  }

  _compile(type, source) {
    const gl = this.gl;
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader));
    }
    return shader;
  }

  _initProgram() {
    const gl = this.gl;
    const vs = this._compile(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = this._compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(prog));
    }
    gl.useProgram(prog);
    this.program = prog;

    this.uniforms = {
      u_media: gl.getUniformLocation(prog, "u_media"),
      u_overlay: gl.getUniformLocation(prog, "u_overlay"),
      u_lut: gl.getUniformLocation(prog, "u_lut"),
      u_time: gl.getUniformLocation(prog, "u_time"),
      u_styleMode: gl.getUniformLocation(prog, "u_styleMode"),
      u_lutIntensity: gl.getUniformLocation(prog, "u_lutIntensity"),
      u_grain: gl.getUniformLocation(prog, "u_grain"),
      u_chroma: gl.getUniformLocation(prog, "u_chroma"),
      u_glitch: gl.getUniformLocation(prog, "u_glitch"),
      u_vignette: gl.getUniformLocation(prog, "u_vignette"),
      u_mirror: gl.getUniformLocation(prog, "u_mirror"),
      u_zoom: gl.getUniformLocation(prog, "u_zoom"),
      u_pan: gl.getUniformLocation(prog, "u_pan"),
      u_bypass: gl.getUniformLocation(prog, "u_bypass"),
      u_spliceFlash: gl.getUniformLocation(prog, "u_spliceFlash"),
      u_mediaAspectScale: gl.getUniformLocation(prog, "u_mediaAspectScale"),
    };
  }

  _initBuffers() {
    const gl = this.gl;
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    const loc = gl.getAttribLocation(this.program, "a_pos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  }

  _createTexture(linear) {
    const gl = this.gl;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, linear ? gl.LINEAR : gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, linear ? gl.LINEAR : gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    return tex;
  }

  _createLUTTexture(data) {
    const tex = this._createTexture(true);
    this.updateLUTTexture(tex, data);
    return tex;
  }

  updateLUTTexture(tex, data) {
    const gl = this.gl;
    const size = window.RetroLUTs.LUT_SIZE;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      size * size,
      size,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      data
    );
  }

  setLUT(data) {
    this.updateLUTTexture(this.lutTex, data);
  }

  uploadMedia(source) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.mediaTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  }

  uploadOverlay(overlayCanvas) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.overlayTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, overlayCanvas);
  }

  render(params) {
    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.mediaTex);
    gl.uniform1i(this.uniforms.u_media, 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.overlayTex);
    gl.uniform1i(this.uniforms.u_overlay, 1);

    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.lutTex);
    gl.uniform1i(this.uniforms.u_lut, 2);

    gl.uniform1f(this.uniforms.u_time, params.time);
    gl.uniform1f(this.uniforms.u_styleMode, params.styleMode);
    gl.uniform1f(this.uniforms.u_lutIntensity, params.lutIntensity);
    gl.uniform1f(this.uniforms.u_grain, params.grain);
    gl.uniform1f(this.uniforms.u_chroma, params.chroma);
    gl.uniform1f(this.uniforms.u_glitch, params.glitch);
    gl.uniform1f(this.uniforms.u_vignette, params.vignette);
    gl.uniform1f(this.uniforms.u_mirror, params.mirror ? 1.0 : 0.0);
    gl.uniform1f(this.uniforms.u_zoom, params.zoom || 1.0);
    gl.uniform2f(this.uniforms.u_pan, params.panX || 0.0, params.panY || 0.0);
    gl.uniform1f(this.uniforms.u_bypass, params.bypass ? 1.0 : 0.0);
    gl.uniform1f(this.uniforms.u_spliceFlash, params.spliceFlash || 0.0);
    gl.uniform2f(this.uniforms.u_mediaAspectScale, params.scaleX, params.scaleY);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
}

window.RetroShaderRenderer = RetroShaderRenderer;
