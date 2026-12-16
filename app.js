/**
 * ARC // 79 Retro Film Cam — Exact 2-Stage Instagram Stories UX Controller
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
  const btnQuickCaption = document.getElementById("btnQuickCaption");
  const btnOpenDirectText = document.getElementById("btnOpenDirectText");
  const btnOpenEditorEffects = document.getElementById("btnOpenEditorEffects");
  const btnCloseEditorEffects = document.getElementById("btnCloseEditorEffects");
  const btnExpandRail = document.getElementById("btnExpandRail");
  const editorRightRail = document.getElementById("editorRightRail");
  const editorEffectsBar = document.getElementById("editorEffectsBar");
  const editorEffectName = document.getElementById("editorEffectName");

  const mediaInput = document.getElementById("mediaInput");
  const mediaInputEmpty = document.getElementById("mediaInputEmpty");
  const cubeInput = document.getElementById("cubeInput");
  const activeStyleBadge = document.getElementById("activeStyleBadge");
  const modeSwitcher = document.getElementById("modeSwitcher");
  const activeFilterPill = document.getElementById("activeFilterPill");
  const btnClearFilter = document.getElementById("btnClearFilter");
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
  const btnShareNextArrow = document.getElementById("btnShareNextArrow");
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

  const toggleDateStamp = document.getElementById("toggleDateStamp");
  const toggleHud = document.getElementById("toggleHud");
  const toggleCrosshair = document.getElementById("toggleCrosshair");

  // Direct Text Editor DOM
  const textEditorOverlay = document.getElementById("textEditorOverlay");
  const btnConfirmText = document.getElementById("btnConfirmText");
  const directTextSize = document.getElementById("directTextSize");
  const directTextInput = document.getElementById("directTextInput");
  const fontStrip = document.getElementById("fontStrip");
  const colorStrip = document.getElementById("colorStrip");
  const btnTextTabFont = document.getElementById("btnTextTabFont");
  const btnTextTabColor = document.getElementById("btnTextTabColor");
  const btnTextAlign = document.getElementById("btnTextAlign");
  const alignIconSvg = document.getElementById("alignIconSvg");
  const btnTextBgStyle = document.getElementById("btnTextBgStyle");
  const bgStyleGlyph = document.getElementById("bgStyleGlyph");

  // Drag & Trash DOM
  const dragOverlay = document.getElementById("dragOverlay");
  const centerGuide = document.getElementById("centerGuide");
  const trashCircle = document.getElementById("trashCircle");

  // Core State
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
  let activeStyleIdx = 0; // Starts at 0 ("Sem efeito") like Instagram!
  let captureMode = "photo";
  let holdRecTimer = null;
  let startedByHold = false;

  // ============================================================
  // FONTS, VINTAGE COLORS & TEXT LAYERS
  // ============================================================
  const FONT_LIST = [
    { id: "typewriter", label: "Typewriter", family: '"Special Elite", monospace', weight: "400", style: "normal", scaleX: 1.0 },
    { id: "groovy70", label: "Groovy 70s", family: '"Fraunces", Georgia, serif', weight: "900", style: "normal", scaleX: 0.94 },
    { id: "cooper70", label: "Vinil 70s", family: '"Ultra", Georgia, serif', weight: "400", style: "normal", scaleX: 0.92 },
    { id: "retro80", label: "Poster 80s", family: '"Playfair Display", Georgia, serif', weight: "900", style: "normal", scaleX: 0.8 },
    { id: "maak70", label: "Maak", family: '"Chicle", cursive', weight: "400", style: "normal", scaleX: 0.88 },
    { id: "santa70", label: "Santa Monica", family: '"Abril Fatface", Georgia, serif', weight: "400", style: "normal", scaleX: 0.94 },
    { id: "swash70", label: "Vintage", family: '"Berkshire Swash", cursive', weight: "400", style: "normal", scaleX: 0.96 },
    { id: "nouvelle", label: "Cinema 60s", family: '"Cormorant Garamond", Georgia, serif', weight: "700", style: "italic", scaleX: 1.0 },
    { id: "handwritten", label: "Caneta", family: '"Caveat", cursive', weight: "700", style: "normal", scaleX: 1.0 },
    { id: "cinema", label: "Legenda", family: '"Archivo Narrow", Arial, sans-serif', weight: "700", style: "normal", scaleX: 1.0 },
    { id: "scifi_arc", label: "ARC Sci-Fi", family: '"Michroma", sans-serif', weight: "400", style: "normal", scaleX: 0.94 },
    { id: "vhs", label: "VHS", family: '"VT323", monospace', weight: "400", style: "normal", scaleX: 1.0 },
    { id: "mono", label: "Câmera", family: '"IBM Plex Mono", monospace', weight: "600", style: "normal", scaleX: 1.0 },
  ];

  const FONT_MAP = Object.fromEntries(FONT_LIST.map((f) => [f.id, f]));

  const VINTAGE_COLORS = [
    "#f1ead8", // Branco da Época (default!)
    "#ffffff",
    "#ffd43b", // Amarelo Legenda Cinema
    "#f7e028", // Amarelo 70s
    "#ff8c32", // Âmbar Kodak
    "#e04b36", // Vermelho Kodak
    "#e8b4bc", // Rosa Postal 70s
    "#7bdcb5", // Verde CRT
    "#60a5fa", // Azul Y2K
    "#1a1614", // Preto Tinta
  ];

  // Background / finish cycle (1 tap cycles like Instagram's [A] button)
  const BG_STYLES = ["soft", "box_dark", "box_light", "classic", "none"];
  const ALIGN_CYCLE = ["center", "left", "right"];

  let textLayers = [];
  let nextLayerId = 1;
  let editingLayer = null; // layer currently open inside direct-on-photo editor

  // ============================================================
  // SCREEN & OVERLAY STATE
  // ============================================================
  function setScreen(nextScreen) {
    screen = nextScreen;
    igShell.dataset.screen = nextScreen;
    closeAllSheets();
    closeEditorEffects();
    if (editorRightRail) editorRightRail.classList.remove("expanded");
    updateQuickCaptionVisibility();
    overlayDirty = true;
  }

  function updateQuickCaptionVisibility() {
    if (!btnQuickCaption) return;
    const hasAnyText = textLayers.some((l) => l.text.trim().length > 0);
    btnQuickCaption.hidden = screen !== "editor" || hasAnyText || !textEditorOverlay.hidden;
  }

  // Bottom Sheets (Ajustes & Áudio)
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
    closeEditorEffects();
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

  // Expand / collapse labels on right rail (Video 1:21)
  btnExpandRail.addEventListener("click", () => {
    editorRightRail.classList.toggle("expanded");
  });

  // ============================================================
  // CENTERED SHUTTER-RING FILTER CAROUSELS (Video 0:02 & 1:28)
  // ============================================================
  const STYLE_BADGES = {
    none: { code: "⊘" },
    super8_reel: { code: "S8" },
    retrospectiva_lofi: { code: "LO" },
    handycam_y2k: { code: "DV" },
    vinil_postal_70: { code: "70" },
    arc_cassette_79: { code: "79" },
    vhs_tape_89: { code: "VH" },
    kodak_35mm: { code: "35" },
  };

  function applyStyleDefaults(style) {
    if (!style || !style.defaults) return;
    fxGrain.value = style.defaults.grain;
    fxChroma.value = style.defaults.chroma;
    fxGlitch.value = style.defaults.glitch;
    fxVignette.value = style.defaults.vignette;
    [fxGrain, fxChroma, fxGlitch, fxVignette].forEach((el) =>
      el.dispatchEvent(new Event("input"))
    );
  }

  function syncStyleUI() {
    const style = styleLibrary[activeStyleIdx] || styleLibrary[0];
    renderer.setLUT(style.data);
    applyStyleDefaults(style);

    const isNone = style.id === "none";
    if (activeStyleBadge) activeStyleBadge.textContent = style.name;
    if (editorEffectName) editorEffectName.textContent = style.name;

    // Camera bottom bar swaps between FOTO|VÍDEO and Active Filter Pill (exact Video 0:03)
    if (modeSwitcher) modeSwitcher.hidden = !isNone;
    if (activeFilterPill) activeFilterPill.hidden = isNone;

    [filterGrid, editorFilterGrid].forEach((track) => {
      if (!track) return;
      track.querySelectorAll(".filter-bubble").forEach((b, i) => {
        b.classList.toggle("active", i === activeStyleIdx);
      });
    });

    overlayDirty = true;
  }

  function scrollTrackToIndex(track, idx, smooth = true) {
    if (!track) return;
    const bubbles = track.querySelectorAll(".filter-bubble");
    const target = bubbles[idx];
    if (!target) return;
    const left = target.offsetLeft - track.clientWidth / 2 + target.offsetWidth / 2;
    track.scrollTo({ left, behavior: smooth ? "smooth" : "auto" });
  }

  function selectStyleIndex(idx, smooth = true, playSfx = true) {
    if (idx < 0 || idx >= styleLibrary.length) return;
    const changed = idx !== activeStyleIdx;
    activeStyleIdx = idx;
    if (changed) syncStyleUI(playSfx);
    scrollTrackToIndex(filterGrid, idx, smooth);
    scrollTrackToIndex(editorFilterGrid, idx, smooth);
  }

  function buildBubbleTrack(track, isCameraShutterTrack) {
    if (!track) return;
    track.innerHTML = "";

    styleLibrary.forEach((style, idx) => {
      const badge = STYLE_BADGES[style.id] || { code: style.name.slice(0, 2).toUpperCase() };
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `filter-bubble${style.id === "none" ? " is-none" : ""}${idx === activeStyleIdx ? " active" : ""}`;
      btn.innerHTML = `<span class="bubble-swatch" style="background: ${style.swatch}">${badge.code}</span>`;

      if (isCameraShutterTrack) {
        // Active centered bubble acts as Tap=Photo / Hold=Video shutter!
        // Swiping horizontally naturally scrolls the track without conflict!
        let downX = 0;
        let downY = 0;
        let moved = false;

        btn.addEventListener("contextmenu", (e) => e.preventDefault());

        btn.addEventListener("pointerdown", (e) => {
          downX = e.clientX;
          downY = e.clientY;
          moved = false;
          startedByHold = false;

          if (idx === activeStyleIdx && mode === "camera" && captureMode === "photo") {
            holdRecTimer = setTimeout(() => {
              if (!moved) {
                startedByHold = true;
                audioEngine.playTapeClunk();
                startRawCameraRecording();
              }
            }, 300);
          }
        });

        btn.addEventListener("pointermove", (e) => {
          if (Math.hypot(e.clientX - downX, e.clientY - downY) > 10) {
            moved = true;
            if (holdRecTimer) {
              clearTimeout(holdRecTimer);
              holdRecTimer = null;
            }
          }
        });

        const onUp = () => {
          if (holdRecTimer) {
            clearTimeout(holdRecTimer);
            holdRecTimer = null;
          }
          if (startedByHold) {
            startedByHold = false;
            if (mediaRecorder && mediaRecorder.state === "recording") {
              audioEngine.playTapeClunk();
              stopRawCameraRecording();
            }
            return;
          }
          if (moved) return;

          if (idx !== activeStyleIdx) {
            selectStyleIndex(idx, true, true);
          } else if (mode === "camera") {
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
        };

        btn.addEventListener("pointerup", onUp);
        btn.addEventListener("pointercancel", () => {
          if (holdRecTimer) {
            clearTimeout(holdRecTimer);
            holdRecTimer = null;
          }
          if (startedByHold && mediaRecorder && mediaRecorder.state === "recording") {
            startedByHold = false;
            stopRawCameraRecording();
          }
        });
      } else {
        btn.addEventListener("click", () => selectStyleIndex(idx, true, true));
      }

      track.appendChild(btn);
    });
  }

  function attachScrollSync(track) {
    if (!track) return;
    let rafId = null;
    track.addEventListener(
      "scroll",
      () => {
        if (rafId) return;
        rafId = requestAnimationFrame(() => {
          rafId = null;
          const centerX = track.scrollLeft + track.clientWidth / 2;
          const bubbles = track.querySelectorAll(".filter-bubble");
          let closestIdx = activeStyleIdx;
          let minDist = Infinity;
          bubbles.forEach((b, i) => {
            const bCenter = b.offsetLeft + b.offsetWidth / 2;
            const d = Math.abs(bCenter - centerX);
            if (d < minDist) {
              minDist = d;
              closestIdx = i;
            }
          });
          if (closestIdx !== activeStyleIdx) {
            activeStyleIdx = closestIdx;
            syncStyleUI(false);
          }
        });
      },
      { passive: true }
    );
  }

  function renderAllFilterTracks() {
    buildBubbleTrack(filterGrid, true);
    buildBubbleTrack(editorFilterGrid, false);
    requestAnimationFrame(() => {
      scrollTrackToIndex(filterGrid, activeStyleIdx, false);
      scrollTrackToIndex(editorFilterGrid, activeStyleIdx, false);
    });
  }

  attachScrollSync(filterGrid);
  attachScrollSync(editorFilterGrid);
  renderAllFilterTracks();
  syncStyleUI(false);

  // Clear filter pill `✕` -> snaps cleanly back to ⊘ Sem efeito
  btnClearFilter.addEventListener("click", () => selectStyleIndex(0, true, true));

  // Editor Post-Capture Effects Carousel open/close (Video 1:28)
  function openEditorEffects() {
    closeAllSheets();
    editorEffectsBar.hidden = false;
    btnOpenEditorEffects.classList.add("active-tool");
    requestAnimationFrame(() => scrollTrackToIndex(editorFilterGrid, activeStyleIdx, false));
  }

  function closeEditorEffects() {
    editorEffectsBar.hidden = true;
    btnOpenEditorEffects.classList.remove("active-tool");
  }

  btnOpenEditorEffects.addEventListener("click", () => {
    if (editorEffectsBar.hidden) openEditorEffects();
    else closeEditorEffects();
  });
  btnCloseEditorEffects.addEventListener("click", closeEditorEffects);

  // .cube LUT import
  cubeInput.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = window.RetroLUTs.parseCubeLUT(text, file.name.replace(/\.cube$/i, ""));
      styleLibrary.push(parsed);
      activeStyleIdx = styleLibrary.length - 1;
      renderAllFilterTracks();
      syncStyleUI(true);
    } catch (err) {
      alert(err.message || "Não foi possível ler o arquivo .cube.");
    }
    cubeInput.value = "";
  });

  // ============================================================
  // DIRECT ON-PHOTO TEXT EDITOR (Video 0:15–1:17, NO Animations)
  // ============================================================
  function buildFontStrip() {
    fontStrip.innerHTML = "";
    FONT_LIST.forEach((f) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "font-pill-btn";
      btn.dataset.fontId = f.id;
      btn.textContent = f.label;
      btn.style.fontFamily = f.family;
      btn.style.fontWeight = f.weight;
      btn.style.fontStyle = f.style;
      btn.addEventListener("click", () => {
        if (!editingLayer) return;
        editingLayer.font = f.id;
        syncDirectTextPreview();
      });
      fontStrip.appendChild(btn);
    });
  }

  function buildColorStrip() {
    colorStrip.innerHTML = "";
    VINTAGE_COLORS.forEach((hex) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "text-color-dot";
      btn.dataset.color = hex;
      btn.style.background = hex;
      btn.addEventListener("click", () => {
        if (!editingLayer) return;
        editingLayer.color = hex;
        syncDirectTextPreview();
      });
      colorStrip.appendChild(btn);
    });

    // Free custom color picker at end of strip
    const pickerLabel = document.createElement("label");
    pickerLabel.className = "text-color-dot";
    pickerLabel.style.background = "conic-gradient(#ff3b30, #ffd43b, #4cd964, #38bdf8, #a855f7, #ff3b30)";
    pickerLabel.title = "Outra cor";
    const picker = document.createElement("input");
    picker.type = "color";
    picker.hidden = true;
    picker.addEventListener("input", () => {
      if (!editingLayer) return;
      editingLayer.color = picker.value;
      syncDirectTextPreview();
    });
    pickerLabel.appendChild(picker);
    colorStrip.appendChild(pickerLabel);
  }

  buildFontStrip();
  buildColorStrip();

  function updateAlignIcon(align) {
    if (align === "left") {
      alignIconSvg.innerHTML =
        '<line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="15" y2="12"/><line x1="4" y1="18" x2="18" y2="18"/>';
    } else if (align === "right") {
      alignIconSvg.innerHTML =
        '<line x1="4" y1="6" x2="20" y2="6"/><line x1="9" y1="12" x2="20" y2="12"/><line x1="6" y1="18" x2="20" y2="18"/>';
    } else {
      alignIconSvg.innerHTML =
        '<line x1="4" y1="6" x2="20" y2="6"/><line x1="7" y1="12" x2="17" y2="12"/><line x1="5" y1="18" x2="19" y2="18"/>';
    }
  }

  function autoResizeTextarea() {
    directTextInput.style.height = "auto";
    directTextInput.style.height = `${Math.min(340, directTextInput.scrollHeight)}px`;
  }

  function syncDirectTextPreview() {
    if (!editingLayer) return;
    const fDef = FONT_MAP[editingLayer.font] || FONT_LIST[0];
    const displaySize = Math.round(editingLayer.size * 0.62);

    directTextInput.style.fontFamily = fDef.family;
    directTextInput.style.fontWeight = fDef.weight;
    directTextInput.style.fontStyle = fDef.style;
    directTextInput.style.fontSize = `${displaySize}px`;
    directTextInput.style.textAlign = editingLayer.align;

    // Preview background/finish live in the textarea
    directTextInput.style.background = "transparent";
    directTextInput.style.color = editingLayer.color;
    directTextInput.style.textShadow = "none";
    bgStyleGlyph.className = "bg-style-glyph";

    if (editingLayer.bgStyle === "box_dark") {
      directTextInput.style.background = "rgba(14, 13, 12, 0.88)";
      bgStyleGlyph.classList.add("filled-dark");
    } else if (editingLayer.bgStyle === "box_light") {
      directTextInput.style.background = "rgba(241, 234, 216, 0.94)";
      directTextInput.style.color = editingLayer.color === "#f1ead8" || editingLayer.color === "#ffffff" ? "#161412" : editingLayer.color;
      bgStyleGlyph.classList.add("filled-light");
    } else if (editingLayer.bgStyle === "classic") {
      directTextInput.style.textShadow = "2px 2px 0 #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000";
    } else if (editingLayer.bgStyle === "soft") {
      directTextInput.style.textShadow = "0 2px 10px rgba(0, 0, 0, 0.8)";
    }

    directTextSize.value = String(editingLayer.size);
    updateAlignIcon(editingLayer.align);

    fontStrip.querySelectorAll(".font-pill-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.fontId === editingLayer.font);
    });
    colorStrip.querySelectorAll(".text-color-dot[data-color]").forEach((b) => {
      b.classList.toggle("active", b.dataset.color.toLowerCase() === editingLayer.color.toLowerCase());
    });

    autoResizeTextarea();
  }

  function openDirectTextEditor(layerToEdit = null) {
    closeAllSheets();
    closeEditorEffects();

    if (layerToEdit) {
      editingLayer = layerToEdit;
    } else {
      editingLayer = {
        id: nextLayerId++,
        text: "",
        font: "typewriter",
        size: 46,
        color: "#f1ead8", // Branco da Época default
        align: "center",
        bgStyle: "soft",
        x: CANVAS_W / 2,
        y: CANVAS_H * 0.48,
        bounds: null,
        isNew: true,
      };
    }

    directTextInput.value = editingLayer.text;
    textEditorOverlay.hidden = false;
    fontStrip.hidden = false;
    colorStrip.hidden = true;
    btnTextTabFont.classList.add("active");
    btnTextTabColor.classList.remove("active");

    syncDirectTextPreview();
    updateQuickCaptionVisibility();
    overlayDirty = true;

    requestAnimationFrame(() => {
      directTextInput.focus();
      directTextInput.setSelectionRange(directTextInput.value.length, directTextInput.value.length);
    });
  }

  function confirmDirectText() {
    if (!editingLayer) return;
    const cleaned = directTextInput.value.trim();
    if (cleaned) {
      editingLayer.text = cleaned;
      if (editingLayer.isNew) {
        delete editingLayer.isNew;
        textLayers.push(editingLayer);
      }
    } else if (!editingLayer.isNew) {
      textLayers = textLayers.filter((l) => l.id !== editingLayer.id);
    }

    editingLayer = null;
    directTextInput.blur();
    textEditorOverlay.hidden = true;
    updateQuickCaptionVisibility();
    overlayDirty = true;
  }

  btnOpenDirectText.addEventListener("click", () => openDirectTextEditor(null));
  btnQuickCaption.addEventListener("click", () => openDirectTextEditor(null));
  btnConfirmText.addEventListener("click", confirmDirectText);

  directTextInput.addEventListener("input", () => {
    if (!editingLayer) return;
    editingLayer.text = directTextInput.value;
    autoResizeTextarea();
  });

  directTextSize.addEventListener("input", () => {
    if (!editingLayer) return;
    editingLayer.size = Number(directTextSize.value);
    syncDirectTextPreview();
  });

  btnTextTabFont.addEventListener("click", () => {
    fontStrip.hidden = false;
    colorStrip.hidden = true;
    btnTextTabFont.classList.add("active");
    btnTextTabColor.classList.remove("active");
  });

  btnTextTabColor.addEventListener("click", () => {
    fontStrip.hidden = true;
    colorStrip.hidden = false;
    btnTextTabColor.classList.add("active");
    btnTextTabFont.classList.remove("active");
  });

  btnTextAlign.addEventListener("click", () => {
    if (!editingLayer) return;
    const nextIdx = (ALIGN_CYCLE.indexOf(editingLayer.align) + 1) % ALIGN_CYCLE.length;
    editingLayer.align = ALIGN_CYCLE[nextIdx];
    syncDirectTextPreview();
  });

  btnTextBgStyle.addEventListener("click", () => {
    if (!editingLayer) return;
    const nextIdx = (BG_STYLES.indexOf(editingLayer.bgStyle) + 1) % BG_STYLES.length;
    editingLayer.bgStyle = BG_STYLES[nextIdx];
    syncDirectTextPreview();
  });

  // Keep text dock cleanly pinned right above mobile virtual keyboard
  if (window.visualViewport) {
    const syncKeyboardOffset = () => {
      const kbHeight = Math.max(0, window.innerHeight - window.visualViewport.height - window.visualViewport.offsetTop);
      document.documentElement.style.setProperty("--kb-offset", `${kbHeight}px`);
    };
    window.visualViewport.addEventListener("resize", syncKeyboardOffset);
    window.visualViewport.addEventListener("scroll", syncKeyboardOffset);
  }

  // Redraw when Google Fonts finish loading
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      overlayDirty = true;
    });
    document.fonts.addEventListener("loadingdone", () => {
      overlayDirty = true;
    });
  }

  // ============================================================
  // DRAG TEXT ON CANVAS + TAP-TO-EDIT + TRASH DROP ZONE (0:18 / 1:18)
  // ============================================================
  let pointerLayer = null;
  let isDraggingText = false;
  let startPt = null;
  let dragOffsetX = 0;
  let dragOffsetY = 0;
  let overTrash = false;

  function clientToCanvas(e) {
    const rect = glCanvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_H,
    };
  }

  glCanvas.addEventListener("pointerdown", (e) => {
    if (screen !== "editor" || !textEditorOverlay.hidden) return;
    const pt = clientToCanvas(e);

    for (let i = textLayers.length - 1; i >= 0; i--) {
      const b = textLayers[i].bounds;
      if (b && pt.x >= b.x1 && pt.x <= b.x2 && pt.y >= b.y1 && pt.y <= b.y2) {
        pointerLayer = textLayers[i];
        startPt = pt;
        isDraggingText = false;
        overTrash = false;
        dragOffsetX = pt.x - pointerLayer.x;
        dragOffsetY = pt.y - pointerLayer.y;
        glCanvas.setPointerCapture(e.pointerId);
        return;
      }
    }
  });

  glCanvas.addEventListener("pointermove", (e) => {
    if (!pointerLayer || !startPt) return;
    const pt = clientToCanvas(e);

    if (!isDraggingText && Math.hypot(pt.x - startPt.x, pt.y - startPt.y) > 8) {
      isDraggingText = true;
      glCanvas.classList.add("dragging");
      dragOverlay.hidden = false;
    }

    if (!isDraggingText) return;

    let nextX = Math.max(36, Math.min(CANVAS_W - 36, pt.x - dragOffsetX));
    const nextY = Math.max(48, Math.min(CANVAS_H - 36, pt.y - dragOffsetY));

    // Cyan center magnetic snap
    const snapped = Math.abs(nextX - CANVAS_W / 2) <= 14;
    if (snapped) nextX = CANVAS_W / 2;
    centerGuide.hidden = !snapped;

    pointerLayer.x = nextX;
    pointerLayer.y = nextY;

    // Check Trash drop zone at bottom center
    overTrash = nextY > CANVAS_H - 180 && Math.abs(nextX - CANVAS_W / 2) < 130;
    trashCircle.classList.toggle("hot", overTrash);
    overlayDirty = true;
  });

  function finishTextPointer(e) {
    if (!pointerLayer) return;
    const target = pointerLayer;
    const wasDrag = isDraggingText;
    const shouldDelete = overTrash;

    pointerLayer = null;
    startPt = null;
    isDraggingText = false;
    overTrash = false;
    glCanvas.classList.remove("dragging");
    dragOverlay.hidden = true;
    centerGuide.hidden = true;
    trashCircle.classList.remove("hot");

    if (e && glCanvas.hasPointerCapture(e.pointerId)) {
      glCanvas.releasePointerCapture(e.pointerId);
    }

    if (wasDrag) {
      if (shouldDelete) {
        textLayers = textLayers.filter((l) => l.id !== target.id);
        updateQuickCaptionVisibility();
        overlayDirty = true;
      }
    } else {
      // Quick tap on existing text -> re-open direct text editor!
      openDirectTextEditor(target);
    }
  }

  glCanvas.addEventListener("pointerup", finishTextPointer);
  glCanvas.addEventListener("pointercancel", finishTextPointer);

  // ============================================================
  // SLIDERS, ZOOM, AUDIO & ORIGINAL COMPARE
  // ============================================================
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

  mediaZoom.addEventListener("input", () => {
    valZoom.textContent = `${(Number(mediaZoom.value) / 100).toFixed(1)}x`;
  });

  btnResetZoom.addEventListener("click", () => {
    mediaZoom.value = "100";
    mediaPanX.value = "0";
    mediaPanY.value = "0";
    valZoom.textContent = "1.0x";
  });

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

  [toggleDateStamp, toggleHud, toggleCrosshair].forEach((el) => {
    el.addEventListener("change", () => {
      overlayDirty = true;
    });
  });

  // ============================================================
  // 2D OVERLAY COMPOSITING (Style HUD + Date Stamp + Text Layers)
  // ============================================================
  function drawRoundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawOverlay() {
    ovCtx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    const activeStyle = styleLibrary[activeStyleIdx];
    const hudStyle = activeStyle?.hudStyle || "none";
    const isRec = mediaRecorder && mediaRecorder.state === "recording";

    // 1. Style-Specific Camera HUD (skipped in "Sem efeito")
    if (toggleHud.checked && hudStyle !== "none" && hudStyle !== "minimal") {
      ovCtx.save();
      const pad = 34;

      if (hudStyle === "arc" || hudStyle === "kodak") {
        const len = 34;
        ovCtx.strokeStyle = "rgba(240, 224, 195, 0.56)";
        ovCtx.lineWidth = 2.5;
        [
          [pad, pad, 1, 1],
          [CANVAS_W - pad, pad, -1, 1],
          [pad, CANVAS_H - pad, 1, -1],
          [CANVAS_W - pad, CANVAS_H - pad, -1, -1],
        ].forEach(([x, y, dx, dy]) => {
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
        ovCtx.font = '400 30px "VT323", monospace';
        ovCtx.shadowColor = "rgba(0,0,0,0.85)";
        ovCtx.shadowBlur = 4;
        ovCtx.textAlign = "left";
        ovCtx.fillStyle = isRec ? "#ff4040" : "#e8f0f8";
        ovCtx.fillText(isRec ? "● REC" : "STBY", 42, 62);
        ovCtx.fillStyle = "#e8f0f8";
        ovCtx.fillText("SP  MINI DV", 42, 92);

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
        ovCtx.font = '600 15px "IBM Plex Mono", monospace';
        ovCtx.fillStyle = "rgba(232, 198, 140, 0.52)";
        ovCtx.textAlign = "right";
        ovCtx.fillText("KODACHROME 40 // SUPER 8", CANVAS_W - 44, 52);
      }
      ovCtx.restore();
    }

    // 1b. Optional Center Target Crosshair
    if (toggleCrosshair.checked && activeStyle.id !== "none") {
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

    // 2. Kodak 90s Date Stamp (skipped in "Sem efeito")
    if (toggleDateStamp.checked && activeStyle.id !== "none") {
      ovCtx.save();
      const now = new Date();
      const yy = String(now.getFullYear()).slice(-2);
      const mm = String(now.getMonth() + 1).padStart(2, "0");
      const dd = String(now.getDate()).padStart(2, "0");
      ovCtx.font = '400 32px "VT323", monospace';
      ovCtx.textAlign = "right";
      ovCtx.shadowColor = "rgba(255, 80, 10, 0.75)";
      ovCtx.shadowBlur = 8;
      ovCtx.fillStyle = "#ff6d1f";
      ovCtx.fillText(`'${yy} ${mm} ${dd}`, CANVAS_W - 44, CANVAS_H - 58);
      ovCtx.restore();
    }

    // 3. Multi-Layer Retro Typography (physically blended inside the WebGL camera shader!)
    textLayers.forEach((layer) => {
      if (editingLayer && editingLayer.id === layer.id) return; // hide duplicate while editing live
      const rawText = layer.text.trim();
      if (!rawText) {
        layer.bounds = null;
        return;
      }

      ovCtx.save();
      const fDef = FONT_MAP[layer.font] || FONT_LIST[0];
      const size = layer.size || 46;
      const scaleX = fDef.scaleX || 1.0;

      ovCtx.font = `${fDef.style} ${fDef.weight} ${size}px ${fDef.family}`;
      ovCtx.textAlign = layer.align || "center";
      ovCtx.textBaseline = "middle";

      const maxWidth = (CANVAS_W - 96) / scaleX;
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
          if (ovCtx.measureText(test).width > maxWidth && current) {
            lines.push(current);
            current = w;
          } else {
            current = test;
          }
        }
        if (current) lines.push(current);
      });

      const lineHeight = size * 1.15;
      const totalHeight = lines.length * lineHeight;
      let maxLineW = 0;
      lines.forEach((ln) => {
        maxLineW = Math.max(maxLineW, ovCtx.measureText(ln).width * scaleX);
      });

      const padX = 22;
      const padY = 14;
      const boxW = maxLineW + padX * 2;
      const boxH = totalHeight + padY * 2;

      const padHit = 28;
      layer.bounds = {
        x1: layer.x - boxW / 2 - padHit,
        x2: layer.x + boxW / 2 + padHit,
        y1: layer.y - boxH / 2 - padHit,
        y2: layer.y + boxH / 2 + padHit,
      };

      ovCtx.translate(layer.x, layer.y);

      // Optional Rounded Pill Background (Instagram [A] Box Dark / Box Cream)
      if (layer.bgStyle === "box_dark" || layer.bgStyle === "box_light") {
        ovCtx.fillStyle =
          layer.bgStyle === "box_dark"
            ? "rgba(14, 13, 12, 0.88)"
            : "rgba(241, 234, 216, 0.94)";
        drawRoundRect(ovCtx, -boxW / 2, -boxH / 2, boxW, boxH, 16);
        ovCtx.fill();
      }

      ovCtx.scale(scaleX, 1);

      const textAnchorX =
        layer.align === "left"
          ? (-maxLineW / 2) / scaleX
          : layer.align === "right"
          ? (maxLineW / 2) / scaleX
          : 0;

      lines.forEach((line, i) => {
        const ly = (i - (lines.length - 1) / 2) * lineHeight;

        if (layer.bgStyle === "classic") {
          ovCtx.fillStyle = "rgba(12, 10, 8, 0.86)";
          ovCtx.fillText(line, textAnchorX + 2.5, ly + 2.5);
          ovCtx.strokeStyle = "rgba(12, 10, 8, 0.9)";
          ovCtx.lineWidth = Math.max(3, size * 0.1);
          ovCtx.lineJoin = "round";
          ovCtx.strokeText(line, textAnchorX, ly);
        } else if (layer.bgStyle === "soft") {
          ovCtx.shadowColor = "rgba(10, 8, 6, 0.68)";
          ovCtx.shadowBlur = Math.max(10, size * 0.25);
          ovCtx.shadowOffsetX = 0;
          ovCtx.shadowOffsetY = 2;
        }

        let fillCol = layer.color || "#f1ead8";
        if (
          layer.bgStyle === "box_light" &&
          (fillCol.toLowerCase() === "#f1ead8" || fillCol.toLowerCase() === "#ffffff")
        ) {
          fillCol = "#161412";
        }
        ovCtx.fillStyle = fillCol;
        ovCtx.fillText(line, textAnchorX, ly);
      });

      ovCtx.restore();
    });

    renderer.uploadOverlay(overlayCanvas);
    overlayDirty = false;
  }

  // ============================================================
  // CAMERA, GALLERY UPLOAD & CAPTURE TO EDITOR (Screen 1 -> Screen 2)
  // ============================================================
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
    } catch (_) {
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
      } catch (__) {
        mode = "none";
        emptyState.hidden = false;
      }
    }
  }

  btnStartCam.addEventListener("click", startCamera);
  btnBackToCam.addEventListener("click", startCamera);

  btnFlipCam.addEventListener("click", () => {
    facingMode = facingMode === "environment" ? "user" : "environment";
    if (mode === "camera") startCamera();
  });

  function setCaptureMode(next) {
    captureMode = next;
    modePhotoBtn.classList.toggle("active", next === "photo");
    modeVideoBtn.classList.toggle("active", next === "video");
    btnMainShutter.classList.toggle("video-mode", next === "video");
  }

  modePhotoBtn.addEventListener("click", () => setCaptureMode("photo"));
  modeVideoBtn.addEventListener("click", () => setCaptureMode("video"));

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

  // Video Scrubber Controls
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

  function captureCameraPhotoToEditor() {
    if (mode !== "camera" || sourceVideo.readyState < 2) return;
    audioEngine.playShutterClick();
    shutterFlash.classList.add("flash-on");
    requestAnimationFrame(() => {
      setTimeout(() => shutterFlash.classList.remove("flash-on"), 45);
    });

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

    const recOpts = { videoBitsPerSecond: 6000000 };
    if (mimeType) recOpts.mimeType = mimeType;
    mediaRecorder = new MediaRecorder(activeStream, recOpts);
    mediaRecorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) recordedChunks.push(e.data);
    };
    mediaRecorder.onstop = () => {
      const actualMime = mediaRecorder.mimeType || "video/webm";
      const blob = new Blob(recordedChunks, { type: actualMime });
      const url = URL.createObjectURL(blob);
      openVideoInEditor(url, wasFront);
    };

    mediaRecorder.start();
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

  // ============================================================
  // SCREEN 2 EXPORT: SALVAR & COMPARTILHAR NOS STORIES
  // ============================================================
  function downloadBlob(blob, filename) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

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
    closeEditorEffects();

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
    exportProgressText.textContent = "Preparando vídeo...";

    // Resume Web Audio synchronously inside user tap gesture
    audioEngine.ensureContext();
    audioEngine.attachVideoElement(sourceVideo);

    const chunks = [];
    const canvasStream = glCanvas.captureStream(30);
    const mixedAudio = audioEngine.getRecordingAudioTrack();
    if (mixedAudio) canvasStream.addTrack(mixedAudio);

    const mimeCandidates = [
      "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
      "video/mp4;codecs=avc1",
      "video/mp4",
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm",
    ];
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || "";
    const recOpts = { videoBitsPerSecond: 6000000 };
    if (mimeType) recOpts.mimeType = mimeType;
    const exporter = new MediaRecorder(canvasStream, recOpts);

    let exportStarted = false;
    let progressTimer = null;

    exporter.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    exporter.onstop = () => {
      clearInterval(progressTimer);
      canvasStream.getVideoTracks().forEach((t) => t.stop());
      isExportingVideo = false;
      exportProgress.hidden = true;
      sourceVideo.loop = true;
      sourceVideo.play().catch(() => {});

      const actualMime = exporter.mimeType || mimeType || "video/webm";
      const ext = actualMime.includes("mp4") ? "mp4" : "webm";
      const blob = new Blob(chunks, { type: actualMime });
      deliverFile(blob, `arc79-story-${Date.now()}.${ext}`, actualMime, preferShare);
    };

    const finishExport = () => {
      if (!exportStarted) return;
      sourceVideo.removeEventListener("ended", finishExport);
      if (exporter.state === "recording") {
        // Small tail buffer so the final frames flush cleanly before stopping
        setTimeout(() => {
          if (exporter.state === "recording") exporter.stop();
        }, 120);
      }
    };

    const beginCaptureFromStart = () => {
      if (exportStarted) return;
      exportStarted = true;
      sourceVideo.addEventListener("ended", finishExport);

      // Single-pass recording without small timeslice avoids truncated MP4/WebM duration bugs
      exporter.start();
      sourceVideo.play().catch(() => {
        if (exporter.state === "recording") exporter.stop();
      });

      const startMs = Date.now();
      progressTimer = setInterval(() => {
        const cur = Math.floor(sourceVideo.currentTime || (Date.now() - startMs) / 1000);
        const total = Number.isFinite(sourceVideo.duration) ? Math.floor(sourceVideo.duration) : 0;
        exportProgressText.textContent =
          total > 0 ? `Renderizando ${cur}s / ${total}s...` : `Renderizando ${cur}s...`;
      }, 200);
    };

    sourceVideo.pause();
    sourceVideo.loop = false;

    if (sourceVideo.currentTime > 0.05) {
      let seekHandled = false;
      const onSeeked = () => {
        if (seekHandled) return;
        seekHandled = true;
        sourceVideo.removeEventListener("seeked", onSeeked);
        beginCaptureFromStart();
      };
      sourceVideo.addEventListener("seeked", onSeeked);
      sourceVideo.currentTime = 0;
      // Safety fallback in case browser doesn't fire seeked
      setTimeout(onSeeked, 700);
    } else {
      beginCaptureFromStart();
    }
  }

  btnDownloadExport.addEventListener("click", () => exportCurrentMedia(false));
  btnShareExport.addEventListener("click", () => exportCurrentMedia(true));
  btnShareNextArrow.addEventListener("click", () => exportCurrentMedia(true));

  // ============================================================
  // MAIN RENDER LOOP
  // ============================================================
  function computeCoverScale(srcW, srcH) {
    if (!srcW || !srcH) return [1, 1];
    const targetAspect = CANVAS_W / CANVAS_H;
    const srcAspect = srcW / srcH;
    if (srcAspect > targetAspect) {
      return [targetAspect / srcAspect, 1];
    }
    return [1, srcAspect / targetAspect];
  }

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
      styleMode: activeStyle ? activeStyle.shaderMode : -1,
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

  startCamera();
  requestAnimationFrame(frame);
})();
