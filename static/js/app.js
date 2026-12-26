/**
 * SmartCrop AI — Farmer-Friendly Dashboard & Plant Health Controller
 * Features:
 *  - Direct "Plant Identified" + "Problem / Condition" diagnosis (zero percentages/telemetry)
 *  - Always displays the top predicted plant & condition with symptoms, cure, and prevention tips
 *  - Auto-Detect Plant & Problem by default
 *  - Mobile Camera Capture (capture="environment") + Drag & Drop Upload
 *  - One-Tap Sample Leaves (/static/samples)
 *  - Live English / Hindi (EN | हिंदी) toggle across UI, crops, diseases & care tips
 *  - Save / Print Diagnosis Report
 *  - Recent Scans history (last 5 in localStorage, zero percentages)
 */

document.addEventListener("DOMContentLoaded", () => {
  const I18N = window.SMARTCROP_I18N;
  const LANG_STORAGE_KEY = "smartcrop_lang_v1";
  const RECENT_SCANS_KEY = "smartcrop_recent_scans_v2";
  const FARM_LOG_KEY = "smartcrop_farm_log_v1";
  const ACTIVE_PLOT_KEY = "smartcrop_active_plot_v1";
  const KNOWLEDGE_CACHE_KEY = "smartcrop_knowledge_cache_v1";
  const LAST_CITY_STORAGE_KEY = "smartcrop_last_city_v1";
  const FIELD_CONTRAST_STORAGE_KEY = "smartcrop_field_contrast_v1";
  const MAX_FARM_LOG = 50;

  let currentLang = "en";
  try {
    const savedLang = localStorage.getItem(LANG_STORAGE_KEY);
    if (savedLang === "hi" || savedLang === "en") currentLang = savedLang;
  } catch { }

  let isFieldContrast = false;
  try {
    isFieldContrast = localStorage.getItem(FIELD_CONTRAST_STORAGE_KEY) === "1";
  } catch { }

  let activeTabId = "detector";
  let activeInputMode = "photo"; // "photo" | "scout" | "symptoms"
  let activeResultTab = "cure";  // "cure" | "damage" | "weather"
  let selectedSymptomIds = new Set();
  let scoutSelectedFiles = [];
  let scoutBatchResults = [];
  let timelineChecked = new Set();
  let knowledgeEntries = [];
  let activeLibraryCategory = "all";
  let healthySampleByCrop = {
    "Bell Pepper": "/static/samples/sample_pepper_healthy.jpg"
  };
  let deferredInstallPrompt = null;
  let currentFile = null;
  let currentSampleId = null;
  let currentDisplayLabel = "";
  let currentOriginalImageSrc = "";
  let currentGradcamSrc = "";
  let currentSplitPos = 50;
  let isSpeaking = false;
  let shareResetTimer = null;
  let lastDiagnosisData = null;
  let lastSpokenSnapshot = null;
  let lastWeatherData = null;
  let lastLoadedSamples = [];
  let cropsCatalog = {};

  // ==========================================
  // 1. DOM Elements
  // ==========================================
  const sidebar = document.getElementById("sidebar");
  const sidebarBackdrop = document.getElementById("sidebar-backdrop");
  const btnMobileMenu = document.getElementById("btn-mobile-menu");
  const btnCloseSidebar = document.getElementById("btn-close-sidebar");
  const mobileActiveLabel = document.getElementById("mobile-active-label");
  const desktopActiveLabel = document.getElementById("desktop-active-label");
  const navItems = document.querySelectorAll(".sidebar-nav-item");
  const mobileBottomNavItems = document.querySelectorAll(".mobile-bnav-item");
  const tabSections = document.querySelectorAll(".tab-section");
  const gotoButtons = document.querySelectorAll("[data-goto-tab]");
  const langButtons = document.querySelectorAll(".lang-btn");
  const contrastToggleButtons = document.querySelectorAll("[data-contrast-toggle]");
  const installAppButtons = document.querySelectorAll("[data-install-app]");
  const cropQuickPills = document.querySelectorAll(".crop-pill");
  const resultTabButtons = document.querySelectorAll(".result-tab-btn");
  const resultTabPanels = document.querySelectorAll(".result-tab-panel");
  const timelineStepButtons = document.querySelectorAll("[data-tstep-btn]");

  // Mode Switcher, Field Scout & Symptom Checker Elements
  const intakeModeBadge = document.getElementById("intake-mode-badge");
  const btnModePhoto = document.getElementById("btn-mode-photo");
  const btnModeScout = document.getElementById("btn-mode-scout");
  const btnModeSymptoms = document.getElementById("btn-mode-symptoms");
  const photoScanView = document.getElementById("photo-scan-view");
  const fieldScoutView = document.getElementById("field-scout-view");
  const scoutDropzone = document.getElementById("scout-dropzone");
  const scoutFileInput = document.getElementById("scout-file-input");
  const btnScoutBrowse = document.getElementById("btn-scout-browse");
  const scoutSelectedBar = document.getElementById("scout-selected-bar");
  const scoutCountNote = document.getElementById("scout-count-note");
  const scoutPreviewGrid = document.getElementById("scout-preview-grid");
  const scoutValidationMsg = document.getElementById("scout-validation-msg");
  const btnScoutClear = document.getElementById("btn-scout-clear");
  const btnRunScout = document.getElementById("btn-run-scout");
  const scoutSummaryBanner = document.getElementById("scout-summary-banner");
  const scoutSummaryHeadline = document.getElementById("scout-summary-headline");
  const scoutSummaryAdvice = document.getElementById("scout-summary-advice");
  const scoutThumbsStrip = document.getElementById("scout-thumbs-strip");
  const symptomCheckerView = document.getElementById("symptom-checker-view");
  const symptomCropSelector = document.getElementById("symptom-crop-selector");
  const symptomChipsContainer = document.getElementById("symptom-chips-container");
  const symptomValidationMsg = document.getElementById("symptom-validation-msg");
  const btnClearSymptoms = document.getElementById("btn-clear-symptoms");
  const btnSymptomDiagnose = document.getElementById("btn-symptom-diagnose");

  // Upload & Camera Elements
  const dropzone = document.getElementById("dropzone");
  const fileInput = document.getElementById("file-input");
  const cameraInput = document.getElementById("camera-input");
  const btnBrowse = document.getElementById("btn-browse");
  const btnCamera = document.getElementById("btn-camera");
  const previewBox = document.getElementById("preview-box");
  const previewImg = document.getElementById("preview-img");
  const previewFilename = document.getElementById("preview-filename");
  const btnClearImg = document.getElementById("btn-clear-img");
  const btnAnalyze = document.getElementById("btn-analyze");
  const cropSelector = document.getElementById("crop-selector");
  const samplesContainer = document.getElementById("samples-container");

  // Diagnosis Result Elements (Zero Percentages)
  const emptyState = document.getElementById("empty-state");
  const loadingState = document.getElementById("loading-state");
  const noLeafState = document.getElementById("no-leaf-state");
  const btnSwitchToSymptoms = document.getElementById("btn-switch-to-symptoms");
  const btnTryAnotherPhoto = document.getElementById("btn-try-another-photo");
  const diagnosisDisplay = document.getElementById("diagnosis-display");
  const primaryCard = document.getElementById("primary-card");
  const btnVoiceReadout = document.getElementById("btn-voice-readout");
  const btnVoiceLabel = document.getElementById("btn-voice-label");
  const btnPrintReport = document.getElementById("btn-print-report");
  const btnShareSummary = document.getElementById("btn-share-summary");
  const btnShareLabel = document.getElementById("btn-share-label");
  const printDateVal = document.getElementById("print-date-val");
  const printLeafImg = document.getElementById("print-leaf-img");
  const printLeafWrap = document.getElementById("print-leaf-wrap");

  const resStatusTag = document.getElementById("res-status-tag");
  const resStatusIcon = document.getElementById("res-status-icon");
  const resStatusText = document.getElementById("res-status-text");
  const resPlantName = document.getElementById("res-plant-name");
  const resProblemName = document.getElementById("res-problem-name");

  // Severity Circular Gauge & Plant Mood Mascot Elements
  const severityCard = document.getElementById("severity-card");
  const severityStageBadge = document.getElementById("severity-stage-badge");
  const severityGaugeArc = document.getElementById("severity-gauge-arc");
  const gaugeStageTitle = document.getElementById("gauge-stage-title");
  const gaugeStageSub = document.getElementById("gauge-stage-sub");
  const plantMascotPanel = document.getElementById("plant-mascot-panel");
  const mascotHappySvg = document.getElementById("mascot-happy-svg");
  const mascotSadSvg = document.getElementById("mascot-sad-svg");
  const mascotMoodBadge = document.getElementById("mascot-mood-badge");
  const severityUrgencyNote = document.getElementById("severity-urgency-note");

  // Live Weather-Based Outbreak Risk Alert Elements (Open-Meteo)
  const weatherRiskCard = document.getElementById("weather-risk-card");
  const weatherRiskBadge = document.getElementById("weather-risk-badge");
  const weatherCityInput = document.getElementById("weather-city-input");
  const btnCheckWeather = document.getElementById("btn-check-weather");
  const btnUseLocation = document.getElementById("btn-use-location");
  const weatherStatusMsg = document.getElementById("weather-status-msg");
  const weatherResultBox = document.getElementById("weather-result-box");
  const weatherLocationLabel = document.getElementById("weather-location-label");
  const weatherTempVal = document.getElementById("weather-temp-val");
  const weatherHumidityVal = document.getElementById("weather-humidity-val");
  const weatherRainVal = document.getElementById("weather-rain-val");
  const weatherActionTip = document.getElementById("weather-action-tip");

  // Grad-CAM Interactive Before/After Split-Screen Slider Elements
  const xrayCard = document.getElementById("xray-card");
  const xrayCompareCanvas = document.getElementById("xray-compare-canvas");
  const xrayOriginalImg = document.getElementById("xray-original-img");
  const xrayOverlayImg = document.getElementById("xray-overlay-img");
  const xraySplitSlider = document.getElementById("xray-split-slider");
  const btnViewOriginal = document.getElementById("btn-view-original");
  const btnViewSplit = document.getElementById("btn-view-split");
  const btnViewXray = document.getElementById("btn-view-xray");
  const xrayLegend = document.getElementById("xray-legend");

  const cureCardTitle = document.getElementById("cure-card-title");
  const cureIconBox = document.getElementById("cure-icon-box");
  const resSymptoms = document.getElementById("res-symptoms");
  const resManagement = document.getElementById("res-management");
  const resSafeCare = document.getElementById("res-safe-care");
  const resPrevention = document.getElementById("res-prevention");

  // Recovery Timeline & Spray Mix Calculator Elements
  const timelineProgressBadge = document.getElementById("timeline-progress-badge");
  const tstepDay1Desc = document.getElementById("tstep-day1-desc");
  const tstepDay2Desc = document.getElementById("tstep-day2-desc");
  const tstepDay7Desc = document.getElementById("tstep-day7-desc");
  const sprayCalcBox = document.getElementById("spray-calc-box");
  const sprayAmountInput = document.getElementById("spray-amount-input");
  const sprayUnitSelect = document.getElementById("spray-unit-select");
  const sprayCalcOutput = document.getElementById("spray-calc-output");

  // Healthy Reference Leaf Comparison Elements
  const healthyRefCard = document.getElementById("healthy-ref-card");
  const healthyRefMatchBadge = document.getElementById("healthy-ref-match-badge");
  const healthyRefScannedImg = document.getElementById("healthy-ref-scanned-img");
  const healthyRefTargetLabel = document.getElementById("healthy-ref-target-label");
  const healthyRefTargetImg = document.getElementById("healthy-ref-target-img");
  const healthyRefTraits = document.getElementById("healthy-ref-traits");

  // My Farm Log Elements
  const recentScansList = document.getElementById("recent-scans-list");
  const recentScansCount = document.getElementById("recent-scans-count");
  const farmLogTally = document.getElementById("farm-log-tally");
  const farmPlotInput = document.getElementById("farm-plot-input");
  const btnExportCsv = document.getElementById("btn-export-csv");
  const btnClearHistory = document.getElementById("btn-clear-history");

  // Searchable Crop & Disease Library Elements
  const librarySearchInput = document.getElementById("library-search-input");
  const libraryCropFilter = document.getElementById("library-crop-filter");
  const libraryStatusPills = document.querySelectorAll(".lib-filter-pill");
  const libraryCountBadge = document.getElementById("library-count-badge");
  const libraryCardsGrid = document.getElementById("library-cards-grid");

  // Catalog & EDA Elements
  const cropsGrid = document.getElementById("crops-grid");
  const classSearch = document.getElementById("class-search");
  const edaCropBars = document.getElementById("eda-crop-bars");
  const overviewLimitationsList = document.getElementById("overview-limitations-list");

  // ==========================================
  // 2. Language Switching (EN | हिंदी)
  // ==========================================
  function t(key, fallback) {
    const val =
      (I18N && I18N.ui && I18N.ui[currentLang] && I18N.ui[currentLang][key]) ||
      (I18N && I18N.ui && I18N.ui.en && I18N.ui.en[key]);
    if (val !== undefined) return val;
    return fallback !== undefined ? fallback : key;
  }

  function applyLanguage(lang) {
    stopVoiceReadout();
    currentLang = lang === "hi" ? "hi" : "en";
    document.documentElement.lang = currentLang;

    try {
      localStorage.setItem(LANG_STORAGE_KEY, currentLang);
    } catch { }

    // Update toggle buttons
    langButtons.forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-lang") === currentLang);
    });

    // Translate all static [data-i18n] nodes (preserve readable text if a key is missing)
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      const translated = key ? t(key, null) : null;
      if (translated) el.textContent = translated;
    });

    // Translate localized input placeholders
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const key = el.getAttribute("data-i18n-placeholder");
      const translated = key ? t(key, null) : null;
      if (translated) el.setAttribute("placeholder", translated);
    });

    // Translate crop selector options while preserving value & selection
    if (cropSelector) {
      Array.from(cropSelector.options).forEach((opt) => {
        if (opt.value === "auto") {
          opt.textContent = t("cropAuto");
        } else {
          opt.textContent = I18N.translateCrop(opt.value, currentLang);
        }
      });
    }
    if (symptomCropSelector) {
      Array.from(symptomCropSelector.options).forEach((opt) => {
        opt.textContent = I18N.translateCrop(opt.value, currentLang);
      });
    }

    // Update active tab labels, intake mode badge, symptom chips & voice button label
    updateActiveTabHeaderLabels();
    updateIntakeBadgeForMode();
    renderSymptomChips();
    updateVoiceButtonUI();

    // Re-render sample leaf labels, recent scans, crop library, scout banner, and current diagnosis in chosen language
    if (lastLoadedSamples.length) renderSampleStrip(lastLoadedSamples);
    renderRecentScans();
    renderCropLibrary();
    if (scoutBatchResults.length) renderScoutSummaryBanner();
    if (lastDiagnosisData && diagnosisDisplay.style.display !== "none") {
      renderDiagnosis(lastDiagnosisData, { saveToHistory: false, preserveViewMode: true });
    }
  }

  langButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextLang = btn.getAttribute("data-lang");
      if (nextLang && nextLang !== currentLang) {
        applyLanguage(nextLang);
      }
    });
  });

  // ==========================================
  // 3. Sidebar Navigation & Mobile Drawer
  // ==========================================
  function openMobileSidebar() {
    if (!sidebar) return;
    sidebar.classList.add("open");
    if (sidebarBackdrop) sidebarBackdrop.classList.add("visible");
    if (btnMobileMenu) btnMobileMenu.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";
  }

  function closeMobileSidebar() {
    if (!sidebar) return;
    sidebar.classList.remove("open");
    if (sidebarBackdrop) sidebarBackdrop.classList.remove("visible");
    if (btnMobileMenu) btnMobileMenu.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
  }

  function updateActiveTabHeaderLabels() {
    const activeBtn = document.querySelector(`.sidebar-nav-item[data-tab="${activeTabId}"]`);
    if (!activeBtn) return;
    const labelKey = activeBtn.getAttribute("data-label-key");
    const labelText = labelKey ? t(labelKey) : activeBtn.textContent.trim();
    if (mobileActiveLabel) mobileActiveLabel.textContent = labelText;
    if (desktopActiveLabel) desktopActiveLabel.textContent = labelText;
  }

  function switchTab(tabId, updateHash = true) {
    const targetSection = document.getElementById(`tab-${tabId}`);
    if (!targetSection) return;
    activeTabId = tabId;

    navItems.forEach((btn) => {
      const isMatch = btn.getAttribute("data-tab") === tabId;
      btn.classList.toggle("active", isMatch);
      btn.setAttribute("aria-selected", isMatch ? "true" : "false");
    });

    mobileBottomNavItems.forEach((btn) => {
      const isMatch = btn.getAttribute("data-tab") === tabId;
      btn.classList.toggle("active", isMatch);
      btn.setAttribute("aria-selected", isMatch ? "true" : "false");
    });

    tabSections.forEach((sec) => {
      sec.classList.toggle("active", sec.id === `tab-${tabId}`);
    });

    updateActiveTabHeaderLabels();
    if (tabId === "library") {
      populateLibraryCropFilter();
      renderCropLibrary();
    }

    if (updateHash && window.history && window.history.replaceState) {
      window.history.replaceState(null, "", `#${tabId}`);
    }

    closeMobileSidebar();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (btnMobileMenu) btnMobileMenu.addEventListener("click", openMobileSidebar);
  if (btnCloseSidebar) btnCloseSidebar.addEventListener("click", closeMobileSidebar);
  if (sidebarBackdrop) sidebarBackdrop.addEventListener("click", closeMobileSidebar);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && sidebar && sidebar.classList.contains("open")) {
      closeMobileSidebar();
    }
  });

  navItems.forEach((btn) => {
    btn.addEventListener("click", () => {
      const tabId = btn.getAttribute("data-tab");
      if (tabId) switchTab(tabId);
    });
  });

  mobileBottomNavItems.forEach((btn) => {
    btn.addEventListener("click", () => {
      const tabId = btn.getAttribute("data-tab");
      if (tabId) switchTab(tabId);
    });
  });

  // High-Contrast Outdoor Field Mode
  function applyFieldContrast(enabled) {
    isFieldContrast = Boolean(enabled);
    document.body.classList.toggle("field-contrast", isFieldContrast);
    contrastToggleButtons.forEach((btn) => {
      btn.classList.toggle("active", isFieldContrast);
      btn.setAttribute("aria-pressed", isFieldContrast ? "true" : "false");
    });
    try {
      localStorage.setItem(FIELD_CONTRAST_STORAGE_KEY, isFieldContrast ? "1" : "0");
    } catch { }
  }

  contrastToggleButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      applyFieldContrast(!isFieldContrast);
    });
  });

  applyFieldContrast(isFieldContrast);

  // Visual Crop Selector Quick-Tap Pills synced with #crop-selector dropdown
  function syncCropQuickPills(selectedVal) {
    cropQuickPills.forEach((pill) => {
      pill.classList.toggle("active", pill.getAttribute("data-crop-val") === selectedVal);
    });
  }

  cropQuickPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      const val = pill.getAttribute("data-crop-val") || "auto";
      if (cropSelector) cropSelector.value = val;
      syncCropQuickPills(val);
    });
  });

  if (cropSelector) {
    cropSelector.addEventListener("change", () => {
      syncCropQuickPills(cropSelector.value || "auto");
    });
  }

  // 3-Tab Diagnosis Action Plan Switcher
  function switchResultTab(tabKey) {
    activeResultTab = ["cure", "damage", "weather"].includes(tabKey) ? tabKey : "cure";
    resultTabButtons.forEach((btn) => {
      const isMatch = btn.getAttribute("data-result-tab") === activeResultTab;
      btn.classList.toggle("active", isMatch);
      btn.setAttribute("aria-selected", isMatch ? "true" : "false");
    });
    resultTabPanels.forEach((panel) => {
      panel.classList.toggle("active", panel.id === `rtab-panel-${activeResultTab}`);
    });
  }

  resultTabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const tabKey = btn.getAttribute("data-result-tab");
      if (tabKey) switchResultTab(tabKey);
    });
  });

  gotoButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const tabId = btn.getAttribute("data-goto-tab");
      if (tabId) switchTab(tabId);
    });
  });

  const initialHash = window.location.hash.replace("#", "").trim();
  if (initialHash && document.getElementById(`tab-${initialHash}`)) {
    switchTab(initialHash, false);
  }

  // ==========================================
  // 4. Upload, Camera, Print & History Events
  // ==========================================
  initEvents();
  applyLanguage(currentLang);
  loadSamples();
  loadCatalogInfo();
  loadKnowledgeLibrary();

  function initEvents() {
    btnBrowse.addEventListener("click", (e) => {
      e.stopPropagation();
      fileInput.click();
    });

    if (btnCamera && cameraInput) {
      btnCamera.addEventListener("click", (e) => {
        e.stopPropagation();
        cameraInput.click();
      });

      cameraInput.addEventListener("change", (e) => {
        if (e.target.files && e.target.files[0]) {
          handleFileSelection(e.target.files[0]);
        }
      });
    }

    dropzone.addEventListener("click", (e) => {
      if (e.target.closest("#btn-browse") || e.target.closest("#btn-camera")) return;
      fileInput.click();
    });

    dropzone.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        fileInput.click();
      }
    });

    fileInput.addEventListener("change", (e) => {
      if (e.target.files && e.target.files[0]) {
        handleFileSelection(e.target.files[0]);
      }
    });

    ["dragenter", "dragover"].forEach((eventName) => {
      dropzone.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.classList.add("drag-over");
      });
    });

    ["dragleave", "drop"].forEach((eventName) => {
      dropzone.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.classList.remove("drag-over");
      });
    });

    dropzone.addEventListener("drop", (e) => {
      const dt = e.dataTransfer;
      if (dt.files && dt.files[0]) {
        handleFileSelection(dt.files[0]);
      }
    });

    window.addEventListener("paste", (e) => {
      if (!e.clipboardData || !e.clipboardData.items) return;
      const items = e.clipboardData.items;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf("image") !== -1) {
          const blob = items[i].getAsFile();
          if (blob) {
            switchTab("detector");
            handleFileSelection(blob);
          }
          break;
        }
      }
    });

    btnClearImg.addEventListener("click", resetSelection);
    btnAnalyze.addEventListener("click", analyzePlant);

    // Mode Switcher, Field Scout & Symptom Checker Events
    if (btnModePhoto) {
      btnModePhoto.addEventListener("click", () => switchInputMode("photo"));
    }
    if (btnModeScout) {
      btnModeScout.addEventListener("click", () => switchInputMode("scout"));
    }
    if (btnModeSymptoms) {
      btnModeSymptoms.addEventListener("click", () => switchInputMode("symptoms"));
    }
    if (btnScoutBrowse && scoutFileInput) {
      btnScoutBrowse.addEventListener("click", (e) => {
        e.stopPropagation();
        scoutFileInput.click();
      });
    }
    if (scoutDropzone && scoutFileInput) {
      scoutDropzone.addEventListener("click", (e) => {
        if (e.target.closest("#btn-scout-browse")) return;
        scoutFileInput.click();
      });
      ["dragenter", "dragover"].forEach((ev) => {
        scoutDropzone.addEventListener(ev, (e) => {
          e.preventDefault();
          e.stopPropagation();
          scoutDropzone.classList.add("drag-over");
        });
      });
      ["dragleave", "drop"].forEach((ev) => {
        scoutDropzone.addEventListener(ev, (e) => {
          e.preventDefault();
          e.stopPropagation();
          scoutDropzone.classList.remove("drag-over");
        });
      });
      scoutDropzone.addEventListener("drop", (e) => {
        if (e.dataTransfer && e.dataTransfer.files) {
          handleScoutFiles(e.dataTransfer.files);
        }
      });
      scoutFileInput.addEventListener("change", (e) => {
        if (e.target.files) {
          handleScoutFiles(e.target.files);
        }
      });
    }
    if (btnScoutClear) {
      btnScoutClear.addEventListener("click", clearScoutSelection);
    }
    if (btnRunScout) {
      btnRunScout.addEventListener("click", runFieldScoutBatch);
    }

    // Recovery Timeline & Spray Mix Calculator Events
    timelineStepButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-tstep-btn");
        if (!key) return;
        if (timelineChecked.has(key)) {
          timelineChecked.delete(key);
        } else {
          timelineChecked.add(key);
        }
        syncTimelineCheckStates();
      });
    });
    if (sprayAmountInput) {
      sprayAmountInput.addEventListener("input", updateSprayCalculator);
    }
    if (sprayUnitSelect) {
      sprayUnitSelect.addEventListener("change", () => {
        if (sprayAmountInput) {
          sprayAmountInput.value = sprayUnitSelect.value === "liters" ? "15" : "1";
        }
        updateSprayCalculator();
      });
    }

    // My Farm Log Plot Input & Export CSV Events
    if (farmPlotInput) {
      try {
        const savedPlot = localStorage.getItem(ACTIVE_PLOT_KEY);
        if (savedPlot) farmPlotInput.value = savedPlot;
      } catch { }
      farmPlotInput.addEventListener("input", () => {
        try {
          localStorage.setItem(ACTIVE_PLOT_KEY, farmPlotInput.value.trim());
        } catch { }
      });
    }
    if (btnExportCsv) {
      btnExportCsv.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        exportFarmLogCsv();
      });
    }

    // Searchable Crop & Disease Library Events
    if (librarySearchInput) {
      librarySearchInput.addEventListener("input", renderCropLibrary);
    }
    if (libraryCropFilter) {
      libraryCropFilter.addEventListener("change", renderCropLibrary);
    }
    libraryStatusPills.forEach((pill) => {
      pill.addEventListener("click", () => {
        activeLibraryCategory = pill.getAttribute("data-lib-cat") || "all";
        libraryStatusPills.forEach((p) => p.classList.toggle("active", p === pill));
        renderCropLibrary();
      });
    });

    // Offline PWA Install Prompt Handling
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      installAppButtons.forEach((btn) => {
        btn.style.display = "inline-flex";
      });
    });
    window.addEventListener("appinstalled", () => {
      deferredInstallPrompt = null;
      installAppButtons.forEach((btn) => {
        btn.style.display = "none";
      });
    });
    installAppButtons.forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!deferredInstallPrompt) return;
        deferredInstallPrompt.prompt();
        await deferredInstallPrompt.userChoice.catch(() => null);
        deferredInstallPrompt = null;
        installAppButtons.forEach((b) => {
          b.style.display = "none";
        });
      });
    });
    if (symptomCropSelector) {
      symptomCropSelector.addEventListener("change", () => {
        selectedSymptomIds.clear();
        if (symptomValidationMsg) symptomValidationMsg.style.display = "none";
        renderSymptomChips();
      });
    }
    if (btnClearSymptoms) {
      btnClearSymptoms.addEventListener("click", clearSelectedSymptoms);
    }
    if (btnSymptomDiagnose) {
      btnSymptomDiagnose.addEventListener("click", diagnoseBySymptoms);
    }
    if (btnSwitchToSymptoms) {
      btnSwitchToSymptoms.addEventListener("click", () => {
        switchInputMode("symptoms");
        if (noLeafState) noLeafState.style.display = "none";
        emptyState.style.display = "flex";
        if (symptomCropSelector) {
          symptomCropSelector.focus();
        }
        if (window.innerWidth <= 960 && symptomCheckerView) {
          symptomCheckerView.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    }
    if (btnTryAnotherPhoto) {
      btnTryAnotherPhoto.addEventListener("click", () => {
        resetSelection();
        switchInputMode("photo");
      });
    }

    if (xraySplitSlider) {
      xraySplitSlider.addEventListener("input", (e) => {
        updateXraySplit(Number(e.target.value));
      });
    }
    if (btnViewOriginal) {
      btnViewOriginal.addEventListener("click", () => updateXraySplit(100));
    }
    if (btnViewSplit) {
      btnViewSplit.addEventListener("click", () => updateXraySplit(50));
    }
    if (btnViewXray) {
      btnViewXray.addEventListener("click", () => updateXraySplit(0));
    }
    if (btnShareSummary) {
      btnShareSummary.addEventListener("click", shareDiagnosisSummary);
    }

    // Live Weather Outbreak Risk Alert Events (Open-Meteo)
    if (weatherCityInput) {
      try {
        const savedCity = localStorage.getItem(LAST_CITY_STORAGE_KEY);
        if (savedCity && !weatherCityInput.value) {
          weatherCityInput.value = savedCity;
        }
      } catch {}
      weatherCityInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          checkWeatherRiskByCity();
        }
      });
    }
    if (btnCheckWeather) {
      btnCheckWeather.addEventListener("click", checkWeatherRiskByCity);
    }
    if (btnUseLocation) {
      btnUseLocation.addEventListener("click", checkWeatherRiskByGeolocation);
    }
    if (btnVoiceReadout) {
      btnVoiceReadout.addEventListener("click", toggleVoiceReadout);
    }
    if ("speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
      window.addEventListener("beforeunload", stopVoiceReadout);
    }

    if (btnPrintReport) {
      btnPrintReport.addEventListener("click", () => {
        if (printDateVal) {
          printDateVal.textContent = new Date().toLocaleDateString(currentLang === "hi" ? "hi-IN" : undefined, {
            year: "numeric",
            month: "short",
            day: "numeric"
          });
        }
        const isSymptomOnly = lastDiagnosisData && lastDiagnosisData.source === "symptoms";
        const activeImgSrc = isSymptomOnly
          ? ""
          : (currentSplitPos < 50 && currentGradcamSrc
              ? currentGradcamSrc
              : (currentOriginalImageSrc || (previewImg && previewImg.src) || ""));
        if (printLeafImg && activeImgSrc) {
          printLeafImg.src = activeImgSrc;
          if (printLeafWrap) printLeafWrap.style.display = "block";
        } else if (printLeafWrap) {
          printLeafWrap.style.display = "none";
        }
        window.print();
      });
    }

    if (btnClearHistory) {
      btnClearHistory.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        clearRecentScans();
      });
    }

    if (classSearch) {
      classSearch.addEventListener("input", (e) => {
        filterCatalog(e.target.value.toLowerCase().trim());
      });
    }
  }

  // ==========================================
  // 5. File Handling & Preview
  // ==========================================
  function sanitizeFilename(name) {
    if (!name) return "Leaf Photo";
    if (name.startsWith("data:")) return "Pasted Photo";
    let clean = decodeURIComponent(name).split("/").pop().split("?")[0];
    if (clean.length > 28) {
      const ext = clean.includes(".") ? "." + clean.split(".").pop() : "";
      clean = clean.substring(0, 20) + "..." + ext;
    }
    return clean;
  }

  function handleFileSelection(file) {
    if (!file.type.match("image.*")) {
      alert(currentLang === "hi" ? "कृपया एक मान्य छवि फ़ाइल (JPG, PNG या WEBP) चुनें।" : "Please upload a valid image file (JPG, PNG, or WEBP).");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      alert(currentLang === "hi" ? "फ़ाइल का आकार 15MB से कम होना चाहिए।" : "File size exceeds 15MB limit.");
      return;
    }

    stopVoiceReadout();
    currentFile = file;
    currentSampleId = null;
    currentDisplayLabel = sanitizeFilename(file.name);
    currentGradcamSrc = "";
    currentSplitPos = 50;
    lastDiagnosisData = null;
    lastSpokenSnapshot = null;

    document.querySelectorAll(".sample-chip").forEach((chip) => chip.classList.remove("active"));

    // Clear any previous scan's Diagnosis Result immediately so stale results/images never linger
    diagnosisDisplay.style.display = "none";
    loadingState.style.display = "none";
    if (noLeafState) noLeafState.style.display = "none";
    emptyState.style.display = "flex";
    if (xrayCard) xrayCard.style.display = "none";
    if (btnVoiceReadout) btnVoiceReadout.style.display = "none";
    if (btnPrintReport) btnPrintReport.style.display = "none";

    const reader = new FileReader();
    reader.onload = (e) => {
      displayPreview(e.target.result, file.name);
    };
    reader.readAsDataURL(file);
  }

  function displayPreview(src, filename) {
    currentOriginalImageSrc = src || "";
    currentGradcamSrc = "";
    currentSplitPos = 50;
    previewImg.src = src;
    if (xrayOriginalImg) xrayOriginalImg.src = src || "";
    if (xrayOverlayImg) xrayOverlayImg.src = src || "";
    if (printLeafImg) printLeafImg.src = src || "";
    previewFilename.textContent = sanitizeFilename(filename);
    dropzone.style.display = "none";
    previewBox.style.display = "block";
  }

  function resetSelection() {
    stopVoiceReadout();
    currentFile = null;
    currentSampleId = null;
    currentDisplayLabel = "";
    currentOriginalImageSrc = "";
    currentGradcamSrc = "";
    currentSplitPos = 50;
    lastDiagnosisData = null;
    lastSpokenSnapshot = null;
    fileInput.value = "";
    if (cameraInput) cameraInput.value = "";
    if (cropSelector) cropSelector.value = "auto";
    syncCropQuickPills("auto");

    previewImg.src = "";
    previewBox.style.display = "none";
    dropzone.style.display = "block";

    document.querySelectorAll(".sample-chip").forEach((chip) => chip.classList.remove("active"));

    diagnosisDisplay.style.display = "none";
    loadingState.style.display = "none";
    if (noLeafState) noLeafState.style.display = "none";
    emptyState.style.display = "flex";
    if (xrayCard) xrayCard.style.display = "none";
    if (btnVoiceReadout) btnVoiceReadout.style.display = "none";
    if (btnPrintReport) btnPrintReport.style.display = "none";
  }

  // ==========================================
  // 5B. Mode Switcher (Photo / Field Scout / Symptoms) & Batch Multi-Leaf Scout
  // ==========================================
  function updateIntakeBadgeForMode() {
    if (!intakeModeBadge) return;
    if (activeInputMode === "symptoms") {
      intakeModeBadge.textContent = t("intakeBadgeSymptoms");
    } else if (activeInputMode === "scout") {
      intakeModeBadge.textContent = t("intakeBadgeScout");
    } else {
      intakeModeBadge.textContent = t("intakeBadge");
    }
  }

  function switchInputMode(mode) {
    activeInputMode = ["photo", "scout", "symptoms"].includes(mode) ? mode : "photo";
    const isPhoto = activeInputMode === "photo";
    const isScout = activeInputMode === "scout";
    const isSymptoms = activeInputMode === "symptoms";

    if (btnModePhoto) {
      btnModePhoto.classList.toggle("active", isPhoto);
      btnModePhoto.setAttribute("aria-selected", isPhoto ? "true" : "false");
    }
    if (btnModeScout) {
      btnModeScout.classList.toggle("active", isScout);
      btnModeScout.setAttribute("aria-selected", isScout ? "true" : "false");
    }
    if (btnModeSymptoms) {
      btnModeSymptoms.classList.toggle("active", isSymptoms);
      btnModeSymptoms.setAttribute("aria-selected", isSymptoms ? "true" : "false");
    }

    if (photoScanView) photoScanView.style.display = isPhoto ? "block" : "none";
    if (fieldScoutView) fieldScoutView.style.display = isScout ? "block" : "none";
    if (symptomCheckerView) symptomCheckerView.style.display = isSymptoms ? "block" : "none";

    updateIntakeBadgeForMode();
    if (isSymptoms) {
      renderSymptomChips();
    }
  }

  function handleScoutFiles(fileList) {
    const valid = Array.from(fileList || []).filter((f) => f.type && f.type.match("image.*"));
    scoutSelectedFiles = valid.slice(0, 6);
    if (scoutValidationMsg) scoutValidationMsg.style.display = "none";

    if (scoutSelectedFiles.length === 0) {
      if (scoutSelectedBar) scoutSelectedBar.style.display = "none";
      return;
    }

    if (scoutSelectedBar) scoutSelectedBar.style.display = "block";
    if (scoutCountNote) {
      scoutCountNote.textContent =
        currentLang === "hi"
          ? `${scoutSelectedFiles.length} पत्तियाँ चुनी गईं (अधिकतम 6)`
          : `${scoutSelectedFiles.length} leaf photo${scoutSelectedFiles.length > 1 ? "s" : ""} selected (2–6 recommended)`;
    }

    if (scoutPreviewGrid) {
      scoutPreviewGrid.innerHTML = "";
      scoutSelectedFiles.forEach((file) => {
        const cell = document.createElement("div");
        cell.className = "scout-preview-thumb";
        const img = document.createElement("img");
        img.alt = file.name;
        const reader = new FileReader();
        reader.onload = (ev) => {
          img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
        cell.appendChild(img);
        scoutPreviewGrid.appendChild(cell);
      });
    }
  }

  function clearScoutSelection() {
    scoutSelectedFiles = [];
    scoutBatchResults = [];
    if (scoutFileInput) scoutFileInput.value = "";
    if (scoutSelectedBar) scoutSelectedBar.style.display = "none";
    if (scoutPreviewGrid) scoutPreviewGrid.innerHTML = "";
    if (scoutValidationMsg) scoutValidationMsg.style.display = "none";
    if (scoutSummaryBanner) scoutSummaryBanner.style.display = "none";
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve) => {
      const r = new FileReader();
      r.onload = (e) => resolve(e.target.result || "");
      r.onerror = () => resolve("");
      r.readAsDataURL(file);
    });
  }

  async function runFieldScoutBatch() {
    if (scoutSelectedFiles.length < 2 || scoutSelectedFiles.length > 6) {
      if (scoutValidationMsg) scoutValidationMsg.style.display = "block";
      return;
    }

    stopVoiceReadout();
    emptyState.style.display = "none";
    diagnosisDisplay.style.display = "none";
    if (noLeafState) noLeafState.style.display = "none";
    loadingState.style.display = "flex";
    if (btnRunScout) btnRunScout.disabled = true;

    const loadingHeadingEl = loadingState.querySelector(".loading-heading");
    const results = [];

    try {
      for (let i = 0; i < scoutSelectedFiles.length; i++) {
        const file = scoutSelectedFiles[i];
        if (loadingHeadingEl) {
          loadingHeadingEl.textContent =
            currentLang === "hi"
              ? `फील्ड स्काउट: पत्ती ${i + 1} / ${scoutSelectedFiles.length} की जाँच...`
              : `Field Scout: Checking Leaf ${i + 1} of ${scoutSelectedFiles.length}...`;
        }

        const localPreview = await readFileAsDataUrl(file);
        const fd = new FormData();
        fd.append("file", file);
        fd.append("crop_filter", "auto");

        const resp = await fetch("/api/predict", { method: "POST", body: fd });
        if (!resp.ok) {
          throw new Error(`Leaf ${i + 1} scan failed (${resp.status})`);
        }
        const data = await resp.json();
        results.push({
          index: i,
          filename: file.name,
          localPreview,
          data
        });

        if (!data.no_leaf_detected) {
          const pred = data.prediction || {};
          const stLower = String(pred.status || "").toLowerCase();
          const stClass = stLower === "healthy" && String(pred.raw_class || "").toLowerCase().includes("healthy")
            ? "healthy"
            : "diseased";
          saveRecentScan(data, { statusClass: stClass, customThumb: localPreview, scanMode: "Field Scout" });
        }
      }

      scoutBatchResults = results;
      const firstValid = results.find((r) => !r.data.no_leaf_detected);

      if (!firstValid) {
        showNoLeafState();
        return;
      }

      currentOriginalImageSrc = firstValid.data.original_image || firstValid.localPreview || "";
      renderDiagnosis(firstValid.data, { saveToHistory: false, preserveViewMode: false, keepScoutBanner: true });
      renderScoutSummaryBanner(firstValid.index);
    } catch (err) {
      console.error("Field Scout batch error:", err);
      alert(
        currentLang === "hi"
          ? `फील्ड स्काउट जाँच पूरी नहीं हो सकी: ${err.message}`
          : `Field Scout could not finish: ${err.message}`
      );
      loadingState.style.display = "none";
      emptyState.style.display = "flex";
    } finally {
      if (loadingHeadingEl) loadingHeadingEl.textContent = t("loadingHeading");
      if (btnRunScout) btnRunScout.disabled = false;
    }
  }

  function renderScoutSummaryBanner(activeIndex = 0) {
    if (!scoutSummaryBanner || !scoutBatchResults.length) return;

    const validLeaves = scoutBatchResults.filter((r) => !r.data.no_leaf_detected);
    const totalValid = validLeaves.length;
    let healthyCount = 0;
    const diseaseCounts = {};

    validLeaves.forEach((item) => {
      const pred = item.data.prediction || {};
      const isH =
        String(pred.status || "").toLowerCase() === "healthy" &&
        String(pred.raw_class || "").toLowerCase().includes("healthy");
      if (isH) {
        healthyCount += 1;
      } else {
        const cond = I18N.translateCondition(pred.raw_class, pred.condition || "Disease", currentLang);
        diseaseCounts[cond] = (diseaseCounts[cond] || 0) + 1;
      }
    });

    const infectedCount = totalValid - healthyCount;
    const diseaseParts = Object.entries(diseaseCounts).map(([name, cnt]) => `${cnt} ${name}`);

    let headline = "";
    let advice = "";
    if (infectedCount === 0) {
      headline =
        currentLang === "hi"
          ? `${totalValid} में से ${healthyCount} पत्तियाँ स्वस्थ`
          : `${healthyCount} of ${totalValid} Leaves Healthy`;
      advice =
        currentLang === "hi"
          ? "पूरा प्लॉट स्वस्थ दिख रहा है — नियमित सिंचाई और साप्ताहिक निगरानी जारी रखें।"
          : "Field plot looks clear — continue routine root-zone watering and weekly scouting.";
    } else if (infectedCount <= Math.ceil(totalValid / 2)) {
      headline =
        currentLang === "hi"
          ? `${totalValid} में से ${healthyCount} स्वस्थ • ${diseaseParts.join(", ")} मिला`
          : `${healthyCount} of ${totalValid} Leaves Healthy • ${diseaseParts.join(", ")} Detected`;
      advice =
        currentLang === "hi"
          ? "केवल प्रभावित हिस्से में स्पॉट-ट्रीटमेंट करें और नीचे किसी भी पत्ती पर क्लिक करके पूरा इलाज देखें।"
          : "Spot-Treat Affected Zone Only — tap any leaf thumbnail below to inspect its full cure & AI X-Ray.";
    } else {
      headline =
        currentLang === "hi"
          ? `${totalValid} में से ${healthyCount} स्वस्थ • ${infectedCount} संक्रमित (${diseaseParts.join(", ")})`
          : `${healthyCount} of ${totalValid} Leaves Healthy • ${infectedCount} Infected (${diseaseParts.join(", ")})`;
      advice =
        currentLang === "hi"
          ? "पूरे प्लॉट में संक्रमण फैल रहा है — तुरंत पूरे क्षेत्र में लक्षित उपचार शुरू करें।"
          : "Widespread symptoms across sampled leaves — begin full-plot targeted treatment promptly.";
    }

    scoutSummaryBanner.classList.toggle("has-alert", infectedCount > 0);
    if (scoutSummaryHeadline) scoutSummaryHeadline.textContent = headline;
    if (scoutSummaryAdvice) scoutSummaryAdvice.textContent = advice;
    scoutSummaryBanner.style.display = "flex";

    if (scoutThumbsStrip) {
      scoutThumbsStrip.innerHTML = "";
      scoutBatchResults.forEach((item) => {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = `scout-leaf-chip${item.index === activeIndex ? " active" : ""}`;

        const isNoLeaf = Boolean(item.data.no_leaf_detected);
        const pred = item.data.prediction || {};
        const isHealthy =
          !isNoLeaf &&
          String(pred.status || "").toLowerCase() === "healthy" &&
          String(pred.raw_class || "").toLowerCase().includes("healthy");

        const dotClass = isNoLeaf ? "noleaf" : (isHealthy ? "healthy" : "diseased");
        const dotChar = isNoLeaf ? "?" : (isHealthy ? "✓" : "●");
        const shortLabel = isNoLeaf
          ? (currentLang === "hi" ? "पत्ती नहीं" : "No Leaf")
          : I18N.translateCondition(pred.raw_class, pred.condition || "Leaf", currentLang);

        chip.innerHTML = `
          <div class="scout-leaf-chip-img-wrap">
            <img src="${item.localPreview || item.data.original_image || ""}" alt="${shortLabel}">
            <span class="scout-chip-dot ${dotClass}">${dotChar}</span>
          </div>
          <span class="scout-chip-label" title="${shortLabel}">${shortLabel}</span>
        `;

        chip.addEventListener("click", () => {
          if (item.data.no_leaf_detected) return;
          currentOriginalImageSrc = item.data.original_image || item.localPreview || "";
          renderDiagnosis(item.data, { saveToHistory: false, preserveViewMode: false, keepScoutBanner: true });
          renderScoutSummaryBanner(item.index);
        });

        scoutThumbsStrip.appendChild(chip);
      });
    }
  }

  function renderSymptomChips() {
    if (!symptomChipsContainer || !symptomCropSelector || !I18N || !I18N.symptomCatalog) return;
    const crop = symptomCropSelector.value || "Tomato";
    const items = I18N.symptomCatalog[crop] || [];

    symptomChipsContainer.innerHTML = "";
    items.forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      const isSelected = selectedSymptomIds.has(item.id);
      btn.className = `symptom-chip${isSelected ? " selected" : ""}${item.isHealthy ? " is-healthy-chip" : ""}`;
      btn.setAttribute("aria-pressed", isSelected ? "true" : "false");

      const labelText = currentLang === "hi" ? item.hi : item.en;
      btn.innerHTML = `
        <span class="symptom-chip-box" aria-hidden="true">✓</span>
        <span class="symptom-chip-text">${labelText}</span>
      `;

      btn.addEventListener("click", () => {
        if (symptomValidationMsg) symptomValidationMsg.style.display = "none";
        if (selectedSymptomIds.has(item.id)) {
          selectedSymptomIds.delete(item.id);
        } else {
          if (item.isHealthy) {
            selectedSymptomIds.clear();
            selectedSymptomIds.add(item.id);
          } else {
            selectedSymptomIds.delete("healthy_green");
            selectedSymptomIds.add(item.id);
          }
        }
        renderSymptomChips();
      });

      symptomChipsContainer.appendChild(btn);
    });
  }

  function clearSelectedSymptoms() {
    selectedSymptomIds.clear();
    if (symptomValidationMsg) symptomValidationMsg.style.display = "none";
    renderSymptomChips();
  }

  async function diagnoseBySymptoms() {
    const crop = symptomCropSelector ? symptomCropSelector.value : "Tomato";
    const symptomsList = Array.from(selectedSymptomIds);

    if (symptomsList.length === 0) {
      if (symptomValidationMsg) symptomValidationMsg.style.display = "block";
      return;
    }

    stopVoiceReadout();
    emptyState.style.display = "none";
    diagnosisDisplay.style.display = "none";
    if (noLeafState) noLeafState.style.display = "none";
    loadingState.style.display = "flex";
    if (btnVoiceReadout) btnVoiceReadout.style.display = "none";
    if (btnPrintReport) btnPrintReport.style.display = "none";

    if (btnSymptomDiagnose) btnSymptomDiagnose.disabled = true;

    try {
      const response = await fetch("/api/diagnose-symptoms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ crop, symptoms: symptomsList })
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.detail || `Server error (${response.status})`);
      }

      const data = await response.json();
      currentDisplayLabel = `Symptom Check (${crop})`;
      currentOriginalImageSrc = "";
      currentGradcamSrc = "";
      renderDiagnosis(data, { saveToHistory: true, preserveViewMode: false });
    } catch (error) {
      // Offline PWA fallback using cached /api/knowledge
      const offlineResult = buildOfflineSymptomDiagnosis(crop, symptomsList);
      if (offlineResult) {
        currentDisplayLabel = `Symptom Check (${crop})`;
        currentOriginalImageSrc = "";
        currentGradcamSrc = "";
        renderDiagnosis(offlineResult, { saveToHistory: true, preserveViewMode: false });
      } else {
        console.error("Symptom diagnosis error:", error);
        alert(
          currentLang === "hi"
            ? `लक्षण जाँच पूरी नहीं हो सकी: ${error.message}`
            : `Could not complete symptom check: ${error.message}`
        );
        loadingState.style.display = "none";
        emptyState.style.display = "flex";
      }
    } finally {
      if (btnSymptomDiagnose) btnSymptomDiagnose.disabled = false;
    }
  }

  function buildOfflineSymptomDiagnosis(crop, symptomsList) {
    if (!knowledgeEntries.length) return null;
    const isHealthyPick = symptomsList.length === 1 && symptomsList[0] === "healthy_green";
    const cropEntries = knowledgeEntries.filter((e) => e.crop === crop);
    if (!cropEntries.length) return null;

    let match = null;
    if (isHealthyPick) {
      match = cropEntries.find((e) => e.category === "healthy") || cropEntries[0];
    } else {
      const diseased = cropEntries.filter((e) => e.category !== "healthy");
      match = diseased[0] || cropEntries[0];
    }
    const isHealthy = match.category === "healthy";
    return {
      source: "symptoms",
      no_leaf_detected: false,
      filename: `Offline Symptom Check (${crop})`,
      crop_summary: { top_crop: match.crop, display_name: match.crop },
      display_heading: { disease_title: match.condition },
      prediction: {
        raw_class: match.raw_class,
        crop: match.crop,
        condition: match.condition,
        status: match.status
      },
      agronomic_guidance: {
        symptoms: match.symptoms,
        management: match.management,
        prevention: match.prevention
      },
      severity_assessment: {
        stage_key: isHealthy ? "healthy" : (symptomsList.length >= 2 ? "moderate" : "early")
      }
    };
  }

  // ==========================================
  // 6. One-Tap Sample Leaf Strip
  // ==========================================
  const FALLBACK_SAMPLES = [
    { id: "sample_apple_scab.jpg", url: "/static/samples/sample_apple_scab.jpg", label: "Apple Scab", crop: "Apple" },
    { id: "sample_tomato_early_blight.jpg", url: "/static/samples/sample_tomato_early_blight.jpg", label: "Tomato Early Blight", crop: "Tomato" },
    { id: "sample_corn_common_rust.jpg", url: "/static/samples/sample_corn_common_rust.jpg", label: "Corn Common Rust", crop: "Corn (Maize)" },
    { id: "sample_pepper_healthy.jpg", url: "/static/samples/sample_pepper_healthy.jpg", label: "Healthy Bell Pepper", crop: "Bell Pepper" }
  ];

  async function loadSamples() {
    let samples = [];
    try {
      const res = await fetch("/api/samples");
      if (!res.ok) throw new Error("Failed to load samples");
      samples = await res.json();
    } catch {
      samples = FALLBACK_SAMPLES;
    }

    lastLoadedSamples = (samples && samples.length ? samples : FALLBACK_SAMPLES).slice(0, 4);
    (samples || FALLBACK_SAMPLES).forEach((s) => {
      if (s && s.crop && s.url && (String(s.id || "").toLowerCase().includes("healthy") || String(s.expected_class || "").toLowerCase().includes("healthy"))) {
        healthySampleByCrop[s.crop] = s.url;
      }
    });
    renderSampleStrip(lastLoadedSamples);
  }

  function renderSampleStrip(samples) {
    if (!samplesContainer) return;
    samplesContainer.innerHTML = "";

    samples.forEach((sample) => {
      const chip = document.createElement("div");
      chip.className = "sample-chip";
      if (currentSampleId === sample.id) chip.classList.add("active");
      chip.setAttribute("role", "button");
      chip.setAttribute("tabindex", "0");

      const displayLabel = currentLang === "hi" && I18N.samplesHi[sample.label]
        ? I18N.samplesHi[sample.label]
        : sample.label;
      const displayCrop = I18N.translateCrop(sample.crop, currentLang);

      chip.innerHTML = `
        <img src="${sample.url}" alt="${displayLabel}" loading="lazy">
        <div class="sample-meta">
          <div class="sample-name">${displayLabel}</div>
          <div class="sample-crop">${displayCrop}</div>
        </div>
      `;

      const selectAndRunSample = () => {
        document.querySelectorAll(".sample-chip").forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");

        currentSampleId = sample.id;
        currentFile = null;
        currentDisplayLabel = sample.label;
        fileInput.value = "";
        if (cameraInput) cameraInput.value = "";
        if (cropSelector) cropSelector.value = "auto";

        displayPreview(sample.url, displayLabel);
        analyzePlant();
      };

      chip.addEventListener("click", selectAndRunSample);
      chip.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          selectAndRunSample();
        }
      });

      samplesContainer.appendChild(chip);
    });
  }

  // ==========================================
  // 7. Prediction Request
  // ==========================================
  async function analyzePlant() {
    if (!currentFile && !currentSampleId) {
      alert(currentLang === "hi" ? "कृपया पहले पत्ती की फ़ोटो जोड़ें या नमूना पत्ती चुनें।" : "Please add a leaf photo or tap a sample leaf first.");
      return;
    }

    stopVoiceReadout();
    emptyState.style.display = "none";
    diagnosisDisplay.style.display = "none";
    if (noLeafState) noLeafState.style.display = "none";
    loadingState.style.display = "flex";
    if (btnVoiceReadout) btnVoiceReadout.style.display = "none";
    if (btnPrintReport) btnPrintReport.style.display = "none";

    btnAnalyze.disabled = true;
    btnAnalyze.innerHTML = `
      <span class="clinical-spinner" style="width: 15px; height: 15px; border-width: 2px; margin: 0; display: inline-block; border-color: rgba(255,255,255,0.35); border-top-color: #ffffff;"></span>
      <span>${t("btnAnalyzing")}</span>
    `;

    const formData = new FormData();
    if (currentFile) {
      formData.append("file", currentFile);
    } else if (currentSampleId) {
      formData.append("sample_name", currentSampleId);
    }
    if (cropSelector) {
      formData.append("crop_filter", cropSelector.value || "auto");
    }

    try {
      const response = await fetch("/api/predict", {
        method: "POST",
        body: formData
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.detail || `Server error (${response.status})`);
      }

      const data = await response.json();
      if (data.no_leaf_detected) {
        showNoLeafState();
      } else {
        renderDiagnosis(data, { saveToHistory: true });
      }
    } catch (error) {
      console.error("Prediction error:", error);
      alert(
        currentLang === "hi"
          ? `जाँच पूरी नहीं हो सकी: ${error.message}`
          : `Could not check this photo: ${error.message}`
      );
      loadingState.style.display = "none";
      emptyState.style.display = "flex";
    } finally {
      btnAnalyze.disabled = false;
      btnAnalyze.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="11" cy="11" r="8"/>
          <line x1="21" y1="21" x2="16.65" y2="16.65"/>
        </svg>
        <span data-i18n="btnAnalyze">${t("btnAnalyze")}</span>
      `;
    }
  }

  // ==========================================
  // 8. Interactive Split-Screen AI X-Ray Slider, Share Summary & Severity Meter
  // ==========================================
  function updateXraySplit(rawVal) {
    const hasXray = Boolean(currentGradcamSrc);
    const val = hasXray ? Math.min(100, Math.max(0, Math.round(Number(rawVal) || 0))) : 100;
    currentSplitPos = val;

    if (xrayCompareCanvas) {
      xrayCompareCanvas.style.setProperty("--split-pos", `${val}%`);
    }
    if (xraySplitSlider) {
      xraySplitSlider.value = String(val);
      xraySplitSlider.disabled = !hasXray;
    }
    if (btnViewOriginal) btnViewOriginal.classList.toggle("active", val >= 98);
    if (btnViewSplit) {
      btnViewSplit.disabled = !hasXray;
      btnViewSplit.classList.toggle("active", hasXray && val > 2 && val < 98);
    }
    if (btnViewXray) {
      btnViewXray.disabled = !hasXray;
      btnViewXray.classList.toggle("active", hasXray && val <= 2);
    }
    if (xrayLegend) {
      xrayLegend.style.display = hasXray ? "inline-flex" : "none";
    }
  }

  async function shareDiagnosisSummary() {
    if (!lastSpokenSnapshot) return;
    const { plantText, problemText, stageLabel, managementText } = lastSpokenSnapshot;
    const cleanMgmt = cleanTextForSpeech(managementText);

    const summaryText =
      currentLang === "hi"
        ? `SmartCrop AI जांच रिपोर्ट\nपौधा: ${plantText}\nसमस्या / रोग: ${problemText}\nनुकसान का स्तर: ${stageLabel}\nतुरंत इलाज: ${cleanMgmt}`
        : `SmartCrop AI Diagnosis Report\nPlant Identified: ${plantText}\nProblem / Condition: ${problemText}\nDamage Stage: ${stageLabel}\nImmediate Cure & Treatment: ${cleanMgmt}`;

    const flashCopied = () => {
      if (!btnShareLabel || !btnShareSummary) return;
      btnShareSummary.classList.add("is-copied");
      btnShareLabel.textContent = t("btnShareCopied");
      if (shareResetTimer) clearTimeout(shareResetTimer);
      shareResetTimer = setTimeout(() => {
        btnShareSummary.classList.remove("is-copied");
        btnShareLabel.textContent = t("btnShareSummary");
      }, 2200);
    };

    try {
      if (navigator.share) {
        await navigator.share({
          title: `SmartCrop AI — ${plantText}`,
          text: summaryText
        });
        return;
      }
    } catch (err) {
      if (err && err.name === "AbortError") return;
    }

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(summaryText);
        flashCopied();
        return;
      }
    } catch { }

    try {
      const ta = document.createElement("textarea");
      ta.value = summaryText;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      flashCopied();
    } catch {
      alert(summaryText);
    }
  }

  function renderSeverityMeter(severityData, isHealthy) {
    const sev = severityData || {};
    const validStages = ["healthy", "early", "moderate", "severe"];
    let stageKey = validStages.includes(sev.stage_key)
      ? sev.stage_key
      : (isHealthy ? "healthy" : "early");

    // Strictly enforce: a diseased plant must never show "Healthy (No Damage)"
    if (isHealthy) {
      stageKey = "healthy";
    } else if (stageKey === "healthy") {
      stageKey = "early";
    }

    // Circular radial gauge visual config: arc fill ratio + semantic color
    const GAUGE_CIRCUMFERENCE = 2 * Math.PI * 56; // r = 56 -> ~351.858
    const gaugeConfig = {
      healthy: { ratio: 1.00, color: "#16a34a" }, // Full green ring
      early: { ratio: 0.30, color: "#eab308" }, // 30% amber-yellow arc
      moderate: { ratio: 0.65, color: "#f97316" }, // 65% orange arc
      severe: { ratio: 0.90, color: "#dc2626" }  // 90% red arc
    };
    const cfg = gaugeConfig[stageKey] || gaugeConfig.early;

    const localized = I18N.translateSeverityStage(
      stageKey,
      sev.stage_label,
      sev.urgency_note,
      currentLang
    );

    if (severityCard) {
      severityCard.classList.remove("stage-healthy", "stage-early", "stage-moderate", "stage-severe");
      severityCard.classList.add(`stage-${stageKey}`);
    }
    if (severityStageBadge) {
      severityStageBadge.className = `severity-stage-badge stage-${stageKey}`;
      severityStageBadge.textContent = localized.label;
    }

    // Animate SVG circular donut arc
    if (severityGaugeArc) {
      severityGaugeArc.style.stroke = cfg.color;
      severityGaugeArc.style.strokeDasharray = `${GAUGE_CIRCUMFERENCE.toFixed(2)}`;
      // Briefly reset offset on fresh scan so the sweep animation feels responsive
      const targetOffset = GAUGE_CIRCUMFERENCE * (1 - cfg.ratio);
      requestAnimationFrame(() => {
        severityGaugeArc.style.strokeDashoffset = `${targetOffset.toFixed(2)}`;
      });
    }
    if (gaugeStageTitle) {
      gaugeStageTitle.textContent = localized.shortTitle || localized.label;
      gaugeStageTitle.style.color = cfg.color;
    }
    if (gaugeStageSub) {
      gaugeStageSub.textContent = localized.shortSub || "";
    }

    // Update Expressive Plant Mood Mascot (Happy vs. Sad)
    const isMoodHealthy = stageKey === "healthy";
    if (plantMascotPanel) {
      plantMascotPanel.classList.toggle("mood-healthy", isMoodHealthy);
      plantMascotPanel.classList.toggle("mood-sad", !isMoodHealthy);
    }
    if (mascotHappySvg) {
      mascotHappySvg.style.display = isMoodHealthy ? "flex" : "none";
    }
    if (mascotSadSvg) {
      mascotSadSvg.style.display = isMoodHealthy ? "none" : "flex";
    }
    if (mascotMoodBadge) {
      mascotMoodBadge.className = `mascot-mood-badge ${isMoodHealthy ? "mood-healthy" : "mood-sad"}`;
      mascotMoodBadge.setAttribute("data-i18n", isMoodHealthy ? "mascotHealthy" : "mascotNeedsCare");
      mascotMoodBadge.textContent = isMoodHealthy ? t("mascotHealthy") : t("mascotNeedsCare");
    }

    if (severityUrgencyNote) {
      severityUrgencyNote.textContent = localized.urgency;
    }

    return localized;
  }

  // ==========================================
  // 8B. Live Weather-Based Outbreak Risk Alert (Open-Meteo, No API Key)
  // ==========================================
  function setWeatherStatus(message, isError = false) {
    if (!weatherStatusMsg) return;
    weatherStatusMsg.textContent = message;
    weatherStatusMsg.classList.toggle("is-error", isError);
    weatherStatusMsg.style.display = message ? "block" : "none";
  }

  function setWeatherButtonsLoading(isLoading) {
    if (btnCheckWeather) btnCheckWeather.disabled = isLoading;
    if (btnUseLocation) btnUseLocation.disabled = isLoading;
  }

  async function fetchOpenMeteoForecast(lat, lon, displayLocation, isGpsLocation = false) {
    const forecastUrl =
      `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}` +
      `&longitude=${encodeURIComponent(lon)}` +
      `&current=temperature_2m,relative_humidity_2m,precipitation` +
      `&daily=precipitation_probability_max&timezone=auto`;

    const res = await fetch(forecastUrl);
    if (!res.ok) throw new Error(`Weather forecast failed (${res.status})`);
    const json = await res.json();

    const current = json.current || {};
    const daily = json.daily || {};
    const tempC = Number.isFinite(Number(current.temperature_2m))
      ? Math.round(Number(current.temperature_2m))
      : null;
    const humidity = Number.isFinite(Number(current.relative_humidity_2m))
      ? Math.round(Number(current.relative_humidity_2m))
      : null;
    const precipitation = Number(current.precipitation || 0);
    const rainProbRaw = Array.isArray(daily.precipitation_probability_max)
      ? daily.precipitation_probability_max[0]
      : 0;
    let rainChance = Number.isFinite(Number(rainProbRaw)) ? Math.round(Number(rainProbRaw)) : 0;
    if (precipitation > 0 && rainChance < 50) {
      rainChance = Math.max(rainChance, 60);
    }

    lastWeatherData = {
      locationName: displayLocation,
      isGpsLocation,
      tempC,
      humidity,
      rainChance,
      precipitation
    };

    renderWeatherSpreadRisk();
  }

  async function checkWeatherRiskByCity() {
    const city = weatherCityInput ? weatherCityInput.value.trim() : "";
    if (!city) {
      setWeatherStatus(t("weatherEnterCityErr"), true);
      if (weatherCityInput) weatherCityInput.focus();
      return;
    }

    try {
      localStorage.setItem(LAST_CITY_STORAGE_KEY, city);
    } catch {}

    setWeatherButtonsLoading(true);
    setWeatherStatus(t("weatherLoading"), false);

    try {
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`;
      const geoRes = await fetch(geoUrl);
      if (!geoRes.ok) throw new Error(`Geocoding failed (${geoRes.status})`);
      const geoJson = await geoRes.json();

      if (!geoJson.results || geoJson.results.length === 0) {
        setWeatherStatus(t("weatherNotFoundErr"), true);
        return;
      }

      const loc = geoJson.results[0];
      const parts = [loc.name, loc.admin1, loc.country].filter(Boolean);
      const displayLocation = parts.slice(0, 2).join(", ");
      await fetchOpenMeteoForecast(loc.latitude, loc.longitude, displayLocation, false);
    } catch (err) {
      console.error("Open-Meteo city lookup error:", err);
      setWeatherStatus(t("weatherFetchErr"), true);
    } finally {
      setWeatherButtonsLoading(false);
    }
  }

  function checkWeatherRiskByGeolocation() {
    if (!navigator.geolocation) {
      setWeatherStatus(t("weatherGeoUnsupported"), true);
      return;
    }

    setWeatherButtonsLoading(true);
    setWeatherStatus(t("weatherLocating"), false);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          setWeatherStatus(t("weatherLoading"), false);
          const lat = pos.coords.latitude;
          const lon = pos.coords.longitude;
          await fetchOpenMeteoForecast(lat, lon, t("weatherYourLocation"), true);
        } catch (err) {
          console.error("Open-Meteo geolocation forecast error:", err);
          setWeatherStatus(t("weatherFetchErr"), true);
        } finally {
          setWeatherButtonsLoading(false);
        }
      },
      () => {
        setWeatherButtonsLoading(false);
        setWeatherStatus(t("weatherGeoDenied"), true);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  }

  function evaluateWeatherSpreadRisk(weather, diagnosisData) {
    const pred = (diagnosisData && diagnosisData.prediction) || {};
    const rawClass = String(pred.raw_class || "").toLowerCase();
    const statusLower = String(pred.status || "").trim().toLowerCase();
    const isHealthy = statusLower === "healthy" && rawClass.includes("healthy");
    const isPestMite = statusLower.includes("pest") || rawClass.includes("spider_mite");
    const isViral =
      rawClass.includes("virus") ||
      rawClass.includes("greening") ||
      rawClass.includes("haunglongbing");
    const isFungalOrBacterial = !isHealthy && !isPestMite && !isViral;

    const tempC = Number(weather.tempC ?? 25);
    const humidity = Number(weather.humidity ?? 50);
    const rainChance = Number(weather.rainChance ?? 0);

    const tips = (I18N && I18N.weatherTips && I18N.weatherTips[currentLang === "hi" ? "hi" : "en"]) || {};

    // High Spread Risk: humidity >= 75% or rain probability >= 50%
    if (humidity >= 75 || rainChance >= 50) {
      let tip = tips.highFungal;
      if (isHealthy) {
        tip = tips.highHealthy;
      } else if (!isFungalOrBacterial) {
        tip = tips.highGeneral;
      }
      return {
        riskKey: "high",
        badgeText: t("weatherRiskHigh"),
        actionTip: tip
      };
    }

    // Moderate Spread Risk: humidity 55%–74%, moderate rain chance, or warm temperatures favoring pest/mites
    if ((humidity >= 55 && humidity <= 74) || (isPestMite && tempC >= 26)) {
      let tip = tips.moderateDisease;
      if (isHealthy) {
        tip = tips.moderateHealthy;
      } else if (isPestMite) {
        tip = tips.moderatePest;
      }
      return {
        riskKey: "moderate",
        badgeText: t("weatherRiskModerate"),
        actionTip: tip
      };
    }

    // Low Spread Risk: dry, clear conditions
    return {
      riskKey: "low",
      badgeText: t("weatherRiskLow"),
      actionTip: isHealthy ? tips.lowHealthy : tips.lowDisease
    };
  }

  function renderWeatherSpreadRisk() {
    if (!weatherRiskCard || !weatherResultBox) return;
    if (!lastWeatherData) {
      weatherRiskCard.classList.remove("risk-high", "risk-moderate", "risk-low");
      if (weatherRiskBadge) weatherRiskBadge.style.display = "none";
      weatherResultBox.style.display = "none";
      setWeatherStatus(t("weatherPrompt"), false);
      return;
    }

    const evaluation = evaluateWeatherSpreadRisk(lastWeatherData, lastDiagnosisData);
    weatherRiskCard.classList.remove("risk-high", "risk-moderate", "risk-low");
    weatherRiskCard.classList.add(`risk-${evaluation.riskKey}`);

    if (weatherRiskBadge) {
      weatherRiskBadge.className = `weather-risk-badge risk-${evaluation.riskKey}`;
      weatherRiskBadge.textContent = evaluation.badgeText;
      weatherRiskBadge.style.display = "inline-flex";
    }

    if (weatherLocationLabel) {
      weatherLocationLabel.textContent = lastWeatherData.isGpsLocation
        ? t("weatherYourLocation")
        : lastWeatherData.locationName;
    }
    if (weatherTempVal) {
      weatherTempVal.textContent = lastWeatherData.tempC !== null ? `${lastWeatherData.tempC}°C` : "--";
    }
    if (weatherHumidityVal) {
      weatherHumidityVal.textContent = lastWeatherData.humidity !== null ? `${lastWeatherData.humidity}%` : "--";
    }
    if (weatherRainVal) {
      weatherRainVal.textContent = `${lastWeatherData.rainChance}%`;
    }
    if (weatherActionTip) {
      weatherActionTip.textContent = evaluation.actionTip;
    }

    setWeatherStatus("", false);
    weatherResultBox.style.display = "flex";
  }

  function updateVoiceButtonUI() {
    if (!btnVoiceReadout) return;
    const speakerIcon = btnVoiceReadout.querySelector(".voice-icon-speaker");
    const stopIcon = btnVoiceReadout.querySelector(".voice-icon-stop");

    btnVoiceReadout.classList.toggle("is-speaking", isSpeaking);
    btnVoiceReadout.setAttribute("aria-pressed", isSpeaking ? "true" : "false");
    if (speakerIcon) speakerIcon.style.display = isSpeaking ? "none" : "inline-block";
    if (stopIcon) stopIcon.style.display = isSpeaking ? "inline-block" : "none";
    if (btnVoiceLabel) {
      btnVoiceLabel.textContent = isSpeaking ? t("btnStopListen") : t("btnListen");
    }
  }

  function stopVoiceReadout() {
    if ("speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch { }
    }
    isSpeaking = false;
    updateVoiceButtonUI();
  }

  function cleanTextForSpeech(text) {
    return String(text || "")
      .replace(/\s*\n+\s*/g, ". ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function toggleVoiceReadout() {
    if (!("speechSynthesis" in window)) {
      alert(
        currentLang === "hi"
          ? "आपका ब्राउज़र वॉइस रीडआउट (Speech Synthesis) का समर्थन नहीं करता है।"
          : "Your browser does not support built-in voice readout."
      );
      return;
    }

    if (isSpeaking) {
      stopVoiceReadout();
      return;
    }

    if (!lastSpokenSnapshot) return;

    const { plantText, problemText, stageLabel, stageUrgency, managementText } = lastSpokenSnapshot;
    const cleanMgmt = cleanTextForSpeech(managementText);
    const cleanUrgency = cleanTextForSpeech(stageUrgency);

    let script = "";
    if (currentLang === "hi") {
      script =
        `पहचाना गया पौधा: ${plantText}। ` +
        `समस्या या रोग: ${problemText}। ` +
        `नुकसान का स्तर: ${stageLabel}। ` +
        `${cleanUrgency} ` +
        `तुरंत इलाज और उपचार: ${cleanMgmt}।`;
    } else {
      script =
        `Plant identified: ${plantText}. ` +
        `Problem or condition: ${problemText}. ` +
        `Leaf damage stage: ${stageLabel}. ` +
        `${cleanUrgency} ` +
        `Immediate cure and treatment: ${cleanMgmt}.`;
    }

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(script);
      const targetLang = currentLang === "hi" ? "hi-IN" : "en-US";
      utterance.lang = targetLang;
      utterance.rate = currentLang === "hi" ? 0.96 : 1.0;

      const voices = window.speechSynthesis.getVoices() || [];
      if (voices.length > 0) {
        let exactVoice = null;
        if (currentLang === "hi") {
          exactVoice =
            voices.find((v) => v.lang && v.lang.toLowerCase() === "hi-in") ||
            voices.find((v) => v.lang && v.lang.toLowerCase().startsWith("hi"));
        } else {
          exactVoice =
            voices.find((v) => v.lang && v.lang.toLowerCase() === "en-in") ||
            voices.find((v) => v.lang && v.lang.toLowerCase() === "en-us") ||
            voices.find((v) => v.lang && v.lang.toLowerCase().startsWith("en"));
        }
        if (exactVoice) {
          utterance.voice = exactVoice;
          utterance.lang = exactVoice.lang;
        }
      }

      utterance.onstart = () => {
        isSpeaking = true;
        updateVoiceButtonUI();
      };
      utterance.onend = () => {
        isSpeaking = false;
        updateVoiceButtonUI();
      };
      utterance.onerror = () => {
        isSpeaking = false;
        updateVoiceButtonUI();
      };

      isSpeaking = true;
      updateVoiceButtonUI();
      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.warn("Speech synthesis error:", err);
      isSpeaking = false;
      updateVoiceButtonUI();
    }
  }

  // ==========================================
  // 9. Direct "Plant + Problem" Diagnosis Renderer (Zero Percentages)
  // ==========================================
  function formatMultilineHtml(text) {
    return String(text || "--")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\n/g, "<br><br>");
  }

  function showNoLeafState() {
    stopVoiceReadout();
    lastDiagnosisData = null;
    lastSpokenSnapshot = null;
    loadingState.style.display = "none";
    emptyState.style.display = "none";
    diagnosisDisplay.style.display = "none";
    if (btnVoiceReadout) btnVoiceReadout.style.display = "none";
    if (btnPrintReport) btnPrintReport.style.display = "none";
    if (noLeafState) {
      noLeafState.style.display = "flex";
      if (window.innerWidth <= 960) {
        noLeafState.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  }

  function renderDiagnosis(data, options = { saveToHistory: false, preserveViewMode: false }) {
    lastDiagnosisData = data;
    loadingState.style.display = "none";
    if (noLeafState) noLeafState.style.display = "none";
    diagnosisDisplay.style.display = "block";
    if (btnVoiceReadout) {
      btnVoiceReadout.style.display = "inline-flex";
      updateVoiceButtonUI();
    }
    if (btnPrintReport) btnPrintReport.style.display = "inline-flex";

    const pred = data.prediction || {};
    const rawClass = pred.raw_class || "";
    const statusLower = String(pred.status || "").trim().toLowerCase();
    const isHealthy = statusLower === "healthy" && rawClass.toLowerCase().includes("healthy");

    primaryCard.classList.remove("is-diseased");

    if (cureCardTitle) cureCardTitle.textContent = t("secCure");
    if (cureIconBox) cureIconBox.style.background = "var(--primary)";

    const cropRaw = pred.crop || data.crop_summary?.display_name || data.crop_summary?.top_crop || "Unknown";
    const plantText = I18N.translateCrop(cropRaw, currentLang);
    const problemText = I18N.translateCondition(
      rawClass,
      pred.condition || data.display_heading?.disease_title || "Condition",
      currentLang
    );

    let statusClass = "healthy";
    let statusIcon = "✓";
    let statusLabel = t("statusHealthy");

    if (isHealthy) {
      statusClass = "healthy";
      statusIcon = "✓";
      statusLabel = t("statusHealthy");
    } else {
      primaryCard.classList.add("is-diseased");
      statusClass = "diseased";
      statusIcon = "●";
      statusLabel = t("statusDiseased");
    }

    let symptomsText = "";
    let managementText = "";
    let preventionText = "";

    if (currentLang === "hi") {
      const hiCare = I18N.getHindiCareGuide(rawClass, pred.status);
      symptomsText = hiCare.symptoms;
      managementText = hiCare.management;
      preventionText = hiCare.prevention;
    } else {
      symptomsText = data.agronomic_guidance?.symptoms || "--";
      managementText = data.agronomic_guidance?.management || "--";
      preventionText = data.agronomic_guidance?.prevention || "--";
    }

    resStatusTag.className = `status-indicator ${statusClass}`;
    resStatusIcon.textContent = statusIcon;
    resStatusText.textContent = statusLabel;
    resPlantName.textContent = plantText;
    resProblemName.textContent = problemText;

    // Render Leaf Damage Severity & Stage Meter
    const severityLocalized = renderSeverityMeter(data.severity_assessment, isHealthy);

    // Refresh Local Weather Spread Risk card for this newly diagnosed plant/condition
    renderWeatherSpreadRisk();

    // Sync original image & Grad-CAM Before/After Split Slider for photo scans; hide for symptom-only checks
    const isSymptomOnly = data.source === "symptoms";
    if (isSymptomOnly) {
      currentOriginalImageSrc = "";
      currentGradcamSrc = "";
      if (xrayCard) xrayCard.style.display = "none";
    } else {
      if (data.original_image) {
        currentOriginalImageSrc = data.original_image;
      }
      currentGradcamSrc = data.gradcam_overlay || "";
      const resolvedOriginal = currentOriginalImageSrc || (previewImg && previewImg.src) || "";
      if (xrayCard) {
        if (resolvedOriginal) {
          xrayCard.style.display = "flex";
          if (xrayOriginalImg) xrayOriginalImg.src = resolvedOriginal;
          if (xrayOverlayImg) xrayOverlayImg.src = currentGradcamSrc || resolvedOriginal;
          const nextSplit = options && options.preserveViewMode
            ? currentSplitPos
            : (currentGradcamSrc ? 50 : 100);
          updateXraySplit(nextSplit);
        } else {
          xrayCard.style.display = "none";
        }
      }
    }

    resSymptoms.innerHTML = formatMultilineHtml(symptomsText);
    resManagement.innerHTML = formatMultilineHtml(managementText);
    if (resSafeCare) {
      resSafeCare.innerHTML = formatMultilineHtml(
        isHealthy ? t("safeCareHealthyText") : t("safeCareDiseaseText")
      );
    }
    resPrevention.innerHTML = formatMultilineHtml(preventionText);

    // Hide Field Scout banner on normal single-leaf / symptom checks
    if (!(options && options.keepScoutBanner)) {
      if (scoutSummaryBanner) scoutSummaryBanner.style.display = "none";
    }

    // Update Recovery Timeline & Spray Mix Calculator
    if (!(options && options.preserveViewMode)) {
      timelineChecked.clear();
    }
    renderRecoveryTimelineAndCalculator(isHealthy, rawClass, pred.status);

    // Update Side-by-Side Healthy Reference Leaf Comparison (in Damage & AI X-Ray tab)
    renderHealthyReferenceCard(cropRaw, isSymptomOnly ? "" : (currentOriginalImageSrc || (previewImg && previewImg.src) || ""));

    // Default to Tab 1 (Cure & Spray Plan) on new diagnosis, preserve current tab on language toggle
    switchResultTab(options && options.preserveViewMode ? activeResultTab : "cure");

    lastSpokenSnapshot = {
      plantText,
      problemText,
      stageLabel: severityLocalized.label,
      stageUrgency: severityLocalized.urgency,
      managementText
    };

    if (options && options.saveToHistory) {
      saveRecentScan(data, { statusClass });
    }

    if (window.innerWidth <= 960) {
      diagnosisDisplay.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  // ==========================================
  // 9A. Recovery Timeline, Spray Mix Calculator & Healthy Reference Leaf
  // ==========================================
  function syncTimelineCheckStates() {
    let doneCount = 0;
    timelineStepButtons.forEach((btn) => {
      const key = btn.getAttribute("data-tstep-btn");
      const isDone = timelineChecked.has(key);
      if (isDone) doneCount += 1;
      btn.setAttribute("aria-pressed", isDone ? "true" : "false");
      const card = btn.closest(".timeline-step-card");
      if (card) card.classList.toggle("completed", isDone);
    });
    if (timelineProgressBadge) {
      timelineProgressBadge.textContent =
        currentLang === "hi" ? `${doneCount} / 3 पूर्ण` : `${doneCount} / 3 Done`;
    }
  }

  function renderRecoveryTimelineAndCalculator(isHealthy, rawClass, statusStr) {
    if (tstepDay1Desc) {
      tstepDay1Desc.textContent = isHealthy ? t("tDay1DescHealthy") : t("tDay1DescDisease");
    }
    if (tstepDay2Desc) {
      tstepDay2Desc.textContent = isHealthy ? t("tDay2DescHealthy") : t("tDay2DescDisease");
    }
    if (tstepDay7Desc) {
      tstepDay7Desc.textContent = isHealthy ? t("tDay7DescHealthy") : t("tDay7DescDisease");
    }
    syncTimelineCheckStates();

    if (sprayCalcBox) {
      sprayCalcBox.style.display = isHealthy ? "none" : "flex";
    }
    if (!isHealthy) {
      updateSprayCalculator(rawClass, statusStr);
    }
  }

  function updateSprayCalculator(optRawClass, optStatus) {
    if (!sprayCalcOutput || !sprayAmountInput || !sprayUnitSelect) return;
    const pred = (lastDiagnosisData && lastDiagnosisData.prediction) || {};
    const rc = String(optRawClass || pred.raw_class || "").toLowerCase();
    const st = String(optStatus || pred.status || "").toLowerCase();

    const amount = Math.max(0.5, Number(sprayAmountInput.value) || 15);
    const unit = sprayUnitSelect.value || "liters";

    let totalLiters = amount;
    let tanksNoteEn = "";
    let tanksNoteHi = "";
    if (unit === "acres") {
      totalLiters = Math.round(amount * 200);
      const tanks = (totalLiters / 15).toFixed(1);
      tanksNoteEn = ` (≈ ${tanks} × 15L knapsack tanks)`;
      tanksNoteHi = ` (लगभग ${tanks} × 15L टंकी)`;
    } else if (unit === "bigha") {
      totalLiters = Math.round(amount * 120);
      const tanks = (totalLiters / 15).toFixed(1);
      tanksNoteEn = ` (≈ ${tanks} × 15L knapsack tanks)`;
      tanksNoteHi = ` (लगभग ${tanks} × 15L टंकी)`;
    }

    const neemMl = Math.round(totalLiters * 3); // 3 mL/L standard neem oil
    let treatmentLineEn = "";
    let treatmentLineHi = "";

    if (st.includes("pest") || rc.includes("spider_mite")) {
      const soapMl = Math.round(totalLiters * 5);
      treatmentLineEn = `<strong>Organic Mite Spray:</strong> ${neemMl} mL Neem Oil (3 mL/L) OR ${soapMl} mL Insecticidal Soap (5 mL/L)`;
      treatmentLineHi = `<strong>जैविक माइट स्प्रे:</strong> ${neemMl} मि.ली. नीम तेल (3 मि.ली./ली.) या ${soapMl} मि.ली. कीटनाशक साबुन`;
    } else if (rc.includes("virus") || rc.includes("greening") || rc.includes("haunglongbing")) {
      treatmentLineEn = `<strong>Vector Control Spray:</strong> ${neemMl} mL Neem Oil (3 mL/L) to deter whiteflies/psyllids (remove heavily infected plants)`;
      treatmentLineHi = `<strong>वाहक कीट नियंत्रण:</strong> सफेद मक्खी/सिला रोकने के लिए ${neemMl} मि.ली. नीम तेल (3 मि.ली./ली.)`;
    } else if (rc.includes("bacterial")) {
      const copperG = Math.round(totalLiters * 2.5);
      treatmentLineEn = `<strong>Copper Bactericide Mix:</strong> ${copperG} g Copper Oxychloride / Fixed Copper (2.5 g/L) + ${neemMl} mL Neem Oil (optional organic alternative)`;
      treatmentLineHi = `<strong>कॉपर जीवाणुनाशी घोल:</strong> ${copperG} ग्राम कॉपर ऑक्सीक्लोराइड (2.5 ग्रा./ली.) या ${neemMl} मि.ली. नीम तेल`;
    } else if (rc.includes("powdery_mildew")) {
      const sulfurG = Math.round(totalLiters * 2.5);
      treatmentLineEn = `<strong>Mildew Treatment Mix:</strong> ${sulfurG} g Wettable Sulfur / Potassium Bicarbonate (2.5 g/L) OR ${neemMl} mL Neem Oil (3 mL/L)`;
      treatmentLineHi = `<strong>पाउडरी मिल्ड्यू घोल:</strong> ${sulfurG} ग्राम घुलनशील सल्फर (2.5 ग्रा./ली.) या ${neemMl} मि.ली. नीम तेल`;
    } else {
      const fungG = Math.round(totalLiters * 2);
      treatmentLineEn = `<strong>Standard Fungicide Mix:</strong> ${fungG} g Mancozeb / Chlorothalonil / Copper (2 g/L) &bull; <strong>Organic Option:</strong> ${neemMl} mL Neem Oil (3 mL/L)`;
      treatmentLineHi = `<strong>मानक फफूंदनाशी घोल:</strong> ${fungG} ग्राम मैंकोज़ेब / कॉपर (2 ग्रा./ली.) &bull; <strong>जैविक विकल्प:</strong> ${neemMl} मि.ली. नीम तेल`;
    }

    if (currentLang === "hi") {
      sprayCalcOutput.innerHTML =
        `<strong>कुल पानी:</strong> ${totalLiters} लीटर${tanksNoteHi}<br>${treatmentLineHi}`;
    } else {
      sprayCalcOutput.innerHTML =
        `<strong>Total Water Volume:</strong> ${totalLiters} L${tanksNoteEn}<br>${treatmentLineEn}`;
    }
  }

  function renderHealthyReferenceCard(cropRaw, scannedImgSrc) {
    if (!healthyRefCard) return;
    if (!scannedImgSrc) {
      healthyRefCard.style.display = "none";
      return;
    }

    const exactSampleUrl = healthySampleByCrop[cropRaw] || "";
    const refImgUrl = exactSampleUrl || "/static/samples/sample_pepper_healthy.jpg";
    const cropLabel = I18N.translateCrop(cropRaw, currentLang);

    if (healthyRefScannedImg) healthyRefScannedImg.src = scannedImgSrc;
    if (healthyRefTargetImg) healthyRefTargetImg.src = refImgUrl;
    if (healthyRefMatchBadge) {
      healthyRefMatchBadge.textContent = exactSampleUrl
        ? t("healthyRefExactBadge")
        : t("healthyRefGuideBadge");
    }
    if (healthyRefTargetLabel) {
      healthyRefTargetLabel.textContent = exactSampleUrl
        ? (currentLang === "hi" ? `स्वस्थ ${cropLabel} पत्ती` : `Healthy ${cropLabel} Reference`)
        : t("healthyRefTarget");
    }

    const healthyKb = knowledgeEntries.find(
      (e) => e.crop === cropRaw && e.category === "healthy"
    );
    if (healthyRefTraits) {
      if (currentLang === "hi") {
        healthyRefTraits.textContent =
          `स्वस्थ ${cropLabel} पत्ती की पहचान: एक समान गहरा हरा रंग, साफ़ किनारे और किसी भी प्रकार के धब्बे, पीले घेरे, सफेद पाउडर या मुड़ाव का न होना।`;
      } else {
        healthyRefTraits.textContent = healthyKb && healthyKb.symptoms
          ? `Healthy ${cropLabel} traits: ${healthyKb.symptoms}`
          : `Healthy ${cropLabel} leaves show uniform rich green color, smooth intact margins, and no necrotic spots, rings, rust pustules, or curling.`;
      }
    }

    healthyRefCard.style.display = "flex";
  }

  // ==========================================
  // 9B. "My Farm Log" Scan History with Plot Tags & CSV Export (Zero Percentages)
  // ==========================================
  function getFarmLog() {
    try {
      let raw = localStorage.getItem(FARM_LOG_KEY);
      if (!raw) {
        // One-time migration from legacy recent scans key
        const legacy = localStorage.getItem(RECENT_SCANS_KEY);
        if (legacy) {
          localStorage.setItem(FARM_LOG_KEY, legacy);
          raw = legacy;
        }
      }
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.slice(0, MAX_FARM_LOG) : [];
    } catch {
      return [];
    }
  }

  function persistFarmLog(entries) {
    const trimmed = entries.slice(0, MAX_FARM_LOG);
    try {
      localStorage.setItem(FARM_LOG_KEY, JSON.stringify(trimmed));
    } catch {
      const compact = trimmed.map((item) => {
        if (!item.fullResult) return item;
        const { gradcam_overlay, original_image, ...restResult } = item.fullResult;
        return { ...item, fullResult: restResult };
      });
      localStorage.setItem(FARM_LOG_KEY, JSON.stringify(compact));
    }
  }

  function createThumbnailDataUrl(imgEl) {
    try {
      if (!imgEl || !imgEl.complete || !imgEl.naturalWidth) return "";
      const canvas = document.createElement("canvas");
      const size = 64;
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      const minDim = Math.min(imgEl.naturalWidth, imgEl.naturalHeight);
      const sx = (imgEl.naturalWidth - minDim) / 2;
      const sy = (imgEl.naturalHeight - minDim) / 2;
      ctx.drawImage(imgEl, sx, sy, minDim, minDim, 0, 0, size, size);
      return canvas.toDataURL("image/jpeg", 0.65);
    } catch {
      return "";
    }
  }

  function saveRecentScan(data, meta) {
    try {
      const pred = data.prediction || {};
      const defaultPlot = (farmPlotInput && farmPlotInput.value.trim()) || "Main Plot";
      const sevStage = data.severity_assessment?.stage_label || (meta.statusClass === "healthy" ? "Healthy (No Damage)" : "Early Stage (Mild)");

      const entry = {
        id: Date.now() + Math.floor(Math.random() * 1000),
        timestamp: new Date().toISOString(),
        plotTag: defaultPlot,
        scanMode: meta.scanMode || (data.source === "symptoms" ? "Symptom Check" : "Photo Scan"),
        label: currentDisplayLabel || sanitizeFilename(data.filename),
        cropRaw: pred.crop || data.crop_summary?.top_crop || "",
        rawClass: pred.raw_class || "",
        conditionEn: pred.condition || data.display_heading?.disease_title || "",
        severityStage: sevStage,
        cureSummary: data.agronomic_guidance?.management || "",
        statusClass: meta.statusClass,
        thumbnail: meta.customThumb || (data.source === "symptoms" ? "" : createThumbnailDataUrl(previewImg)),
        fullResult: data
      };

      const history = getFarmLog();
      history.unshift(entry);
      persistFarmLog(history);
      renderRecentScans();
    } catch (err) {
      console.warn("Could not save Farm Log entry:", err);
    }
  }

  function updateEntryPlotTag(entryId, newTag) {
    const history = getFarmLog();
    const target = history.find((item) => item.id === entryId);
    if (!target) return;
    target.plotTag = newTag.trim() || "Main Plot";
    persistFarmLog(history);
  }

  function exportFarmLogCsv() {
    const history = getFarmLog();
    if (!history.length) return;

    const csvEscape = (val) => `"${String(val || "").replace(/\r?\n/g, " ").replace(/"/g, '""')}"`;
    const headers = [
      "Date",
      "Time",
      "Plot Name",
      "Plant Identified",
      "Problem / Condition",
      "Status",
      "Severity Stage",
      "Scan Mode",
      "Immediate Cure & Treatment"
    ];

    const rows = history.map((entry) => {
      const dt = new Date(entry.timestamp);
      const dateStr = isNaN(dt) ? "" : dt.toLocaleDateString("en-CA");
      const timeStr = isNaN(dt) ? "" : dt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      const statusTxt = entry.statusClass === "healthy" ? "Healthy" : "Disease Detected";
      return [
        dateStr,
        timeStr,
        entry.plotTag || "Main Plot",
        entry.cropRaw || "Unknown",
        entry.conditionEn || "Condition",
        statusTxt,
        entry.severityStage || "--",
        entry.scanMode || "Photo Scan",
        entry.cureSummary || entry.fullResult?.agronomic_guidance?.management || ""
      ].map(csvEscape).join(",");
    });

    const csvContent = "\uFEFF" + [headers.map(csvEscape).join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const today = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `smartcrop_farm_log_${today}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function clearRecentScans() {
    try {
      localStorage.removeItem(FARM_LOG_KEY);
      localStorage.removeItem(RECENT_SCANS_KEY);
    } catch { }
    renderRecentScans();
  }

  function formatScanTime(isoStr) {
    try {
      const date = new Date(isoStr);
      return date.toLocaleString(currentLang === "hi" ? "hi-IN" : undefined, {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit"
      });
    } catch {
      return "";
    }
  }

  function getStatusLabelByClass(statusClass) {
    if (statusClass === "healthy") return t("statusHealthy");
    return t("statusDiseased");
  }

  function renderRecentScans() {
    if (!recentScansList) return;
    const history = getFarmLog();

    const healthyCount = history.filter((s) => s.statusClass === "healthy").length;
    const infectedCount = history.length - healthyCount;

    if (recentScansCount) {
      recentScansCount.textContent = `${history.length} ${t("recentSavedSuffix")}`;
    }
    if (farmLogTally) {
      farmLogTally.style.display = history.length > 0 ? "inline-flex" : "none";
      farmLogTally.textContent = `${healthyCount} ${t("farmLogHealthyWord")} • ${infectedCount} ${t("farmLogInfectedWord")}`;
    }
    if (btnExportCsv) {
      btnExportCsv.style.display = history.length > 0 ? "inline-flex" : "none";
    }
    if (btnClearHistory) {
      btnClearHistory.style.display = history.length > 0 ? "inline-flex" : "none";
    }

    if (history.length === 0) {
      recentScansList.innerHTML = `<div class="recent-scans-empty">${t("farmLogEmpty")}</div>`;
      return;
    }

    recentScansList.innerHTML = "";
    history.forEach((scan) => {
      const row = document.createElement("div");
      row.className = "farm-entry-row";

      const fallbackPred = scan.fullResult?.prediction || {};
      const cropRaw = scan.cropRaw || fallbackPred.crop || "Unknown";
      const conditionEn = scan.conditionEn || fallbackPred.condition || "Condition";
      const plantLabel = I18N.translateCrop(cropRaw, currentLang);
      const problemLabel = I18N.translateCondition(scan.rawClass || fallbackPred.raw_class, conditionEn, currentLang);
      const normalizedStatusClass =
        scan.statusClass === "healthy" || String(fallbackPred.status || "").toLowerCase() === "healthy"
          ? "healthy"
          : "diseased";
      const badgeLabel = getStatusLabelByClass(normalizedStatusClass);

      const thumbHtml = scan.thumbnail
        ? `<img class="recent-scan-thumb" src="${scan.thumbnail}" alt="${plantLabel}">`
        : `<div class="recent-scan-thumb-placeholder" aria-hidden="true">
             <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
               <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/>
             </svg>
           </div>`;

      const mainBtn = document.createElement("button");
      mainBtn.type = "button";
      mainBtn.className = "farm-entry-main";
      mainBtn.innerHTML = `
        ${thumbHtml}
        <div class="recent-scan-info">
          <div class="recent-scan-title">${plantLabel} &mdash; ${problemLabel}</div>
          <div class="recent-scan-meta">
            <span>${formatScanTime(scan.timestamp)}</span>
            ${scan.scanMode ? `<span>&bull; ${scan.scanMode}</span>` : ""}
          </div>
        </div>
      `;

      mainBtn.addEventListener("click", () => {
        if (scan.fullResult) {
          stopVoiceReadout();
          switchTab("detector");
          const scanImgSrc = scan.fullResult.original_image || scan.thumbnail || "";
          if (scanImgSrc && scan.fullResult.source !== "symptoms") {
            displayPreview(scanImgSrc, scan.label || plantLabel);
          } else {
            currentOriginalImageSrc = "";
          }
          renderDiagnosis(scan.fullResult, { saveToHistory: false, preserveViewMode: false });
          diagnosisDisplay.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });

      const controls = document.createElement("div");
      controls.className = "farm-entry-controls";

      const plotTagInput = document.createElement("input");
      plotTagInput.type = "text";
      plotTagInput.className = "farm-entry-plot-input";
      plotTagInput.value = scan.plotTag || "Main Plot";
      plotTagInput.setAttribute("aria-label", "Plot tag");
      plotTagInput.title = t("farmPlotLabel");
      plotTagInput.addEventListener("change", () => {
        updateEntryPlotTag(scan.id, plotTagInput.value);
      });
      plotTagInput.addEventListener("click", (e) => e.stopPropagation());

      const statusSpan = document.createElement("span");
      statusSpan.className = `status-tag ${normalizedStatusClass}`;
      statusSpan.style.padding = "0.24rem 0.65rem";
      statusSpan.style.fontSize = "0.74rem";
      statusSpan.textContent = badgeLabel;

      controls.appendChild(plotTagInput);
      controls.appendChild(statusSpan);

      row.appendChild(mainBtn);
      row.appendChild(controls);
      recentScansList.appendChild(row);
    });
  }

  // ==========================================
  // 9C. Searchable Crop & Disease Library (/api/knowledge + Instant Bundled Fallback)
  // ==========================================
  function normalizeKnowledgeEntry(raw) {
    const id = raw.id || raw.raw_class || "";
    const status = raw.status || "Unknown";
    const pathogen = raw.pathogen || "N/A";
    const rawCat = String(raw.category || "").trim().toLowerCase();
    let category = rawCat;
    if (!category) {
      const st = status.toLowerCase();
      const pa = pathogen.toLowerCase();
      const rc = id.toLowerCase();
      if (st === "healthy") category = "healthy";
      else if (st.includes("pest") || pa.includes("arachnid") || rc.includes("mite")) category = "pest";
      else if (pa.includes("virus") || rc.includes("virus") || rc.includes("greening")) category = "viral";
      else if (pa.includes("bacteri") || rc.includes("bacterial")) category = "bacterial";
      else category = "fungal";
    }
    const treatment = raw.treatment || raw.management || "";
    return {
      id,
      raw_class: id,
      crop: raw.crop || "Unknown",
      condition: raw.condition || id,
      status,
      category,
      severity: raw.severity || "Unspecified",
      pathogen,
      symptoms: raw.symptoms || "",
      treatment,
      management: treatment,
      prevention: raw.prevention || "",
      urgency: raw.urgency || ""
    };
  }

  function hydrateBundledKnowledgeImmediately() {
    if (Array.isArray(window.SMARTCROP_KNOWLEDGE_FALLBACK) && window.SMARTCROP_KNOWLEDGE_FALLBACK.length > 0) {
      knowledgeEntries = window.SMARTCROP_KNOWLEDGE_FALLBACK.map(normalizeKnowledgeEntry);
      populateLibraryCropFilter();
      renderCropLibrary();
      return;
    }
    try {
      const cached = localStorage.getItem(KNOWLEDGE_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          knowledgeEntries = parsed.map(normalizeKnowledgeEntry);
          populateLibraryCropFilter();
          renderCropLibrary();
        }
      }
    } catch { }
  }

  async function loadKnowledgeLibrary() {
    // 1. Instantly populate all 38 conditions from bundled offline dataset so UI never stalls
    hydrateBundledKnowledgeImmediately();

    // 2. Refresh from live /api/knowledge in background when online
    try {
      const res = await fetch("/api/knowledge");
      if (!res.ok) throw new Error(`Knowledge API returned ${res.status}`);
      const payload = await res.json();
      const rawList = Array.isArray(payload) ? payload : (Array.isArray(payload.entries) ? payload.entries : []);
      if (rawList.length > 0) {
        knowledgeEntries = rawList.map(normalizeKnowledgeEntry);
        try {
          localStorage.setItem(KNOWLEDGE_CACHE_KEY, JSON.stringify(knowledgeEntries));
        } catch { }
        populateLibraryCropFilter();
        renderCropLibrary();
      }
    } catch {
      // Bundled fallback is already active and rendered
    }
  }

  function populateLibraryCropFilter() {
    if (!libraryCropFilter) return;
    const prevVal = libraryCropFilter.value || "all";
    const uniqueCrops = Array.from(new Set(knowledgeEntries.map((e) => e.crop))).sort();

    libraryCropFilter.innerHTML = `<option value="all">${t("libraryAllCrops")}</option>`;
    uniqueCrops.forEach((crop) => {
      const opt = document.createElement("option");
      opt.value = crop;
      opt.textContent = I18N.translateCrop(crop, currentLang);
      libraryCropFilter.appendChild(opt);
    });
    libraryCropFilter.value = uniqueCrops.includes(prevVal) ? prevVal : "all";
  }

  function renderCropLibrary() {
    if (!libraryCardsGrid) return;
    if (!knowledgeEntries.length) {
      hydrateBundledKnowledgeImmediately();
    }
    if (!knowledgeEntries.length) {
      libraryCardsGrid.innerHTML = `<div class="recent-scans-empty">Loading Crop &amp; Disease Library...</div>`;
      return;
    }

    // Refresh dropdown labels when switching EN <-> HI
    if (libraryCropFilter && libraryCropFilter.options.length > 1) {
      Array.from(libraryCropFilter.options).forEach((opt) => {
        if (opt.value === "all") {
          opt.textContent = t("libraryAllCrops");
        } else {
          opt.textContent = I18N.translateCrop(opt.value, currentLang);
        }
      });
    }

    const query = (librarySearchInput ? librarySearchInput.value : "").trim().toLowerCase();
    const selectedCrop = libraryCropFilter ? libraryCropFilter.value : "all";

    const filtered = knowledgeEntries.filter((entry) => {
      const cat = String(entry.category || "").toLowerCase();
      if (selectedCrop !== "all" && entry.crop !== selectedCrop) return false;
      if (activeLibraryCategory !== "all") {
        if (activeLibraryCategory === "viral") {
          if (cat !== "viral" && cat !== "pest") return false;
        } else if (cat !== activeLibraryCategory) {
          return false;
        }
      }
      if (query) {
        const cropHi = I18N.translateCrop(entry.crop, "hi").toLowerCase();
        const condHi = I18N.translateCondition(entry.id, entry.condition, "hi").toLowerCase();
        const haystack = [
          entry.crop,
          entry.condition,
          entry.pathogen,
          entry.symptoms,
          entry.treatment,
          entry.prevention,
          cropHi,
          condHi
        ].join(" ").toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    if (libraryCountBadge) {
      libraryCountBadge.textContent = `${filtered.length} / ${knowledgeEntries.length}`;
    }

    if (filtered.length === 0) {
      libraryCardsGrid.innerHTML = `<div class="recent-scans-empty">${
        currentLang === "hi"
          ? "इस खोज से मेल खाने वाली कोई फसल या रोग नहीं मिला।"
          : "No matching crops or diseases found for this filter."
      }</div>`;
      return;
    }

    libraryCardsGrid.innerHTML = filtered
      .map((entry) => {
        const isHealthy = String(entry.category || "").toLowerCase() === "healthy";
        const cropLabel = I18N.translateCrop(entry.crop, currentLang);
        const condLabel = I18N.translateCondition(entry.id, entry.condition, currentLang);
        const badgeClass = isHealthy ? "healthy" : "diseased";
        const badgeText = isHealthy ? t("statusHealthy") : t("statusDiseased");

        let symTxt = entry.symptoms;
        let mgmtTxt = entry.treatment || entry.management;
        let prevTxt = entry.prevention;
        if (currentLang === "hi") {
          const hiCare = I18N.getHindiCareGuide(entry.id, entry.status);
          symTxt = hiCare.symptoms;
          mgmtTxt = hiCare.management;
          prevTxt = hiCare.prevention;
        }

        return `
          <article class="library-item-card ${isHealthy ? "is-healthy" : "is-diseased"}">
            <div class="lib-card-top">
              <div>
                <span class="lib-crop-tag">${cropLabel}</span>
                <h3 class="lib-cond-title">${condLabel}</h3>
              </div>
              <span class="status-tag ${badgeClass}" style="padding: 0.22rem 0.62rem; font-size: 0.72rem;">${badgeText}</span>
            </div>
            <div class="lib-pathogen-line">${entry.pathogen}</div>
            <div class="lib-section-block">
              <strong>${t("secSymptoms")}</strong>
              ${formatMultilineHtml(symTxt)}
            </div>
            <div class="lib-section-block">
              <strong>${t("secCure")}</strong>
              ${formatMultilineHtml(mgmtTxt)}
            </div>
            <div class="lib-section-block">
              <strong>${t("secPrevention")}</strong>
              ${formatMultilineHtml(prevTxt)}
            </div>
          </article>
        `;
      })
      .join("");
  }

  // ==========================================
  // 10. Live Catalog & EDA Hydration (/api/info)
  // ==========================================
  async function loadCatalogInfo() {
    try {
      const res = await fetch("/api/info");
      if (!res.ok) throw new Error("Failed to load catalog");
      const info = await res.json();

      if (info.crops) {
        cropsCatalog = info.crops;
        renderCropsCatalog(cropsCatalog);
        renderEdaCropBars(cropsCatalog);
      }

      if (Array.isArray(info.limitations) && info.limitations.length > 0 && overviewLimitationsList) {
        overviewLimitationsList.innerHTML = info.limitations
          .map((item) => `<li>${item}</li>`)
          .join("");
      }
    } catch (err) {
      console.error("Error loading info catalog:", err);
    }
  }

  function renderEdaCropBars(crops) {
    if (!edaCropBars) return;
    const entries = Object.entries(crops)
      .map(([crop, list]) => ({ crop, count: list.length }))
      .sort((a, b) => b.count - a.count || a.crop.localeCompare(b.crop));

    if (!entries.length) return;
    const maxCount = Math.max(...entries.map((e) => e.count), 1);

    edaCropBars.innerHTML = entries
      .map((entry) => {
        const pct = Math.round((entry.count / maxCount) * 100);
        return `
          <div class="eda-bar-row">
            <span class="eda-bar-label" title="${entry.crop}">${entry.crop}</span>
            <div class="eda-bar-track">
              <div class="eda-bar-fill" style="width: ${pct}%;"></div>
            </div>
            <span class="eda-bar-val">${entry.count}</span>
          </div>
        `;
      })
      .join("");
  }

  function renderCropsCatalog(crops) {
    if (!cropsGrid) return;
    cropsGrid.innerHTML = "";
    Object.keys(crops)
      .sort()
      .forEach((cropName) => {
        const conditions = crops[cropName];

        const card = document.createElement("div");
        card.className = "crop-catalog-card";
        card.setAttribute("data-crop", cropName.toLowerCase());

        const conditionPills = conditions
          .map((c) => {
            const isHealthy = c.status.toLowerCase() === "healthy";
            const isPest = c.status.toLowerCase().includes("pest");
            const cls = isHealthy ? "healthy" : isPest ? "pest" : "diseased";
            return `
              <div class="condition-pill ${cls}" title="${c.raw_class}">
                <span class="cond-dot"></span>
                <span>${c.condition}</span>
              </div>
            `;
          })
          .join("");

        card.innerHTML = `
          <div class="catalog-card-header">
            <h4>${cropName}</h4>
            <span class="count-tag">${conditions.length} condition${conditions.length > 1 ? "s" : ""}</span>
          </div>
          <div class="conditions-container">
            ${conditionPills}
          </div>
        `;

        cropsGrid.appendChild(card);
      });
  }

  function filterCatalog(term) {
    const cards = document.querySelectorAll(".crop-catalog-card");
    cards.forEach((card) => {
      const cropText = card.getAttribute("data-crop");
      const conditionsText = card.querySelector(".conditions-container").textContent.toLowerCase();
      if (!term || cropText.includes(term) || conditionsText.includes(term)) {
        card.style.display = "block";
      } else {
        card.style.display = "none";
      }
    });
  }
});
