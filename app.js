/**
 * ARC // 79 Retro Film Cam — App Controller
 */

(function () {
  const CANVAS_W = 720;
  const CANVAS_H = 1280;

  const glCanvas = document.getElementById("glCanvas");
  glCanvas.width = CANVAS_W;
  glCanvas.height = CANVAS_H;

  const overlayCanvas = document.createElement("canvas");
  overlayCanvas.width = CANVAS_W;
  overlayCanvas.height = CANVAS_H;
  const ovCtx = overlayCanvas.getContext("2d");

  const renderer = new window.RetroShaderRenderer(glCanvas);
  const audioEngine = new window.RetroAudioEngine();
  const styleLibrary = [...window.RetroLUTs.BUILTIN_STYLES];

  // DOM refs
  const igShell = document.getElementById("igShell");
  const sourceVideo = document.getElementById("sourceVideo");
  const emptyState = document.getElementById("emptyState");
  const btnStartCam = document.getElementById("btnStartCam");
  const btnInstallApp = document.getElementById("btnInstallApp");
  const btnCompareOrig = document.getElementById("btnCompareOrig");
  const btnFlipCam = document.getElementById("btnFlipCam");
  const btnBackToCam = document.getElementById("btnBackToCam");
  const btnRetakePhoto = document.getElementById("btnRetakePhoto");
  const btnQuickCaption = document.getElementById("btnQuickCaption");
  const mediaInput = document.getElementById("mediaInput");
  const mediaInputEmpty = document.getElementById("mediaInputEmpty");
  const cubeInput = document.getElementById("cubeInput");
  const cubeStatus = document.getElementById("cubeStatus");
  const activeStyleBadge = document.getElementById("activeStyleBadge");
  const camCaptureArea = document.getElementById("camCaptureArea");
  const shutterFlash = document.getElementById("shutterFlash");
  const exportProgress = document.getElementById("exportProgress");
  const exportProgressText = document.getElementById("exportProgressText");

  const videoBar = document.getElementById("videoBar");
  const btnPlayPause = document.getElementById("btnPlayPause");
  const videoSeek = document.getElementById("videoSeek");
  const btnMuteVideo = document.getElementById("btnMuteVideo");

  const btnMainShutter = document.getElementById("btnMainShutter");
  const modePhotoBtn = document.getElementById("modePhotoBtn");
  const modeVideoBtn = document.getElementById("modeVideoBtn");
  const btnFilmSplice = document.getElementById("btnFilmSplice");
  const btnTestSplice = document.getElementById("btnTestSplice");
  const recordingBadge = document.getElementById("recordingBadge");
  const recTimer = document.getElementById("recTimer");

  const btnShareExport = document.getElementById("btnShareExport");
  const btnDownloadExport = document.getElementById("btnDownloadExport");

  const mediaZoom = document.getElementById("mediaZoom");
  const mediaPanX = document.getElementById("mediaPanX");
  const mediaPanY = document.getElementById("mediaPanY");
  const valZoom = document.getElementById("valZoom");
  const btnResetZoom = document.getElementById("btnResetZoom");

  const ambientAudioSelect = document.getElementById("ambientAudioSelect");
  const ambientVolume = document.getElementById("ambientVolume");
  const toggleUiSfx = document.getElementById("toggleUiSfx");

  const filterGrid = document.getElementById("filterGrid");
  const editorFilterGrid = document.getElementById("editorFilterGrid");
  const lutIntensityInput = document.getElementById("lutIntensity");

  const fxGrain = document.getElementById("fxGrain");
  const fxChroma = document.getElementById("fxChroma");
  const fxGlitch = document.getElementById("fxGlitch");
  const fxVignette = document.getElementById("fxVignette");

  const subtitleInput = document.getElementById("subtitleInput");
  const subtitleFont = document.getElementById("subtitleFont");
  const textShadowStyle = document.getElementById("textShadowStyle");
  const subtitleSize = document.getElementById("subtitleSize");
  const valTextSize = document.getElementById("valTextSize");
  const textTracking = document.getElementById("textTracking");
  const textRotation = document.getElementById("textRotation");
  const valTextRot = document.getElementById("valTextRot");
  const dragOverlay = document.getElementById("dragOverlay");
  const dragBox = document.getElementById("dragBox");
  const centerGuide = document.getElementById("centerGuide");
  const textLayerPills = document.getElementById("textLayerPills");
  const btnAddText = document.getElementById("btnAddText");
  const btnDeleteText = document.getElementById("btnDeleteText");
  const btnCenterText = document.getElementById("btnCenterText");
  const textColorPicker = document.getElementById("textColorPicker");
  const colorDots = document.querySelectorAll(".color-dot");
  const toggleDateStamp = document.getElementById("toggleDateStamp");
  const toggleHud = document.getElementById("toggleHud");
  const toggleCrosshair = document.getElementById("toggleCrosshair");

  // State
  let mode = "none"; // "camera" | "image" | "video"
  let screen = "camera"; // "camera" | "editor"
  let facingMode = "environment";
  let videoMirrored = false;
  let activeStream = null;
  let loadedImage = null;
  let currentObjectUrl = null;
  let overlayDirty = true;
  let mediaRecorder = null;
  let recordedChunks = [];
  let recordStartTime = 0;
  let recordInterval = null;
  let isExportingVideo = false;
  let bypassFilter = false;
  let spliceFlash = 0;
  let galleryVideoMuted = false;
  let lastFrameTime = performance.now();

  function setScreen(nextScreen) {
    screen = nextScreen;
    if (igShell) igShell.dataset.screen = nextScreen;
    closeAllSheets();
    updateQuickCaptionVisibility();
    overlayDirty = true;
  }

  function updateQuickCaptionVisibility() {
    if (!btnQuickCaption) return;
    const hasAnyText = textLayers.some((l) => l.text.trim().length > 0);
    btnQuickCaption.hidden = screen !== "editor" || hasAnyText;
  }

  let activeStyleIdx = 0;

  function applyStyleDefaults(style) {
    if (!style.defaults) return;
    fxGrain.value = style.defaults.grain;
    fxChroma.value = style.defaults.chroma;
    fxGlitch.value = style.defaults.glitch;
    fxVignette.value = style.defaults.vignette;
    [fxGrain, fxChroma, fxGlitch, fxVignette].forEach((el) =>
      el.dispatchEvent(new Event("input"))
    );
  }

  const STYLE_BADGES = {
    super8_reel: { code: "S8", short: "Super 8" },
    retrospectiva_lofi: { code: "LO", short: "Lo-Fi" },
    handycam_y2k: { code: "DV", short: "Y2K DV" },
    vinil_postal_70: { code: "70", short: "Vinil '70" },
    arc_cassette_79: { code: "79", short: "ARC 79" },
    vhs_tape_89: { code: "VH", short: "VHS '89" },
    kodak_35mm: { code: "35", short: "Kodak" },
  };

  // Populate Instagram-Style Circular Filter Carousels (Screen 1 Camera + Screen 2 Editor)
  function populateCarousel(container) {
    if (!container) return;
    container.innerHTML = "";
    styleLibrary.forEach((style, idx) => {
      const badge = STYLE_BADGES[style.id] || {
        code: style.name.slice(0, 2).toUpperCase(),
        short: style.name,
      };
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `filter-bubble${idx === activeStyleIdx ? " active" : ""}`;
      btn.innerHTML = `
        <span class="bubble-ring">
          <span class="bubble-swatch" style="background: ${style.swatch || "#888"}">${badge.code}</span>
        </span>
        <span class="bubble-label">${badge.short}</span>
      `;
      btn.addEventListener("click", () => {
        activeStyleIdx = idx;
        renderer.setLUT(styleLibrary[idx].data);
        applyStyleDefaults(styleLibrary[idx]);
        audioEngine.playTapeClunk();
        if (activeStyleBadge) activeStyleBadge.textContent = styleLibrary[idx].name;
        overlayDirty = true;
        renderFilterGrid();
        const activeBtn = container.querySelector(".filter-bubble.active");
        if (activeBtn) {
          activeBtn.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
        }
      });
      container.appendChild(btn);
    });
  }

  function renderFilterGrid() {
    populateCarousel(filterGrid);
    populateCarousel(editorFilterGrid);
    if (activeStyleBadge && styleLibrary[activeStyleIdx]) {
      activeStyleBadge.textContent = styleLibrary[activeStyleIdx].name;
    }
  }

  renderer.setLUT(styleLibrary[activeStyleIdx].data);
  applyStyleDefaults(styleLibrary[activeStyleIdx]);
  renderFilterGrid();

  // Translucent Sliding Bottom Sheets (Instagram Tools)
  const toolTriggers = document.querySelectorAll(".tool-trigger[data-sheet]");
  const allSheets = document.querySelectorAll(".bottom-sheet");
  let activeSheetName = null;

  function closeAllSheets() {
    activeSheetName = null;
    allSheets.forEach((s) => (s.hidden = true));
    toolTriggers.forEach((b) => b.classList.remove("active-tool"));
    if (camCaptureArea) camCaptureArea.classList.remove("sheet-open");
  }

  function openSheet(name) {
    if (activeSheetName === name) {
      closeAllSheets();
      return;
    }
    closeAllSheets();
    const target = document.getElementById(`sheet-${name}`);
    if (!target) return;
    activeSheetName = name;
    target.hidden = false;
    toolTriggers.forEach((b) => b.classList.toggle("active-tool", b.dataset.sheet === name));
    if (camCaptureArea) camCaptureArea.classList.add("sheet-open");
  }

  toolTriggers.forEach((btn) => {
    btn.addEventListener("click", () => openSheet(btn.dataset.sheet));
  });

  document.querySelectorAll("[data-close-sheet]").forEach((btn) => {
    btn.addEventListener("click", closeAllSheets);
  });

  if (btnQuickCaption) {
    btnQuickCaption.addEventListener("click", () => {
      openSheet("text");
      setTimeout(() => subtitleInput.focus(), 120);
    });
  }

  // Slider value labels
  function bindSlider(input, labelId) {
    const label = document.getElementById(labelId);
    const update = () => {
      if (label) label.textContent = `${input.value}%`;
    };
    input.addEventListener("input", update);
    update();
  }

  bindSlider(lutIntensityInput, "valLutIntensity");
  bindSlider(fxGrain, "valGrain");
  bindSlider(fxChroma, "valChroma");
  bindSlider(fxGlitch, "valGlitch");
  bindSlider(fxVignette, "valVignette");
  bindSlider(ambientVolume, "valAudioVol");

  // Zoom & Pan controls
  mediaZoom.addEventListener("input", () => {
    valZoom.textContent = `${(Number(mediaZoom.value) / 100).toFixed(1)}x`;
  });

  btnResetZoom.addEventListener("click", () => {
    mediaZoom.value = "100";
    mediaPanX.value = "0";
    mediaPanY.value = "0";
    valZoom.textContent = "1.0x";
  });

  // Hold-to-compare Original
  function setBypass(state) {
    bypassFilter = state;
    btnCompareOrig.classList.toggle("holding", state);
  }
  btnCompareOrig.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    setBypass(true);
  });
  ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => {
    btnCompareOrig.addEventListener(ev, () => setBypass(false));
  });

  // Vintage Audio controls & live Film Splice Cut
  ambientAudioSelect.addEventListener("change", () => {
    audioEngine.setAmbientMode(ambientAudioSelect.value);
  });

  ambientVolume.addEventListener("input", () => {
    audioEngine.setAmbientVolume(Number(ambientVolume.value) / 100);
  });

  toggleUiSfx.addEventListener("change", () => {
    audioEngine.uiSfxEnabled = toggleUiSfx.checked;
  });

  function triggerFilmSplice() {
    audioEngine.playFilmSplice();
    spliceFlash = 1.0;
  }

  btnFilmSplice.addEventListener("click", triggerFilmSplice);
  btnTestSplice.addEventListener("click", triggerFilmSplice);

  // .cube import
  cubeInput.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = window.RetroLUTs.parseCubeLUT(text, file.name.replace(/\.cube$/i, ""));
      styleLibrary.push(parsed);
      activeStyleIdx = styleLibrary.length - 1;
      renderer.setLUT(parsed.data);
      applyStyleDefaults(parsed);
      overlayDirty = true;
      renderFilterGrid();
      cubeStatus.textContent = `Carregada: ${parsed.name}`;
    } catch (err) {
      alert(err.message || "Não foi possível ler o arquivo .cube.");
    }
    cubeInput.value = "";
  });

  // Quick FX Presets
  const FX_PRESETS = {
    kodak: { grain: 24, chroma: 14, glitch: 0, vignette: 32 },
    arc: { grain: 35, chroma: 32, glitch: 18, vignette: 42 },
    vhs: { grain: 48, chroma: 62, glitch: 58, vignette: 50 },
    raw: { grain: 0, chroma: 0, glitch: 0, vignette: 0 },
  };

  document.querySelectorAll(".chip[data-preset]").forEach((chip) => {
    chip.addEventListener("click", () => {
      const p = FX_PRESETS[chip.dataset.preset];
      if (!p) return;
      fxGrain.value = p.grain;
      fxChroma.value = p.chroma;
      fxGlitch.value = p.glitch;
      fxVignette.value = p.vignette;
      [fxGrain, fxChroma, fxGlitch, fxVignette].forEach((el) =>
        el.dispatchEvent(new Event("input"))
      );
    });
  });

  // Multi-layer retro typography state
  const FONT_DEFS = {
    typewriter: { family: '"Special Elite", "Courier New", monospace', weight: "400", style: "normal", scaleX: 1.0 },
    cooper70: { family: '"Ultra", Georgia, serif', weight: "400", style: "normal", scaleX: 0.92 },
    nouvelle: { family: '"Cormorant Garamond", Georgia, serif', weight: "700", style: "italic", scaleX: 1.0 },
    handwritten: { family: '"Caveat", cursive', weight: "700", style: "normal", scaleX: 1.0 },
    scifi_arc: { family: '"Michroma", sans-serif', weight: "400", style: "normal", scaleX: 0.94 },
    groovy70: { family: '"Fraunces", Georgia, serif', weight: "900", style: "normal", scaleX: 0.94 },
    retro80: { family: '"Playfair Display", Georgia, serif', weight: "900", style: "normal", scaleX: 0.78 },
    maak70: { family: '"Chicle", cursive', weight: "400", style: "normal", scaleX: 0.86 },
    santa70: { family: '"Abril Fatface", Georgia, serif', weight: "400", style: "normal", scaleX: 0.94 },
    swash70: { family: '"Berkshire Swash", cursive', weight: "400", style: "normal", scaleX: 0.96 },
    cinema: { family: '"Archivo Narrow", Arial, sans-serif', weight: "700", style: "normal", scaleX: 1.0 },
    vhs: { family: '"VT323", monospace', weight: "400", style: "normal", scaleX: 1.0 },
    mono: { family: '"IBM Plex Mono", monospace', weight: "600", style: "normal", scaleX: 1.0 },
  };

  let textLayers = [
    {
      id: 1,
      text: "",
      font: "cinema",
      size: 40,
      color: "#f1ead8", // Branco da Época (Off-White)
      shadow: "soft",
      tracking: 0,
      rotation: 0,
      x: CANVAS_W / 2,
      y: CANVAS_H - 170,
      bounds: null,
    },
  ];
  let activeLayerIdx = 0;
  let nextLayerId = 2;

  function getActiveLayer() {
    return textLayers[activeLayerIdx] || textLayers[0];
  }

  function renderLayerPills() {
    textLayerPills.innerHTML = "";
    textLayers.forEach((layer, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `layer-pill${idx === activeLayerIdx ? " active" : ""}`;
      const preview = layer.text.trim().slice(0, 10);
      btn.textContent = preview ? `${idx + 1}: ${preview}` : `Texto ${idx + 1}`;
      btn.addEventListener("click", () => {
        activeLayerIdx = idx;
        syncTextControlsFromLayer();
      });
      textLayerPills.appendChild(btn);
    });
    btnDeleteText.disabled = textLayers.length <= 1;
  }

  function syncTextControlsFromLayer() {
    const layer = getActiveLayer();
    if (!layer) return;
    subtitleInput.value = layer.text;
    subtitleFont.value = layer.font;
    textShadowStyle.value = layer.shadow;
    subtitleSize.value = String(layer.size);
    valTextSize.textContent = String(layer.size);
    textTracking.value = String(layer.tracking);
    textRotation.value = String(layer.rotation || 0);
    valTextRot.textContent = `${layer.rotation || 0}°`;
    textColorPicker.value = layer.color;

    colorDots.forEach((dot) => {
      dot.classList.toggle("active", dot.dataset.color.toLowerCase() === layer.color.toLowerCase());
    });
    renderLayerPills();
  }

  btnAddText.addEventListener("click", () => {
    const count = textLayers.length;
    // Alternate default style so mixing a 70s title + small camera caption is instant
    const isEven = count % 2 === 1;
    const newLayer = {
      id: nextLayerId++,
      text: isEven ? "Magical Night" : "CALIFORNIA",
      font: isEven ? "groovy70" : "cinema",
      size: isEven ? 70 : 26,
      color: isEven ? "#f1ead8" : "#ffd43b",
      shadow: "soft",
      tracking: isEven ? -1 : 5,
      rotation: 0,
      x: CANVAS_W / 2,
      y: isEven ? CANVAS_H * 0.46 : CANVAS_H * 0.36,
      bounds: null,
    };
    textLayers.push(newLayer);
    activeLayerIdx = textLayers.length - 1;
    syncTextControlsFromLayer();
    updateQuickCaptionVisibility();
    overlayDirty = true;
  });

  btnDeleteText.addEventListener("click", () => {
    if (textLayers.length <= 1) return;
    textLayers.splice(activeLayerIdx, 1);
    activeLayerIdx = Math.max(0, activeLayerIdx - 1);
    syncTextControlsFromLayer();
    updateQuickCaptionVisibility();
    overlayDirty = true;
  });

  btnCenterText.addEventListener("click", () => {
    const layer = getActiveLayer();
    if (!layer) return;
    layer.x = CANVAS_W / 2;
    overlayDirty = true;
  });

  subtitleInput.addEventListener("input", () => {
    const layer = getActiveLayer();
    if (!layer) return;
    layer.text = subtitleInput.value;
    renderLayerPills();
    updateQuickCaptionVisibility();
    overlayDirty = true;
  });

  subtitleFont.addEventListener("change", () => {
    const layer = getActiveLayer();
    if (!layer) return;
    layer.font = subtitleFont.value;
    overlayDirty = true;
  });

  textShadowStyle.addEventListener("change", () => {
    const layer = getActiveLayer();
    if (!layer) return;
    layer.shadow = textShadowStyle.value;
    overlayDirty = true;
  });

  subtitleSize.addEventListener("input", () => {
    const layer = getActiveLayer();
    if (!layer) return;
    layer.size = Number(subtitleSize.value);
    valTextSize.textContent = String(layer.size);
    overlayDirty = true;
  });

  textTracking.addEventListener("input", () => {
    const layer = getActiveLayer();
    if (!layer) return;
    layer.tracking = Number(textTracking.value);
    overlayDirty = true;
  });

  textRotation.addEventListener("input", () => {
    const layer = getActiveLayer();
    if (!layer) return;
    layer.rotation = Number(textRotation.value);
    valTextRot.textContent = `${layer.rotation}°`;
    overlayDirty = true;
  });

  colorDots.forEach((dot) => {
    dot.addEventListener("click", () => {
      const layer = getActiveLayer();
      if (!layer) return;
      layer.color = dot.dataset.color;
      syncTextControlsFromLayer();
      overlayDirty = true;
    });
  });

  textColorPicker.addEventListener("input", () => {
    const layer = getActiveLayer();
    if (!layer) return;
    layer.color = textColorPicker.value;
    syncTextControlsFromLayer();
    overlayDirty = true;
  });

  // HUD / Date / Crosshair triggers
  [toggleDateStamp, toggleHud, toggleCrosshair].forEach((el) => {
    el.addEventListener("change", () => {
      overlayDirty = true;
    });
  });

  syncTextControlsFromLayer();

  // Redraw when Google Fonts finish loading
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      overlayDirty = true;
    });
    document.fonts.addEventListener("loadingdone", () => {
      overlayDirty = true;
    });
  }

  // Drag-to-reposition text layers directly on canvas (mouse + touch)
  let draggingLayer = null;
  let dragOffsetX = 0;
  let dragOffsetY = 0;

  function clientToCanvas(e) {
    const rect = glCanvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_H,
    };
  }

  function updateDragGuideUI(layer, snappedCenter) {
    if (!layer || !layer.bounds) {
      dragOverlay.hidden = true;
      return;
    }
    const b = layer.bounds;
    dragOverlay.hidden = false;
    centerGuide.hidden = !snappedCenter;
    dragBox.style.left = `${(b.x1 / CANVAS_W) * 100}%`;
    dragBox.style.top = `${(b.y1 / CANVAS_H) * 100}%`;
    dragBox.style.width = `${((b.x2 - b.x1) / CANVAS_W) * 100}%`;
    dragBox.style.height = `${((b.y2 - b.y1) / CANVAS_H) * 100}%`;
  }

  glCanvas.addEventListener("pointerdown", (e) => {
    const pt = clientToCanvas(e);
    let targetIdx = -1;

    // 1. Hit test visible text layers from top down
    for (let i = textLayers.length - 1; i >= 0; i--) {
      const b = textLayers[i].bounds;
      if (b && pt.x >= b.x1 && pt.x <= b.x2 && pt.y >= b.y1 && pt.y <= b.y2) {
        targetIdx = i;
        break;
      }
    }

    // 2. Fallback: allow dragging the active layer from anywhere on the canvas
    if (targetIdx === -1) {
      const active = getActiveLayer();
      if (active && active.text.trim()) {
        targetIdx = activeLayerIdx;
      }
    }

    if (targetIdx === -1) return;

    activeLayerIdx = targetIdx;
    draggingLayer = textLayers[targetIdx];
    dragOffsetX = pt.x - draggingLayer.x;
    dragOffsetY = pt.y - draggingLayer.y;
    glCanvas.setPointerCapture(e.pointerId);
    glCanvas.classList.add("dragging");
    syncTextControlsFromLayer();
    updateDragGuideUI(draggingLayer, Math.abs(draggingLayer.x - CANVAS_W / 2) < 1);
  });

  glCanvas.addEventListener("pointermove", (e) => {
    if (!draggingLayer) return;
    const pt = clientToCanvas(e);
    let nextX = Math.max(30, Math.min(CANVAS_W - 30, pt.x - dragOffsetX));
    const nextY = Math.max(40, Math.min(CANVAS_H - 35, pt.y - dragOffsetY));

    // Soft magnetic snap to horizontal center
    const snappedCenter = Math.abs(nextX - CANVAS_W / 2) <= 12;
    if (snappedCenter) nextX = CANVAS_W / 2;

    const dx = nextX - draggingLayer.x;
    const dy = nextY - draggingLayer.y;
    draggingLayer.x = nextX;
    draggingLayer.y = nextY;
    if (draggingLayer.bounds) {
      draggingLayer.bounds.x1 += dx;
      draggingLayer.bounds.x2 += dx;
      draggingLayer.bounds.y1 += dy;
      draggingLayer.bounds.y2 += dy;
    }

    updateDragGuideUI(draggingLayer, snappedCenter);
    overlayDirty = true;
  });

  function endDrag(e) {
    if (!draggingLayer) return;
    draggingLayer = null;
    dragOverlay.hidden = true;
    centerGuide.hidden = true;
    glCanvas.classList.remove("dragging");
    if (e && glCanvas.hasPointerCapture(e.pointerId)) {
      glCanvas.releasePointerCapture(e.pointerId);
    }
  }

  glCanvas.addEventListener("pointerup", endDrag);
  glCanvas.addEventListener("pointercancel", endDrag);

  // Draw 2D Overlay (Style-Specific HUD + Date Stamp + Retro Yellow Subtitle)
  function drawOverlay() {
    ovCtx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    const activeStyle = styleLibrary[activeStyleIdx];
    const hudStyle = activeStyle?.hudStyle || "arc";
    const isRec = mediaRecorder && mediaRecorder.state === "recording";

    // 1. Style-specific Camera / Media HUD
    if (toggleHud.checked && hudStyle !== "none" && hudStyle !== "minimal") {
      ovCtx.save();
      const pad = 34;

      if (hudStyle === "arc" || hudStyle === "kodak") {
        const len = 34;
        ovCtx.strokeStyle = "rgba(240, 224, 195, 0.56)";
        ovCtx.lineWidth = 2.5;
        const corners = [
          [pad, pad, 1, 1],
          [CANVAS_W - pad, pad, -1, 1],
          [pad, CANVAS_H - pad, 1, -1],
          [CANVAS_W - pad, CANVAS_H - pad, -1, -1],
        ];
        corners.forEach(([x, y, dx, dy]) => {
          ovCtx.beginPath();
          ovCtx.moveTo(x, y + dy * len);
          ovCtx.lineTo(x, y);
          ovCtx.lineTo(x + dx * len, y);
          ovCtx.stroke();
        });

        ovCtx.font = '600 18px "IBM Plex Mono", monospace';
        ovCtx.fillStyle = "rgba(240, 224, 195, 0.72)";
        ovCtx.textAlign = "left";
        ovCtx.fillText(hudStyle === "kodak" ? "KODAK 35MM" : "ARC // 79", pad + 10, pad + 32);

        ovCtx.textAlign = "right";
        ovCtx.fillText(
          hudStyle === "kodak" ? "EXP 24A  ISO 400" : "ISO 400  1/60  F2.8",
          CANVAS_W - pad - 10,
          pad + 32
        );

        ovCtx.textAlign = "left";
        ovCtx.fillStyle = isRec ? "#ff4d3d" : "rgba(240, 168, 48, 0.85)";
        ovCtx.fillText(isRec ? "● REC" : "● STBY", pad + 10, pad + 58);
      } else if (hudStyle === "minidv") {
        // Authentic Y2K Sony Handycam MiniDV OSD
        ovCtx.font = '400 30px "VT323", monospace';
        ovCtx.shadowColor = "rgba(0,0,0,0.85)";
        ovCtx.shadowBlur = 4;

        ovCtx.textAlign = "left";
        ovCtx.fillStyle = isRec ? "#ff4040" : "#e8f0f8";
        ovCtx.fillText(isRec ? "● REC" : "STBY", 42, 62);

        ovCtx.fillStyle = "#e8f0f8";
        ovCtx.fillText("SP  MINI DV", 42, 92);

        // Battery icon top-right
        const bx = CANVAS_W - 92;
        const by = 40;
        ovCtx.strokeStyle = "#e8f0f8";
        ovCtx.lineWidth = 2.5;
        ovCtx.strokeRect(bx, by, 44, 22);
        ovCtx.fillRect(bx + 44, by + 6, 5, 10);
        ovCtx.fillStyle = "#8ce99a";
        ovCtx.fillRect(bx + 4, by + 4, 28, 14);

        ovCtx.fillStyle = "#e8f0f8";
        ovCtx.textAlign = "right";
        ovCtx.fillText("60min", CANVAS_W - 42, 92);

        ovCtx.textAlign = "left";
        ovCtx.fillText("0:04:18:12", 42, CANVAS_H - 58);
      } else if (hudStyle === "vhs") {
        // Classic VHS 1989 Camcorder OSD
        ovCtx.font = '400 38px "VT323", monospace';
        ovCtx.shadowColor = "rgba(0,0,0,0.9)";
        ovCtx.shadowBlur = 3;
        ovCtx.fillStyle = "#f1f3f5";

        ovCtx.textAlign = "left";
        ovCtx.fillText(isRec ? "REC ●" : "PLAY ►", 44, 68);

        ovCtx.textAlign = "right";
        ovCtx.fillText("SP // VHS", CANVAS_W - 44, 68);

        ovCtx.font = '400 30px "VT323", monospace';
        ovCtx.textAlign = "left";
        ovCtx.fillText("SLP  CH-03", 44, CANVAS_H - 58);
      } else if (hudStyle === "super8") {
        // Subtle 8mm edge print code
        ovCtx.font = '600 15px "IBM Plex Mono", monospace';
        ovCtx.fillStyle = "rgba(232, 198, 140, 0.52)";
        ovCtx.textAlign = "right";
        ovCtx.fillText("KODACHROME 40 // SUPER 8", CANVAS_W - 44, 52);
      }

      ovCtx.restore();
    }

    // 1b. Optional center manual focus crosshair
    if (toggleCrosshair.checked) {
      ovCtx.save();
      const cx = CANVAS_W / 2;
      const cy = CANVAS_H / 2;
      ovCtx.strokeStyle = "rgba(240, 224, 195, 0.35)";
      ovCtx.lineWidth = 1.5;
      ovCtx.beginPath();
      ovCtx.arc(cx, cy, 42, 0, Math.PI * 2);
      ovCtx.stroke();

      ovCtx.beginPath();
      ovCtx.moveTo(cx - 58, cy);
      ovCtx.lineTo(cx - 24, cy);
      ovCtx.moveTo(cx + 24, cy);
      ovCtx.lineTo(cx + 58, cy);
      ovCtx.moveTo(cx, cy - 58);
      ovCtx.lineTo(cx, cy - 24);
      ovCtx.moveTo(cx, cy + 24);
      ovCtx.lineTo(cx, cy + 58);
      ovCtx.stroke();
      ovCtx.restore();
    }

    // 2. Kodak 90s Date Stamp
    if (toggleDateStamp.checked) {
      ovCtx.save();
      const now = new Date();
      const yy = String(now.getFullYear()).slice(-2);
      const mm = String(now.getMonth() + 1).padStart(2, "0");
      const dd = String(now.getDate()).padStart(2, "0");
      const stamp = `'${yy} ${mm} ${dd}`;

      ovCtx.font = '400 32px "VT323", monospace';
      ovCtx.textAlign = "right";
      ovCtx.shadowColor = "rgba(255, 80, 10, 0.75)";
      ovCtx.shadowBlur = 8;
      ovCtx.fillStyle = "#ff6d1f";
      ovCtx.fillText(stamp, CANVAS_W - 44, CANVAS_H - 58);
      ovCtx.restore();
    }

    // 3. Multi-Layer Retro Typography (draggable, mixable fonts, vintage colors & 3D shadows)
    function measureTracked(text, tracking) {
      if (!tracking) return ovCtx.measureText(text).width;
      let w = 0;
      for (let i = 0; i < text.length; i++) {
        w += ovCtx.measureText(text[i]).width + (i < text.length - 1 ? tracking : 0);
      }
      return w;
    }

    function drawTrackedText(text, x, y, tracking, isStroke) {
      if (!tracking) {
        if (isStroke) ovCtx.strokeText(text, x, y);
        else ovCtx.fillText(text, x, y);
        return;
      }
      const totalW = measureTracked(text, tracking);
      let cursor = x - totalW / 2;
      const prevAlign = ovCtx.textAlign;
      ovCtx.textAlign = "left";
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (isStroke) ovCtx.strokeText(ch, cursor, y);
        else ovCtx.fillText(ch, cursor, y);
        cursor += ovCtx.measureText(ch).width + tracking;
      }
      ovCtx.textAlign = prevAlign;
    }

    textLayers.forEach((layer) => {
      const rawText = layer.text.trim();
      if (!rawText) {
        layer.bounds = null;
        return;
      }

      ovCtx.save();
      const fDef = FONT_DEFS[layer.font] || FONT_DEFS.cinema;
      const size = layer.size || 40;
      const tracking = layer.tracking || 0;
      const scaleX = fDef.scaleX || 1.0;

      ovCtx.font = `${fDef.style || "normal"} ${fDef.weight} ${size}px ${fDef.family}`;
      ovCtx.textAlign = "center";
      ovCtx.textBaseline = "middle";

      // Wrap per manual newline + max width
      const maxWidth = (CANVAS_W - 88) / scaleX;
      const paragraphs = rawText.split(/\r?\n/);
      const lines = [];

      paragraphs.forEach((para) => {
        const words = para.split(/\s+/).filter(Boolean);
        if (!words.length) {
          lines.push("");
          return;
        }
        let current = "";
        for (const w of words) {
          const test = current ? `${current} ${w}` : w;
          if (measureTracked(test, tracking) > maxWidth && current) {
            lines.push(current);
            current = w;
          } else {
            current = test;
          }
        }
        if (current) lines.push(current);
      });

      const lineHeight = size * 1.08;
      const totalHeight = lines.length * lineHeight;
      let maxLineW = 0;
      lines.forEach((ln) => {
        maxLineW = Math.max(maxLineW, measureTracked(ln, tracking) * scaleX);
      });

      // Cache generous hit-box for smooth touch/mouse dragging
      const padHit = 36;
      layer.bounds = {
        x1: layer.x - maxLineW / 2 - padHit,
        x2: layer.x + maxLineW / 2 + padHit,
        y1: layer.y - totalHeight / 2 - padHit,
        y2: layer.y + totalHeight / 2 + padHit,
      };

      ovCtx.translate(layer.x, layer.y);
      if (layer.rotation) {
        ovCtx.rotate((layer.rotation * Math.PI) / 180);
      }
      ovCtx.scale(scaleX, 1);

      lines.forEach((line, i) => {
        const ly = (i - (lines.length - 1) / 2) * lineHeight;

        if (layer.shadow === "retro80_3d") {
          // Layered 80s purple/magenta 3D extruded shadow (like "Best Fonts for That 80s Look")
          const steps = Math.max(5, Math.round(size * 0.14));
          for (let s = steps; s >= 1; s--) {
            ovCtx.fillStyle = s > steps * 0.5 ? "#5a1d68" : "#9c339c";
            drawTrackedText(line, s * 1.15, ly + s * 1.25, tracking, false);
          }
          ovCtx.strokeStyle = "#4b1652";
          ovCtx.lineWidth = Math.max(2, size * 0.05);
          ovCtx.lineJoin = "round";
          drawTrackedText(line, 0, ly, tracking, true);
        } else if (layer.shadow === "warm70_3d") {
          // Layered 70s warm orange/rust shadow (like "Magical Night" / "Santa Monica")
          const steps = Math.max(3, Math.round(size * 0.08));
          for (let s = steps; s >= 1; s--) {
            ovCtx.fillStyle = s > steps * 0.5 ? "#7a2515" : "#d95b26";
            drawTrackedText(line, s * 1.0, ly + s * 1.1, tracking, false);
          }
        } else if (layer.shadow === "classic") {
          // Classic movie subtitle: subtle analog black outline + soft-hard shadow
          ovCtx.fillStyle = "rgba(12, 10, 8, 0.85)";
          drawTrackedText(line, 2.5, ly + 2.5, tracking, false);
          ovCtx.strokeStyle = "rgba(12, 10, 8, 0.88)";
          ovCtx.lineWidth = Math.max(3, size * 0.095);
          ovCtx.lineJoin = "round";
          drawTrackedText(line, 0, ly, tracking, true);
        } else if (layer.shadow === "soft") {
          ovCtx.shadowColor = "rgba(10, 8, 6, 0.65)";
          ovCtx.shadowBlur = Math.max(9, size * 0.24);
          ovCtx.shadowOffsetX = 0;
          ovCtx.shadowOffsetY = 2;
        }

        // Main vintage text fill
        ovCtx.fillStyle = layer.color || "#f1ead8";
        drawTrackedText(line, 0, ly, tracking, false);
      });

      ovCtx.restore();
    });

    renderer.uploadOverlay(overlayCanvas);
    overlayDirty = false;
  }

  // Camera management (Screen 1)
  function stopStream() {
    if (activeStream) {
      activeStream.getTracks().forEach((t) => t.stop());
      activeStream = null;
    }
  }

  function revokeCurrentUrl() {
    if (currentObjectUrl) {
      URL.revokeObjectURL(currentObjectUrl);
      currentObjectUrl = null;
    }
  }

  async function startCamera() {
    stopStream();
    revokeCurrentUrl();
    loadedImage = null;
    videoMirrored = false;
    videoBar.hidden = true;
    setScreen("camera");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode,
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: true,
      });
      activeStream = stream;
      sourceVideo.src = "";
      sourceVideo.srcObject = stream;
      sourceVideo.muted = true;
      sourceVideo.loop = false;
      audioEngine.setVideoGain(true);
      audioEngine.attachMicStream(stream);
      await sourceVideo.play();
      mode = "camera";
      emptyState.hidden = true;
    } catch (err) {
      // Fallback without audio if mic permission was denied
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode },
          audio: false,
        });
        activeStream = stream;
        sourceVideo.src = "";
        sourceVideo.srcObject = stream;
        sourceVideo.muted = true;
        await sourceVideo.play();
        mode = "camera";
        emptyState.hidden = true;
      } catch (err2) {
        mode = "none";
        emptyState.hidden = false;
      }
    }
  }

  btnStartCam.addEventListener("click", startCamera);
  btnBackToCam.addEventListener("click", startCamera);
  if (btnRetakePhoto) btnRetakePhoto.addEventListener("click", startCamera);

  btnFlipCam.addEventListener("click", () => {
    facingMode = facingMode === "environment" ? "user" : "environment";
    if (mode === "camera") startCamera();
  });

  // Load Video Blob/URL into Screen 2 Editor
  function openVideoInEditor(url, mirrored = false) {
    stopStream();
    revokeCurrentUrl();
    currentObjectUrl = url;
    loadedImage = null;
    videoMirrored = mirrored;
    audioEngine.detachMicStream();
    sourceVideo.srcObject = null;
    sourceVideo.src = url;
    sourceVideo.loop = true;
    sourceVideo.muted = false;
    galleryVideoMuted = false;
    audioEngine.attachVideoElement(sourceVideo);
    audioEngine.setVideoGain(false);
    sourceVideo.play().catch(() => {});
    mode = "video";
    emptyState.hidden = true;
    videoBar.hidden = false;
    btnPlayPause.textContent = "❚❚";
    btnMuteVideo.textContent = "🔊";
    setScreen("editor");
  }

  // Upload Photo or Video -> Opens directly in Screen 2 Editor
  function handleMediaUpload(file) {
    if (!file) return;
    const url = URL.createObjectURL(file);

    if (file.type.startsWith("video/")) {
      openVideoInEditor(url, false);
    } else if (file.type.startsWith("image/")) {
      stopStream();
      revokeCurrentUrl();
      currentObjectUrl = url;
      videoMirrored = false;
      audioEngine.detachMicStream();
      audioEngine.setVideoGain(true);
      const img = new Image();
      img.onload = () => {
        loadedImage = img;
        mode = "image";
        emptyState.hidden = true;
        videoBar.hidden = true;
        setScreen("editor");
      };
      img.src = url;
    }
  }

  mediaInput.addEventListener("change", (e) => {
    handleMediaUpload(e.target.files?.[0]);
    mediaInput.value = "";
  });

  if (mediaInputEmpty) {
    mediaInputEmpty.addEventListener("change", (e) => {
      handleMediaUpload(e.target.files?.[0]);
      mediaInputEmpty.value = "";
    });
  }

  // Uploaded Video Playback Controls
  btnPlayPause.addEventListener("click", () => {
    if (sourceVideo.paused) {
      sourceVideo.play();
      btnPlayPause.textContent = "❚❚";
    } else {
      sourceVideo.pause();
      btnPlayPause.textContent = "▶";
    }
  });

  btnMuteVideo.addEventListener("click", () => {
    galleryVideoMuted = !galleryVideoMuted;
    audioEngine.setVideoGain(galleryVideoMuted);
    btnMuteVideo.textContent = galleryVideoMuted ? "🔇" : "🔊";
  });

  sourceVideo.addEventListener("timeupdate", () => {
    if (mode === "video" && sourceVideo.duration) {
      videoSeek.value = String((sourceVideo.currentTime / sourceVideo.duration) * 100);
    }
  });

  videoSeek.addEventListener("input", () => {
    if (mode === "video" && sourceVideo.duration) {
      sourceVideo.currentTime = (Number(videoSeek.value) / 100) * sourceVideo.duration;
    }
  });

  // ============================================================
  // SCREEN 1 CAPTURE -> TRANSITION TO SCREEN 2 POST-CAPTURE EDITOR
  // ============================================================
  let captureMode = "photo";
  let holdRecTimer = null;
  let startedByHold = false;

  function setCaptureMode(next) {
    captureMode = next;
    modePhotoBtn.classList.toggle("active", next === "photo");
    modeVideoBtn.classList.toggle("active", next === "video");
    btnMainShutter.classList.toggle("video-mode", next === "video");
  }

  modePhotoBtn.addEventListener("click", () => setCaptureMode("photo"));
  modeVideoBtn.addEventListener("click", () => setCaptureMode("video"));

  function captureCameraPhotoToEditor() {
    if (mode !== "camera" || sourceVideo.readyState < 2) return;
    audioEngine.playShutterClick();
    if (shutterFlash) {
      shutterFlash.classList.add("flash-on");
      requestAnimationFrame(() => {
        setTimeout(() => shutterFlash.classList.remove("flash-on"), 45);
      });
    }

    // Freeze RAW frame (pre-filter) so user can freely switch styles & add text in Screen 2!
    const snap = document.createElement("canvas");
    snap.width = sourceVideo.videoWidth || 720;
    snap.height = sourceVideo.videoHeight || 1280;
    const sctx = snap.getContext("2d");
    if (facingMode === "user") {
      sctx.translate(snap.width, 0);
      sctx.scale(-1, 1);
    }
    sctx.drawImage(sourceVideo, 0, 0, snap.width, snap.height);

    stopStream();
    audioEngine.detachMicStream();
    loadedImage = snap;
    videoMirrored = false;
    mode = "image";
    videoBar.hidden = true;
    setScreen("editor");
  }

  function startRawCameraRecording() {
    if (mode !== "camera" || !activeStream) return;
    recordedChunks = [];
    const wasFront = facingMode === "user";

    const mimeCandidates = [
      "video/mp4;codecs=avc1",
      "video/mp4",
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm",
    ];
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || "";

    mediaRecorder = new MediaRecorder(activeStream, mimeType ? { mimeType } : undefined);
    mediaRecorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) recordedChunks.push(e.data);
    };
    mediaRecorder.onstop = () => {
      const actualMime = mediaRecorder.mimeType || "video/webm";
      const blob = new Blob(recordedChunks, { type: actualMime });
      const url = URL.createObjectURL(blob);
      openVideoInEditor(url, wasFront);
    };

    mediaRecorder.start(200);
    recordStartTime = Date.now();
    btnMainShutter.classList.add("recording");
    recordingBadge.hidden = false;
    overlayDirty = true;

    recordInterval = setInterval(() => {
      const sec = Math.floor((Date.now() - recordStartTime) / 1000);
      const m = String(Math.floor(sec / 60)).padStart(2, "0");
      const s = String(sec % 60).padStart(2, "0");
      recTimer.textContent = `${m}:${s}`;
    }, 250);
  }

  function stopRawCameraRecording() {
    if (mediaRecorder && mediaRecorder.state === "recording") {
      mediaRecorder.stop();
    }
    clearInterval(recordInterval);
    btnMainShutter.classList.remove("recording");
    recordingBadge.hidden = true;
  }

  btnMainShutter.addEventListener("pointerdown", (e) => {
    if (mode !== "camera") return;
    e.preventDefault();
    startedByHold = false;

    if (captureMode === "photo") {
      holdRecTimer = setTimeout(() => {
        startedByHold = true;
        audioEngine.playTapeClunk();
        startRawCameraRecording();
      }, 300);
    }
  });

  function handleShutterRelease() {
    if (holdRecTimer) {
      clearTimeout(holdRecTimer);
      holdRecTimer = null;
    }
    if (mode !== "camera") return;

    if (startedByHold) {
      startedByHold = false;
      if (mediaRecorder && mediaRecorder.state === "recording") {
        audioEngine.playTapeClunk();
        stopRawCameraRecording();
      }
      return;
    }

    if (captureMode === "photo") {
      captureCameraPhotoToEditor();
    } else {
      audioEngine.playTapeClunk();
      if (mediaRecorder && mediaRecorder.state === "recording") {
        stopRawCameraRecording();
      } else {
        startRawCameraRecording();
      }
    }
  }

  btnMainShutter.addEventListener("pointerup", handleShutterRelease);
  btnMainShutter.addEventListener("pointercancel", () => {
    if (holdRecTimer) {
      clearTimeout(holdRecTimer);
      holdRecTimer = null;
    }
    if (startedByHold && mediaRecorder && mediaRecorder.state === "recording") {
      startedByHold = false;
      stopRawCameraRecording();
    }
  });

  // ============================================================
  // SCREEN 2 EXPORT: SAVE OR SHARE (PHOTO & EDITED VIDEO)
  // ============================================================
  async function deliverFile(blob, filename, mimeType, preferShare) {
    if (preferShare && navigator.canShare) {
      const file = new File([blob], filename, { type: mimeType });
      if (navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: "ARC // 79 Story" });
          return;
        } catch (err) {
          if (err && err.name === "AbortError") return;
        }
      }
    }
    downloadBlob(blob, filename);
  }

  function exportCurrentMedia(preferShare) {
    if (isExportingVideo || mode === "none") return;
    closeAllSheets();

    if (mode === "image") {
      glCanvas.toBlob(
        (blob) => {
          if (!blob) return;
          deliverFile(blob, `arc79-story-${Date.now()}.png`, "image/png", preferShare);
        },
        "image/png",
        0.95
      );
      return;
    }

    if (mode === "video") {
      exportEditedVideo(preferShare);
    }
  }

  function exportEditedVideo(preferShare) {
    isExportingVideo = true;
    exportProgress.hidden = false;
    exportProgressText.textContent = "Renderizando Story...";

    const chunks = [];
    const canvasStream = glCanvas.captureStream(30);
    const mixedAudio = audioEngine.getRecordingAudioTrack();
    if (mixedAudio) canvasStream.addTrack(mixedAudio);

    const mimeCandidates = [
      "video/mp4;codecs=avc1",
      "video/mp4",
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm",
    ];
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || "";
    const exporter = new MediaRecorder(canvasStream, mimeType ? { mimeType } : undefined);

    exporter.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    exporter.onstop = () => {
      isExportingVideo = false;
      exportProgress.hidden = true;
      sourceVideo.loop = true;
      sourceVideo.play().catch(() => {});

      const actualMime = exporter.mimeType || "video/webm";
      const ext = actualMime.includes("mp4") ? "mp4" : "webm";
      const blob = new Blob(chunks, { type: actualMime });
      deliverFile(blob, `arc79-story-${Date.now()}.${ext}`, actualMime, preferShare);
    };

    const finishExport = () => {
      sourceVideo.removeEventListener("ended", finishExport);
      if (exporter.state === "recording") exporter.stop();
    };

    sourceVideo.pause();
    sourceVideo.loop = false;
    sourceVideo.currentTime = 0;
    sourceVideo.addEventListener("ended", finishExport);

    exporter.start(200);
    sourceVideo.play().catch(() => finishExport());
  }

  btnDownloadExport.addEventListener("click", () => exportCurrentMedia(false));
  btnShareExport.addEventListener("click", () => exportCurrentMedia(true));

  function downloadBlob(blob, filename) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  // Cover crop calculation for 9:16
  function computeCoverScale(srcW, srcH) {
    if (!srcW || !srcH) return [1, 1];
    const targetAspect = CANVAS_W / CANVAS_H;
    const srcAspect = srcW / srcH;
    if (srcAspect > targetAspect) {
      return [targetAspect / srcAspect, 1];
    }
    return [1, srcAspect / targetAspect];
  }

  // Main Render Loop
  function frame(now) {
    const dt = Math.min(0.1, (now - lastFrameTime) * 0.001);
    lastFrameTime = now;

    if (spliceFlash > 0) {
      spliceFlash = Math.max(0, spliceFlash - dt * 4.8);
    }

    if (overlayDirty) {
      drawOverlay();
    }

    let scaleX = 1;
    let scaleY = 1;

    if (mode === "camera" || mode === "video") {
      if (sourceVideo.readyState >= 2) {
        renderer.uploadMedia(sourceVideo);
        [scaleX, scaleY] = computeCoverScale(sourceVideo.videoWidth, sourceVideo.videoHeight);
      }
    } else if (mode === "image" && loadedImage) {
      renderer.uploadMedia(loadedImage);
      [scaleX, scaleY] = computeCoverScale(loadedImage.width, loadedImage.height);
    }

    const activeStyle = styleLibrary[activeStyleIdx];
    renderer.render({
      time: now * 0.001,
      styleMode: activeStyle ? activeStyle.shaderMode : 6,
      lutIntensity: Number(lutIntensityInput.value) / 100,
      grain: Number(fxGrain.value) / 100,
      chroma: Number(fxChroma.value) / 100,
      glitch: Number(fxGlitch.value) / 100,
      vignette: Number(fxVignette.value) / 100,
      mirror: (mode === "camera" && facingMode === "user") || (mode === "video" && videoMirrored),
      zoom: Number(mediaZoom.value) / 100,
      panX: Number(mediaPanX.value) / 100,
      panY: Number(mediaPanY.value) / 100,
      bypass: bypassFilter,
      spliceFlash,
      scaleX,
      scaleY,
    });

    requestAnimationFrame(frame);
  }

  // PWA Service Worker & Native Install Prompt
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }

  let deferredInstallPrompt = null;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    if (btnInstallApp) btnInstallApp.hidden = false;
  });

  if (btnInstallApp) {
    btnInstallApp.addEventListener("click", async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      try {
        await deferredInstallPrompt.userChoice;
      } catch (_) {}
      deferredInstallPrompt = null;
      btnInstallApp.hidden = true;
    });
  }

  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    if (btnInstallApp) btnInstallApp.hidden = true;
  });

  // Try starting camera automatically on load
  startCamera();
  requestAnimationFrame(frame);
})();
