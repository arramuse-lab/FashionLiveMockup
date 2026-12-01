(() => {
  "use strict";

  const PLATE_W = 2048;
  const PLATE_H = 1360;
  const SHEET_SIZE = 2048;
  const BAG_STORAGE_KEY = "fashion_live_mockup_bag_v1";
  const LANG_STORAGE_KEY = "fashion_live_mockup_lang_v1";
  const GENDER_STORAGE_KEY = "fashion_live_mockup_gender_v1";
  const VALID_SIZES = ["XS", "S", "M", "L", "XL"];

  const I18N = window.FASHION_I18N || {};

  const MODEL_PLATES = {
    male: {
      base: "assets/base.webp",
      wear: [
        "assets/wear-0.webp",
        "assets/wear-1.webp",
        "assets/wear-2.webp",
        "assets/wear-3.webp"
      ]
    },
    female: {
      base: "assets/female-base.webp",
      wear: [
        "assets/female-wear-0.webp",
        "assets/female-wear-1.webp",
        "assets/female-wear-2.webp",
        "assets/female-wear-3.webp"
      ]
    }
  };

  const PRODUCT_BASE = [
    { id: 0, price: "$238.00", priceNum: 238, box: { x: 134, y: 79, w: 760, h: 863 } },
    { id: 1, price: "$148.00", priceNum: 148, box: { x: 1138, y: 79, w: 790, h: 863 } },
    { id: 2, price: "$196.00", priceNum: 196, box: { x: 137, y: 1024, w: 748, h: 901 } },
    { id: 3, price: "$284.00", priceNum: 284, box: { x: 1146, y: 1011, w: 776, h: 966 } }
  ];

  // =========================================================================
  // Localization helpers (EN / ID)
  // =========================================================================

  function loadSavedLang() {
    try {
      const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === "en" || saved === "id") return saved;
    } catch (_err) {
      // ignore
    }
    return "en";
  }

  function loadSavedGender() {
    try {
      const saved = window.localStorage.getItem(GENDER_STORAGE_KEY);
      if (saved === "male" || saved === "female") return saved;
    } catch (_err) {
      // ignore
    }
    return "male";
  }

  let currentLang = loadSavedLang();
  let modelGender = loadSavedGender();
  let stageMode = "lookbook"; // "lookbook" | "custom"

  function getDict(lang = currentLang) {
    return I18N[lang] || I18N.en;
  }

  function t(path, vars = null) {
    const parts = path.split(".");
    let val = getDict();
    for (let i = 0; i < parts.length; i += 1) {
      if (val && typeof val === "object" && parts[i] in val) {
        val = val[parts[i]];
      } else {
        val = null;
        break;
      }
    }
    if (typeof val !== "string") {
      // Fallback to English
      let fb = I18N.en;
      for (let i = 0; i < parts.length; i += 1) {
        fb = fb && typeof fb === "object" ? fb[parts[i]] : null;
      }
      val = typeof fb === "string" ? fb : path;
    }
    if (!vars) return val;
    return val.replace(/\{(\w+)\}/g, (_m, k) => (k in vars ? String(vars[k]) : ""));
  }

  function getProduct(index) {
    const base = PRODUCT_BASE[index] || PRODUCT_BASE[0];
    const locList = getDict().products || I18N.en.products;
    const loc = locList[base.id] || I18N.en.products[base.id];
    return {
      id: base.id,
      price: base.price,
      priceNum: base.priceNum,
      box: base.box,
      title: loc.title,
      pillName: loc.pillName,
      sub: loc.sub,
      desc: loc.desc
    };
  }

  // =========================================================================
  // DOM references
  // =========================================================================

  const hero = document.getElementById("hero");
  const platesStage = document.getElementById("platesStage");
  const plateWrap = document.getElementById("plateWrap");
  const basePlate = document.getElementById("basePlate");
  const wearPlates = [
    document.getElementById("wearPlate0"),
    document.getElementById("wearPlate1"),
    document.getElementById("wearPlate2"),
    document.getElementById("wearPlate3")
  ];
  const lookbookHeadMask = document.getElementById("lookbookHeadMask");
  const lookbookFaceOverlay = document.getElementById("lookbookFaceOverlay");
  const customStage = document.getElementById("customStage");
  const heroCustomCanvas = document.getElementById("heroCustomCanvas");

  const rail = document.getElementById("rail");
  const flyerLayer = document.getElementById("flyerLayer");
  const heroEyebrow = document.getElementById("heroEyebrow");
  const titleMask = document.getElementById("titleMask");
  const priceMask = document.getElementById("priceMask");
  const shopNowBtn = document.getElementById("shopNowBtn");
  const customEditBtn = document.getElementById("customEditBtn");
  const customDownloadBtn = document.getElementById("customDownloadBtn");

  const dotsWrap = document.getElementById("dots");
  const dotButtons = Array.from(dotsWrap.querySelectorAll(".dot"));
  const edgeIndicator = document.getElementById("edgeIndicator");

  const cartPill = document.getElementById("cartPill");
  const pillThumb = document.getElementById("pillThumb");
  const pillThumbImg = document.getElementById("pillThumbImg");
  const pillMeta = document.getElementById("pillMeta");
  const pillName = document.getElementById("pillName");
  const pillSub = document.getElementById("pillSub");
  const pillPrice = document.getElementById("pillPrice");
  const pillAddBtn = document.getElementById("pillAddBtn");

  const customPill = document.getElementById("customPill");
  const customPillThumb = document.getElementById("customPillThumb");
  const customPillSub = document.getElementById("customPillSub");
  const customPillEditBtn = document.getElementById("customPillEditBtn");

  const stageControls = document.getElementById("stageControls");
  const prevBtn = document.getElementById("prevBtn");
  const nextBtn = document.getElementById("nextBtn");
  const pauseBtn = document.getElementById("pauseBtn");
  const iconPause = pauseBtn.querySelector(".icon-pause");
  const iconPlay = pauseBtn.querySelector(".icon-play");
  const tilesEl = document.getElementById("tiles");
  const liveAnnouncer = document.getElementById("liveAnnouncer");

  // Navigation & character switcher
  const collectionsBtn = document.getElementById("collectionsBtn");
  const studioNavBtn = document.getElementById("studioNavBtn");
  const navStudioDot = document.getElementById("navStudioDot");
  const wordmark = document.getElementById("wordmark");
  const navLangToggle = document.getElementById("navLangToggle");
  const settingsBtn = document.getElementById("settingsBtn");
  const bagBtn = document.getElementById("bagBtn");
  const bagBadge = document.getElementById("bagBadge");

  const charSwitcher = document.getElementById("charSwitcher");
  const charSwitcherBtns = Array.from(charSwitcher.querySelectorAll(".char-switcher__btn"));
  const charCustomCount = document.getElementById("charCustomCount");

  // Modals
  const modalRegistry = {
    collections: {
      backdrop: document.getElementById("collectionsBackdrop"),
      dialog: document.getElementById("collectionsModal")
    },
    details: {
      backdrop: document.getElementById("detailsBackdrop"),
      dialog: document.getElementById("detailsModal")
    },
    bag: {
      backdrop: document.getElementById("bagBackdrop"),
      dialog: document.getElementById("bagModal")
    },
    settings: {
      backdrop: document.getElementById("settingsBackdrop"),
      dialog: document.getElementById("settingsModal")
    },
    studio: {
      backdrop: document.getElementById("studioBackdrop"),
      dialog: document.getElementById("studioModal")
    },
    about: {
      backdrop: document.getElementById("aboutBackdrop"),
      dialog: document.getElementById("aboutModal")
    }
  };

  const collectionsGrid = document.getElementById("collectionsGrid");
  const detailsModalTitle = document.getElementById("detailsModalTitle");
  const detailsPackshot = document.getElementById("detailsPackshot");
  const detailsPrice = document.getElementById("detailsPrice");
  const detailsColor = document.getElementById("detailsColor");
  const detailsDesc = document.getElementById("detailsDesc");
  const detailsSizeSelected = document.getElementById("detailsSizeSelected");
  const sizeGrid = document.getElementById("sizeGrid");
  const sizeButtons = Array.from(sizeGrid.querySelectorAll(".size-btn"));
  const detailsAddToCartBtn = document.getElementById("detailsAddToCartBtn");

  const bagBody = document.getElementById("bagBody");
  const bagSubtotal = document.getElementById("bagSubtotal");
  const bagContinueBtn = document.getElementById("bagContinueBtn");
  const bagClearBtn = document.getElementById("bagClearBtn");
  const aboutBody = document.getElementById("aboutBody");

  // Settings modal DOM
  const settingsLangGroup = document.getElementById("settingsLangGroup");
  const settingsModelGroup = document.getElementById("settingsModelGroup");
  const settingsMotionGroup = document.getElementById("settingsMotionGroup");
  const settingsMotionDesc = document.getElementById("settingsMotionDesc");
  const settingsOpenStudioBtn = document.getElementById("settingsOpenStudioBtn");
  const settingsResetStudioBtn = document.getElementById("settingsResetStudioBtn");
  const settingsOpenAboutBtn = document.getElementById("settingsOpenAboutBtn");

  // Studio modal DOM
  const studioGenderGroup = document.getElementById("studioGenderGroup");
  const studioViewGroup = document.getElementById("studioViewGroup");
  const studioCanvasWrap = document.getElementById("studioCanvasWrap");
  const studioCanvas = document.getElementById("studioCanvas");
  const studioCanvasHint = document.getElementById("studioCanvasHint");
  const studioClearAllBtn = document.getElementById("studioClearAllBtn");
  const studioDownloadBtn = document.getElementById("studioDownloadBtn");
  const studioApplyBtn = document.getElementById("studioApplyBtn");
  const studioTabsWrap = document.getElementById("studioTabs");
  const studioTabBtns = Array.from(studioTabsWrap.querySelectorAll(".studio-tab"));
  const studioPanels = {
    character: document.getElementById("studioPanelCharacter"),
    top: document.getElementById("studioPanelTop"),
    pants: document.getElementById("studioPanelPants"),
    shoes: document.getElementById("studioPanelShoes")
  };
  const charModeGroup = document.getElementById("charModeGroup");
  const uploadBlockFace = document.getElementById("uploadBlockFace");
  const uploadBlockCharacter = document.getElementById("uploadBlockCharacter");

  const slotDom = {
    face: {
      input: document.getElementById("inputFace"),
      empty: document.getElementById("emptyFace"),
      preview: document.getElementById("previewFace"),
      thumb: document.getElementById("thumbFace"),
      name: document.getElementById("nameFace"),
      status: document.getElementById("statusFace")
    },
    character: {
      input: document.getElementById("inputCharacter"),
      empty: document.getElementById("emptyCharacter"),
      preview: document.getElementById("previewCharacter"),
      thumb: document.getElementById("thumbCharacter"),
      name: document.getElementById("nameCharacter"),
      status: document.getElementById("statusCharacter")
    },
    top: {
      input: document.getElementById("inputTop"),
      empty: document.getElementById("emptyTop"),
      preview: document.getElementById("previewTop"),
      thumb: document.getElementById("thumbTop"),
      name: document.getElementById("nameTop"),
      status: document.getElementById("statusTop")
    },
    pants: {
      input: document.getElementById("inputPants"),
      empty: document.getElementById("emptyPants"),
      preview: document.getElementById("previewPants"),
      thumb: document.getElementById("thumbPants"),
      name: document.getElementById("namePants"),
      status: document.getElementById("statusPants")
    },
    shoes: {
      input: document.getElementById("inputShoes"),
      empty: document.getElementById("emptyShoes"),
      preview: document.getElementById("previewShoes"),
      thumb: document.getElementById("thumbShoes"),
      name: document.getElementById("nameShoes"),
      status: document.getElementById("statusShoes")
    }
  };

  // Studio fine-tune controls
  const studioAdjustments = document.getElementById("studioAdjustments");
  const ctrlVisible = document.getElementById("ctrlVisible");
  const ctrlAutoMixBtn = document.getElementById("ctrlAutoMixBtn");
  const ctrlResetLayer = document.getElementById("ctrlResetLayer");
  const ctrlFaceStyleBlock = document.getElementById("ctrlFaceStyleBlock");
  const faceStyleGroup = document.getElementById("faceStyleGroup");
  const ctrlBgBlock = document.getElementById("ctrlBgBlock");
  const ctrlAutoBg = document.getElementById("ctrlAutoBg");
  const ctrlBgTolRow = document.getElementById("ctrlBgTolRow");
  const ctrlBgTol = document.getElementById("ctrlBgTol");
  const valBgTol = document.getElementById("valBgTol");
  const ctrlShoeBlock = document.getElementById("ctrlShoeBlock");
  const shoePairGroup = document.getElementById("shoePairGroup");
  const ctrlShoeSpacingRow = document.getElementById("ctrlShoeSpacingRow");
  const ctrlShoeSpacing = document.getElementById("ctrlShoeSpacing");
  const valShoeSpacing = document.getElementById("valShoeSpacing");
  const ctrlScale = document.getElementById("ctrlScale");
  const valScale = document.getElementById("valScale");
  const ctrlX = document.getElementById("ctrlX");
  const valX = document.getElementById("valX");
  const ctrlY = document.getElementById("ctrlY");
  const valY = document.getElementById("valY");
  const ctrlRotation = document.getElementById("ctrlRotation");
  const valRotation = document.getElementById("valRotation");
  const ctrlOpacity = document.getElementById("ctrlOpacity");
  const valOpacity = document.getElementById("valOpacity");
  const ctrlSkinMatchRow = document.getElementById("ctrlSkinMatchRow");
  const ctrlSkinMatch = document.getElementById("ctrlSkinMatch");
  const valSkinMatch = document.getElementById("valSkinMatch");
  const ctrlFaceZoomRow = document.getElementById("ctrlFaceZoomRow");
  const ctrlFaceZoom = document.getElementById("ctrlFaceZoom");
  const valFaceZoom = document.getElementById("valFaceZoom");
  const ctrlFaceCropYRow = document.getElementById("ctrlFaceCropYRow");
  const ctrlFaceCropY = document.getElementById("ctrlFaceCropY");
  const valFaceCropY = document.getElementById("valFaceCropY");
  const ctrlChinTrimRow = document.getElementById("ctrlChinTrimRow");
  const ctrlChinTrim = document.getElementById("ctrlChinTrim");
  const valChinTrim = document.getElementById("valChinTrim");
  const ctrlFeatherRow = document.getElementById("ctrlFeatherRow");
  const ctrlFeather = document.getElementById("ctrlFeather");
  const valFeather = document.getElementById("valFeather");
  const ctrlBrightnessRow = document.getElementById("ctrlBrightnessRow");
  const ctrlBrightness = document.getElementById("ctrlBrightness");
  const valBrightness = document.getElementById("valBrightness");

  // Reduced motion media query
  const reducedMotionMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
  let prefersReducedMotion = reducedMotionMQ.matches;

  // Core garment state machine
  let active = 0;
  let displayed = 0;
  let transitionTarget = null;
  let queuedTarget = null;
  let swapping = false;

  // Playback / pause state
  let revealComplete = false;
  let userPaused = false;
  let hoverShopping = false;
  let focusShopping = false;
  let pointerDownOnHero = false;
  let tabHidden = document.hidden;
  let autoplayTimer = null;
  let userHoldUntil = 0;
  const openModals = new Set();

  // Modal focus restoration
  let activeDemoModal = null;
  let modalReturnFocus = null;

  // Details modal state
  let detailsProductId = 0;
  let detailsSelectedSize = "M";

  // Wheel accumulation state
  let wheelAccum = 0;
  let lastWheelTime = 0;
  let lastWheelStepTime = 0;

  // Pointer drag / swipe state
  let dragStartX = 0;
  let dragStartY = 0;
  let dragPointerId = null;
  let dragMoved = false;
  let suppressNextPackshotClick = false;

  // Studio UI state
  let activeStudioTab = "character"; // "character" | "top" | "pants" | "shoes"
  let studioViewZoom = "full"; // "full" | "head"
  let studioCanvasDragging = false;
  let studioDragStartClientX = 0;
  let studioDragStartClientY = 0;
  let studioDragStartPosX = 50;
  let studioDragStartPosY = 50;
  let bgTolDebounce = null;

  // Cached metrics
  let metrics = null;

  // Shopping bag state
  let bagItems = loadBag();

  // Try-On Studio Engine instance
  const studio = new window.FashionTryOnStudio({
    initialGender: modelGender,
    onChange: () => {
      syncStudioUI();
      syncHeroCustomVisuals();
      syncCharacterSwitcherUI();
    }
  });

  // =========================================================================
  // Packshot sprite helpers & announcer
  // =========================================================================

  function applyPackshotCrop(el, box, scale) {
    el.style.width = `${box.w * scale}px`;
    el.style.height = `${box.h * scale}px`;
    el.style.backgroundImage = 'url("assets/sheet.webp")';
    el.style.backgroundSize = `${SHEET_SIZE * scale}px ${SHEET_SIZE * scale}px`;
    el.style.backgroundPosition = `${-box.x * scale}px ${-box.y * scale}px`;
    el.style.backgroundRepeat = "no-repeat";
  }

  function applyFittedCrop(el, box, boxW, boxH, fillRatio = 0.92) {
    const scale = Math.min((boxW * fillRatio) / box.w, (boxH * fillRatio) / box.h);
    applyPackshotCrop(el, box, scale);
  }

  function announce(message) {
    if (!liveAnnouncer) return;
    liveAnnouncer.textContent = "";
    window.requestAnimationFrame(() => {
      liveAnnouncer.textContent = message;
    });
  }

  // =========================================================================
  // Language Application (EN / ID)
  // =========================================================================

  function renderAboutBody() {
    if (!aboutBody) return;
    aboutBody.innerHTML = `
      <p>${t("about.p1")}</p>
      <h3>${t("about.h1")}</h3>
      <p>${t("about.p2")}</p>
      <h3>${t("about.h2")}</h3>
      <ul class="about-list">
        <li>${t("about.li1")}</li>
        <li>${t("about.li2")}</li>
        <li>${t("about.li3")}</li>
        <li>${t("about.li4")}</li>
        <li>${t("about.li5")}</li>
      </ul>
      <p class="demo-notice">${t("about.notice")}</p>
    `;
  }

  function applyLanguage(lang, notify = false) {
    currentLang = lang === "id" ? "id" : "en";
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, currentLang);
    } catch (_err) {
      // ignore
    }

    document.documentElement.lang = currentLang;
    document.title = t("meta.title");
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) descMeta.setAttribute("content", t("meta.description"));

    // Update all declarative [data-i18n] elements
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (key) {
        el.textContent = t(key);
      }
    });

    // Update aria-labels & tooltips
    navLangToggle.setAttribute("aria-label", t("nav.langToggleLabel"));
    studioNavBtn.setAttribute("aria-label", t("nav.studio"));
    settingsBtn.setAttribute("aria-label", t("nav.settings"));
    charSwitcher.setAttribute("aria-label", t("character.label"));
    prevBtn.setAttribute("aria-label", t("hero.prevJacket"));
    nextBtn.setAttribute("aria-label", t("hero.nextJacket"));

    const closeAriaMap = {
      closeCollectionsBtn: "collections.close",
      closeDetailsBtn: "details.close",
      closeBagBtn: "bag.close",
      closeSettingsBtn: "settings.close",
      closeStudioBtn: "studio.close",
      closeAboutBtn: "about.close"
    };
    Object.entries(closeAriaMap).forEach(([id, key]) => {
      const btn = document.getElementById(id);
      if (btn) btn.setAttribute("aria-label", t(key));
    });

    // Sync EN/ID toggle buttons in navbar & settings
    document.querySelectorAll("[data-lang]").forEach((btn) => {
      const isActive = btn.dataset.lang === currentLang;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });

    // Refresh dynamic translated UI
    dotButtons.forEach((dot, idx) => {
      dot.setAttribute("aria-label", getProduct(idx).title);
    });

    updateBagBadge();
    updatePauseButtonUI();
    updateSettingsUI();
    renderAboutBody();

    if (stageMode === "lookbook") {
      updateLookbookText(displayed);
      if (!swapping) buildRail(active, false);
    } else {
      updateCustomStageText();
    }

    if (activeDemoModal === "collections") renderCollectionsModal();
    if (activeDemoModal === "details") populateDetailsModal(detailsProductId, detailsSelectedSize);
    if (activeDemoModal === "bag") renderBagModal();
    syncStudioUI();

    if (notify) {
      announce(t("announce.langSwitched"));
    }
  }

  // =========================================================================
  // Male / Female Studio Model Switching & Custom Outfit Stage Mode
  // =========================================================================

  function setModelGender(gender, notify = false) {
    const target = gender === "female" ? "female" : "male";
    const changed = target !== modelGender;
    modelGender = target;
    try {
      window.localStorage.setItem(GENDER_STORAGE_KEY, modelGender);
    } catch (_err) {
      // ignore
    }

    const plateSet = MODEL_PLATES[modelGender];
    const applyPlates = () => {
      basePlate.src = plateSet.base;
      wearPlates.forEach((plate, idx) => {
        plate.src = plateSet.wear[idx];
      });
    };

    if (changed && !prefersReducedMotion && stageMode === "lookbook") {
      // Preload active plate before gentle crossfade so there is no blank flash
      const preload = new Image();
      preload.onload = () => {
        applyPlates();
        plateWrap.animate([{ opacity: 0.72 }, { opacity: 1 }], {
          duration: 260,
          easing: "cubic-bezier(.22,.61,.36,1)"
        });
      };
      preload.onerror = applyPlates;
      preload.src = plateSet.wear[active] || plateSet.base;
    } else {
      applyPlates();
    }

    studio.setBaseGender(modelGender);
    updateSettingsUI();
    syncCharacterSwitcherUI();
    syncLookbookFaceOverlay();

    if (notify) {
      announce(
        t("announce.modelSwitched", {
          model: modelGender === "female" ? t("character.female") : t("character.male")
        })
      );
    }
  }

  function setStageMode(mode, notify = false) {
    const next = mode === "custom" ? "custom" : "lookbook";
    stageMode = next;
    const isCustom = stageMode === "custom";

    platesStage.hidden = isCustom;
    rail.hidden = isCustom;
    dotsWrap.hidden = isCustom;
    edgeIndicator.hidden = isCustom;
    stageControls.hidden = isCustom;
    cartPill.hidden = isCustom;
    shopNowBtn.hidden = isCustom;

    customStage.hidden = !isCustom;
    customPill.hidden = !isCustom;
    customEditBtn.hidden = !isCustom;
    customDownloadBtn.hidden = !isCustom;

    if (isCustom) {
      clearAutoplayTimer();
      updateCustomStageText();
      syncHeroCustomVisuals();
    } else {
      heroEyebrow.textContent = t("hero.eyebrow");
      updateLookbookText(displayed);
      applyLayout(true);
      scheduleAutoplay();
    }

    syncCharacterSwitcherUI();

    if (notify) {
      announce(isCustom ? t("announce.outfitModeSwitched") : t("announce.lookbookModeSwitched"));
    }
  }

  function updateLookbookText(index) {
    const product = getProduct(index);
    heroEyebrow.textContent = t("hero.eyebrow");
    const titleSpan = titleMask.querySelector(".title-text");
    if (titleSpan) titleSpan.textContent = product.title;
    const priceSpan = priceMask.querySelector(".price-text");
    if (priceSpan) priceSpan.textContent = product.price;
    updatePillContent(index);
  }

  function updateCustomStageText() {
    const count = studio.getActiveCustomLayerCount();
    heroEyebrow.textContent = t("hero.eyebrowCustom");

    titleMask.innerHTML = "";
    const titleSpan = document.createElement("span");
    titleSpan.className = "title-text";
    titleSpan.textContent = t("hero.customTitle");
    titleMask.appendChild(titleSpan);

    priceMask.innerHTML = "";
    const priceSpan = document.createElement("span");
    priceSpan.className = "price-text";
    priceSpan.textContent = count > 0 ? t("hero.customPieces", { count }) : t("hero.customReady");
    priceMask.appendChild(priceSpan);

    // Build descriptive active piece list for custom pill subtitle
    const parts = [];
    if (studio.characterMode === "full" && studio.processed.character && studio.transforms.character.visible) {
      parts.push(t("studio.modeFullCharacter"));
    } else if (studio.hasCustomFace()) {
      parts.push(t("studio.modeFaceOverlay"));
    } else {
      parts.push(modelGender === "female" ? t("character.female") : t("character.male"));
    }
    if (studio.processed.top && studio.transforms.top.visible) parts.push(t("studio.tabTop"));
    if (studio.processed.pants && studio.transforms.pants.visible) parts.push(t("studio.tabPants"));
    if (studio.processed.shoes && studio.transforms.shoes.visible) parts.push(t("studio.tabShoes"));
    customPillSub.textContent = parts.join(" · ");
  }

  function syncCharacterSwitcherUI() {
    const count = studio.getActiveCustomLayerCount();
    charCustomCount.textContent = String(count);
    charCustomCount.hidden = count === 0;
    navStudioDot.hidden = count === 0;

    charSwitcherBtns.forEach((btn) => {
      const m = btn.dataset.charMode;
      const isActive =
        (stageMode === "custom" && m === "custom") ||
        (stageMode === "lookbook" && m === modelGender);
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });
  }

  function syncLookbookFaceOverlay() {
    if (!lookbookFaceOverlay) return;
    const rect = studio.getFaceLookbookRect();
    if (!rect || !studio.processed.face) {
      lookbookFaceOverlay.hidden = true;
      if (lookbookHeadMask) lookbookHeadMask.hidden = true;
      return;
    }
    const tf = studio.transforms.face;
    if (lookbookHeadMask) {
      lookbookHeadMask.hidden = !studio.isReplaceHeadActive();
    }

    lookbookFaceOverlay.src = studio.processed.face.dataUrl;
    lookbookFaceOverlay.style.left = `${rect.x}px`;
    lookbookFaceOverlay.style.top = `${rect.y}px`;
    lookbookFaceOverlay.style.width = `${rect.w}px`;
    lookbookFaceOverlay.style.height = `${rect.h}px`;
    lookbookFaceOverlay.style.opacity = String(Math.max(0, Math.min(1, (tf.opacity ?? 100) / 100)));
    lookbookFaceOverlay.style.transform = `translate(-50%, -50%) rotate(${tf.rotation}deg)`;
    lookbookFaceOverlay.hidden = false;
  }

  function syncHeroCustomVisuals() {
    syncLookbookFaceOverlay();
    studio.renderToCanvas(heroCustomCanvas, { showGuide: false });

    // Also update compact custom pill thumbnail
    if (customPillThumb) {
      const tctx = customPillThumb.getContext("2d");
      tctx.clearRect(0, 0, customPillThumb.width, customPillThumb.height);
      tctx.drawImage(heroCustomCanvas, 0, 0, customPillThumb.width, customPillThumb.height);
    }

    if (stageMode === "custom") {
      updateCustomStageText();
    }
  }

  // =========================================================================
  // Layout & geometry (full-viewport hero)
  // =========================================================================

  function computeMetrics() {
    const vw = hero.clientWidth || window.innerWidth;
    const vh = hero.clientHeight || window.innerHeight;
    const isPhone = vw < 820;

    if (!isPhone) {
      const u = Math.min(vw / 1440, vh / 900);
      const navHeight = Math.max(44 * u, 40);
      const ps = Math.max(vw / PLATE_W, vh / PLATE_H);
      const ox = (vw - PLATE_W * ps) / 2;
      const oyRaw = (vh - PLATE_H * ps) / 2;
      const oy = Math.min(0, Math.max(oyRaw, navHeight + 18 * u - 150 * ps));
      const s = 0.335 * u;
      const railCy = vh * 0.5 - 13 * u;
      const slotLefts = [vw - 393 * u, vw - 120 * u];
      const dotsLeft = vw - 393 * u;
      const dotsTop = vh * 0.5 + 190 * u;
      const pillThumbSize = 42 * u;

      return {
        vw,
        vh,
        isPhone,
        u,
        navHeight,
        ps,
        ox,
        oy,
        s,
        railCy,
        slotLefts,
        dotsLeft,
        dotsTop,
        pillThumbSize
      };
    }

    const u = vw / 390;
    const navHeight = 52;
    const heroRect = hero.getBoundingClientRect();
    const activeActionBtn = stageMode === "custom" ? customEditBtn : shopNowBtn;
    const shopRect = activeActionBtn.getBoundingClientRect();
    const activePill = stageMode === "custom" ? customPill : cartPill;
    const cartRect = activePill.getBoundingClientRect();
    const cartTop = cartRect.height > 0 ? cartRect.top - heroRect.top : vh - 102;
    const isShortLandscape = window.innerHeight <= 520;

    if (isShortLandscape) {
      const stageTop = navHeight + 8;
      const stageBottom = Math.max(stageTop + 120, cartTop - 8);
      const stageHeight = stageBottom - stageTop;
      const ps = Math.min(stageHeight / 980, (0.42 * vw) / 600);
      const ox = 0.5 * vw - 1012 * ps;
      const oy = stageTop - 120 * ps;
      const s = 0.42 * ps;
      const slotLefts = [vw - 185, vw - 70];
      const railCy = Math.max(114 + (863 * s) / 2, stageTop + 0.56 * stageHeight);
      const dotsLeft = vw - 185;
      const dotsTop = Math.min(cartTop - 10, railCy + (920 * s) / 2 + 8);

      return {
        vw,
        vh,
        isPhone,
        isShortLandscape,
        u,
        navHeight,
        stageTop,
        stageHeight,
        ps,
        ox,
        oy,
        s,
        railCy,
        slotLefts,
        dotsLeft,
        dotsTop,
        pillThumbSize: 38,
        shopCenterY: 82
      };
    }

    const shopBottom = shopRect.height > 0 ? shopRect.bottom - heroRect.top : 248;
    const stageTop = shopBottom + 8;
    const stageBottom = Math.min(vh - 82, cartTop - 8);
    const stageHeight = Math.max(180, stageBottom - stageTop);

    const ps = Math.min(stageHeight / 1080, (0.64 * vw) / 600);
    const ox = 0.39 * vw - 1012 * ps;
    const oy = stageTop - 120 * ps;
    const s = 0.29 * ps;
    const slotLefts = [vw - 102 * u, vw - 10 * u];
    const railCy = stageTop + 0.4 * stageHeight;
    const dotsLeft = vw - 102 * u;
    const dotsTop = railCy + 500 * s;
    const pillThumbSize = 38;
    const shopCenterY = shopRect.height > 0
      ? (shopRect.top - heroRect.top) + shopRect.height * 0.5
      : 226;

    return {
      vw,
      vh,
      isPhone,
      isShortLandscape: false,
      u,
      navHeight,
      stageTop,
      stageHeight,
      ps,
      ox,
      oy,
      s,
      railCy,
      slotLefts,
      dotsLeft,
      dotsTop,
      pillThumbSize,
      shopCenterY
    };
  }

  function applyLayout(rebuildRailNow = true) {
    metrics = computeMetrics();
    plateWrap.style.transform = `translate(${metrics.ox}px, ${metrics.oy}px) scale(${metrics.ps})`;

    if (metrics.isPhone) {
      dotsWrap.style.left = `${metrics.dotsLeft}px`;
      dotsWrap.style.top = `${metrics.dotsTop}px`;
      stageControls.style.top = `${Math.round(metrics.shopCenterY - 20)}px`;
    } else {
      dotsWrap.style.left = "";
      dotsWrap.style.top = "";
      stageControls.style.top = "";
    }

    updatePillThumb(displayed);

    if (rebuildRailNow && !swapping && stageMode === "lookbook") {
      buildRail(active, false);
    }
  }

  // =========================================================================
  // Product rail & cart pill rendering
  // =========================================================================

  function createPackshotButton(productIndex, slotIndex, m) {
    const product = getProduct(productIndex);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "packshot";
    btn.dataset.product = String(productIndex);
    btn.dataset.slot = String(slotIndex);
    btn.setAttribute("aria-label", t("hero.tryOnProduct", { title: product.title, price: product.price }));

    applyPackshotCrop(btn, product.box, m.s);
    const left = m.slotLefts[slotIndex];
    const top = m.railCy - (product.box.h * m.s) / 2;
    btn.style.left = `${left}px`;
    btn.style.top = `${top}px`;

    btn.addEventListener("click", (event) => {
      if (suppressNextPackshotClick) {
        event.preventDefault();
        suppressNextPackshotClick = false;
        return;
      }
      noteUserInput();
      requestProduct(productIndex);
    });

    btn.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse") {
        setHoverShopping(true);
      }
    });

    btn.addEventListener("pointerleave", (event) => {
      if (event.pointerType === "mouse") {
        setHoverShopping(false);
      }
    });

    return btn;
  }

  function buildRail(baseIndex, animateEnter) {
    const m = metrics || computeMetrics();
    rail.innerHTML = "";
    const count = PRODUCT_BASE.length;
    const slotProducts = [(baseIndex + 1) % count, (baseIndex + 2) % count];

    slotProducts.forEach((productIdx, slotIdx) => {
      const btn = createPackshotButton(productIdx, slotIdx, m);
      rail.appendChild(btn);

      if (animateEnter && !prefersReducedMotion) {
        const offsetX = 45 * m.u;
        const anim = btn.animate(
          [
            { transform: `translateX(${offsetX}px)`, opacity: 0 },
            { transform: "translateX(0px)", opacity: 1 }
          ],
          {
            duration: 350,
            easing: "cubic-bezier(.22,.61,.36,1)",
            fill: "both"
          }
        );
        anim.onfinish = () => {
          btn.style.opacity = "";
          btn.style.transform = "";
          anim.cancel();
        };
      }
    });
  }

  function updateDots(index) {
    dotButtons.forEach((dot, idx) => {
      const isActive = idx === index;
      dot.classList.toggle("active", isActive);
      dot.setAttribute("aria-selected", String(isActive));
    });
  }

  function updatePillThumb(index) {
    const m = metrics || computeMetrics();
    const product = getProduct(index);
    applyFittedCrop(pillThumbImg, product.box, m.pillThumbSize, m.pillThumbSize, 0.92);
  }

  function updatePillContent(index) {
    const product = getProduct(index);
    displayed = index;
    updatePillThumb(index);
    pillName.textContent = product.pillName;
    pillSub.textContent = product.sub;
    pillPrice.textContent = product.price;
  }

  function animatePillSwap(targetIndex) {
    const targets = [pillThumb, pillMeta, pillPrice];
    const easing = "cubic-bezier(.22,.61,.36,1)";

    const fadeOutAnims = targets.map((el) =>
      el.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 150,
        easing,
        fill: "forwards"
      })
    );

    fadeOutAnims[0].onfinish = () => {
      updatePillContent(targetIndex);
      targets.forEach((el, idx) => {
        fadeOutAnims[idx].cancel();
        const fadeIn = el.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 150,
          easing,
          fill: "both"
        });
        fadeIn.onfinish = () => {
          el.style.opacity = "";
          fadeIn.cancel();
        };
      });
    };
  }

  // =========================================================================
  // Exact 1200ms garment swap & instant reduced-motion swap
  // =========================================================================

  function setSingleWearPlate(index) {
    wearPlates.forEach((plate, idx) => {
      plate.getAnimations().forEach((a) => a.cancel());
      if (idx === index) {
        plate.classList.add("on");
        plate.style.zIndex = "1";
        plate.style.opacity = "1";
      } else {
        plate.classList.remove("on");
        plate.style.zIndex = "";
        plate.style.opacity = "";
      }
    });
  }

  function swapInstant(targetIndex) {
    active = targetIndex;
    displayed = targetIndex;
    transitionTarget = null;
    queuedTarget = null;
    swapping = false;

    flyerLayer.innerHTML = "";
    setSingleWearPlate(targetIndex);

    const product = getProduct(targetIndex);
    titleMask.innerHTML = "";
    const titleSpan = document.createElement("span");
    titleSpan.className = "title-text";
    titleSpan.textContent = product.title;
    titleMask.appendChild(titleSpan);

    priceMask.innerHTML = "";
    const priceSpan = document.createElement("span");
    priceSpan.className = "price-text";
    priceSpan.textContent = product.price;
    priceMask.appendChild(priceSpan);

    buildRail(targetIndex, false);
    updateDots(targetIndex);
    updatePillContent(targetIndex);
    announce(`${product.title}, ${product.price}`);
  }

  function swapTo(T) {
    if (stageMode !== "lookbook") return;
    if (T === active && !swapping) return;

    if (prefersReducedMotion) {
      swapInstant(T);
      return;
    }

    clearAutoplayTimer();

    const A = active;
    transitionTarget = T;
    swapping = true;

    const m = computeMetrics();
    metrics = m;

    wearPlates.forEach((plate, idx) => {
      if (idx !== A && idx !== T) {
        plate.getAnimations().forEach((a) => a.cancel());
        plate.classList.remove("on");
        plate.style.zIndex = "";
        plate.style.opacity = "";
      }
    });

    const plateA = wearPlates[A];
    const plateT = wearPlates[T];
    plateA.getAnimations().forEach((a) => a.cancel());
    plateA.classList.add("on");
    plateA.style.zIndex = "1";
    plateA.style.opacity = "1";

    plateT.getAnimations().forEach((a) => a.cancel());
    plateT.classList.add("on");
    plateT.style.zIndex = "2";
    plateT.style.opacity = "0";

    const plateAnim = plateT.animate([{ opacity: 0 }, { opacity: 1 }], {
      delay: 420,
      duration: 760,
      easing: "cubic-bezier(.45,0,.25,1)",
      fill: "both"
    });
    plateAnim.onfinish = () => {
      plateT.style.opacity = "1";
      plateT.style.zIndex = "1";
      plateAnim.cancel();
      plateA.classList.remove("on");
      plateA.style.zIndex = "";
      plateA.style.opacity = "";
    };

    const targetProduct = getProduct(T);
    const oldTitle = titleMask.querySelector(".title-text");
    const oldPrice = priceMask.querySelector(".price-text");

    const newTitle = document.createElement("span");
    newTitle.className = "title-text";
    newTitle.textContent = targetProduct.title;

    const newPrice = document.createElement("span");
    newPrice.className = "price-text";
    newPrice.textContent = targetProduct.price;

    if (oldTitle) {
      oldTitle.style.position = "absolute";
      oldTitle.style.top = "0";
      oldTitle.style.left = "0";
      oldTitle.style.width = "100%";
      const outTitleAnim = oldTitle.animate(
        [{ transform: "translateY(0)" }, { transform: "translateY(-105%)" }],
        { delay: 100, duration: 250, easing: "cubic-bezier(.55,0,.8,.3)", fill: "both" }
      );
      outTitleAnim.onfinish = () => oldTitle.remove();
    }
    titleMask.appendChild(newTitle);
    const inTitleAnim = newTitle.animate(
      [{ transform: "translateY(105%)" }, { transform: "translateY(0)" }],
      { delay: 350, duration: 450, easing: "cubic-bezier(.22,.61,.36,1)", fill: "both" }
    );
    inTitleAnim.onfinish = () => {
      newTitle.style.transform = "";
      inTitleAnim.cancel();
    };

    if (oldPrice) {
      oldPrice.style.position = "absolute";
      oldPrice.style.top = "0";
      oldPrice.style.left = "0";
      oldPrice.style.width = "100%";
      const outPriceAnim = oldPrice.animate(
        [{ transform: "translateY(0)" }, { transform: "translateY(-105%)" }],
        { delay: 100, duration: 250, easing: "cubic-bezier(.55,0,.8,.3)", fill: "both" }
      );
      outPriceAnim.onfinish = () => oldPrice.remove();
    }
    priceMask.appendChild(newPrice);
    const inPriceAnim = newPrice.animate(
      [{ transform: "translateY(105%)" }, { transform: "translateY(0)" }],
      { delay: 350, duration: 450, easing: "cubic-bezier(.22,.61,.36,1)", fill: "both" }
    );
    inPriceAnim.onfinish = () => {
      newPrice.style.transform = "";
      inPriceAnim.cancel();
    };

    const railItems = Array.from(rail.querySelectorAll(".packshot"));
    const sourceBtn = railItems.find((el) => Number(el.dataset.product) === T) || null;
    const wasInRail = Boolean(sourceBtn);

    railItems.forEach((el) => {
      if (el !== sourceBtn) {
        el.animate([{ opacity: 1 }, { opacity: 0 }], {
          delay: 100,
          duration: 200,
          easing: "linear",
          fill: "forwards"
        });
      }
    });

    const flyer = document.createElement("div");
    flyer.className = "packshot packshot--flyer";
    flyer.dataset.flyerProduct = String(T);

    let flyerLeft;
    let flyerTop;
    let flyerW;
    let flyerH;

    if (sourceBtn) {
      const heroRect = hero.getBoundingClientRect();
      const srcRect = sourceBtn.getBoundingClientRect();
      flyerLeft = srcRect.left - heroRect.left;
      flyerTop = srcRect.top - heroRect.top;
      flyerW = srcRect.width;
      flyerH = srcRect.height;

      applyPackshotCrop(flyer, targetProduct.box, m.s);
      flyer.style.left = `${flyerLeft}px`;
      flyer.style.top = `${flyerTop}px`;
      sourceBtn.remove();
    } else {
      applyPackshotCrop(flyer, targetProduct.box, m.s);
      flyerW = targetProduct.box.w * m.s;
      flyerH = targetProduct.box.h * m.s;
      flyerLeft = m.slotLefts[0];
      flyerTop = m.railCy - flyerH / 2;
      flyer.style.left = `${flyerLeft}px`;
      flyer.style.top = `${flyerTop}px`;
    }

    flyerLayer.appendChild(flyer);

    const startCx = flyerLeft + flyerW / 2;
    const startCy = flyerTop + flyerH / 2;
    const targetCx = m.ox + 1012 * m.ps;
    const targetCy = m.oy + 710 * m.ps;
    const dx = targetCx - startCx;
    const dy = targetCy - startCy;
    const k = (0.86 * 600 * m.ps) / (760 * m.s);

    flyer.animate(
      [
        { transform: "translate3d(0px, 0px, 0) scale(1)" },
        { transform: `translate3d(${dx}px, ${dy}px, 0) scale(${k})` }
      ],
      { delay: 60, duration: 950, easing: "cubic-bezier(.22,.9,.3,1)", fill: "both" }
    );

    const flyerOpacityKeyframes = wasInRail
      ? [
          { opacity: 1, offset: 0 },
          { opacity: 1, offset: 0.45 },
          { opacity: 0.6, offset: 0.72 },
          { opacity: 0, offset: 1 }
        ]
      : [
          { opacity: 0, offset: 0 },
          { opacity: 1, offset: 0.18 },
          { opacity: 1, offset: 0.45 },
          { opacity: 0.6, offset: 0.72 },
          { opacity: 0, offset: 1 }
        ];

    const flyerOpAnim = flyer.animate(flyerOpacityKeyframes, {
      delay: 60,
      duration: 1010,
      easing: "ease-in-out",
      fill: "both"
    });
    flyerOpAnim.onfinish = () => flyer.remove();

    window.setTimeout(() => {
      if (stageMode !== "lookbook") return;
      buildRail(T, true);
      updateDots(T);
      animatePillSwap(T);
    }, 600);

    window.setTimeout(() => {
      if (oldTitle && oldTitle.isConnected) oldTitle.remove();
      if (oldPrice && oldPrice.isConnected) oldPrice.remove();
      if (flyer.isConnected) flyer.remove();

      setSingleWearPlate(T);
      active = T;
      displayed = T;
      transitionTarget = null;
      swapping = false;

      const latestProduct = getProduct(T);
      if (stageMode === "lookbook") {
        announce(`${latestProduct.title}, ${latestProduct.price}`);
      }

      if (queuedTarget !== null && stageMode === "lookbook") {
        const next = queuedTarget;
        queuedTarget = null;
        if (next !== active) {
          swapTo(next);
          return;
        }
      }

      scheduleAutoplay();
    }, 1200);
  }

  function requestProduct(targetIndex) {
    if (stageMode !== "lookbook") {
      setStageMode("lookbook");
    }
    const count = PRODUCT_BASE.length;
    const normalized = ((targetIndex % count) + count) % count;
    if (swapping) {
      queuedTarget = normalized === transitionTarget ? null : normalized;
      return;
    }
    if (normalized === active) return;
    swapTo(normalized);
  }

  function step(dir) {
    if (stageMode !== "lookbook") return;
    const count = PRODUCT_BASE.length;
    const base = queuedTarget !== null
      ? queuedTarget
      : transitionTarget !== null
        ? transitionTarget
        : active;
    const next = ((base + dir) % count + count) % count;
    requestProduct(next);
  }

  // =========================================================================
  // Autoplay loop & pause conditions
  // =========================================================================

  function clearAutoplayTimer() {
    if (autoplayTimer !== null) {
      window.clearTimeout(autoplayTimer);
      autoplayTimer = null;
    }
  }

  function isAutoplayBlocked() {
    return (
      stageMode !== "lookbook" ||
      !revealComplete ||
      prefersReducedMotion ||
      userPaused ||
      hoverShopping ||
      focusShopping ||
      pointerDownOnHero ||
      tabHidden ||
      openModals.size > 0 ||
      swapping
    );
  }

  function scheduleAutoplay() {
    clearAutoplayTimer();
    if (isAutoplayBlocked()) return;

    const now = performance.now();
    const holdRemaining = userHoldUntil > now ? userHoldUntil - now : 0;
    const delay = Math.max(2000, holdRemaining);

    autoplayTimer = window.setTimeout(() => {
      autoplayTimer = null;
      if (isAutoplayBlocked()) return;
      swapTo((active + 1) % PRODUCT_BASE.length);
    }, delay);
  }

  function noteUserInput() {
    userHoldUntil = performance.now() + 6000;
    if (!swapping) {
      scheduleAutoplay();
    }
  }

  function setHoverShopping(state) {
    if (hoverShopping === state) return;
    hoverShopping = state;
    if (hoverShopping) {
      clearAutoplayTimer();
    } else {
      scheduleAutoplay();
    }
  }

  function isShoppingControl(el) {
    if (!(el instanceof Element)) return false;
    return Boolean(
      el.closest(".packshot") ||
      el.closest("#cartPill") ||
      el.closest("#shopNowBtn")
    );
  }

  function updatePauseButtonUI() {
    const pausedVisual = prefersReducedMotion || userPaused;
    pauseBtn.setAttribute("aria-pressed", String(pausedVisual));
    if (prefersReducedMotion) {
      pauseBtn.setAttribute("aria-label", t("hero.pauseReduced"));
    } else {
      pauseBtn.setAttribute(
        "aria-label",
        userPaused ? t("hero.resumeAuto") : t("hero.pauseAuto")
      );
    }
    iconPause.toggleAttribute("hidden", pausedVisual);
    iconPlay.toggleAttribute("hidden", !pausedVisual);
    updateSettingsUI();
  }

  // =========================================================================
  // Loading reveal tiles
  // =========================================================================

  function shuffleArray(arr) {
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function startLoadingReveal() {
    if (prefersReducedMotion) {
      tilesEl.remove();
      revealComplete = true;
      updatePauseButtonUI();
      return;
    }

    const isPhone = window.innerWidth < 820;
    const cols = isPhone ? 5 : 10;
    const rows = isPhone ? 9 : 6;
    const count = cols * rows;

    tilesEl.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    tilesEl.style.gridTemplateRows = `repeat(${rows}, 1fr)`;

    const frag = document.createDocumentFragment();
    const tileNodes = [];
    for (let i = 0; i < count; i += 1) {
      const tile = document.createElement("div");
      tile.className = "tile";
      tileNodes.push(tile);
      frag.appendChild(tile);
    }
    tilesEl.appendChild(frag);

    const order = shuffleArray(tileNodes.slice());
    let revealStarted = false;
    let finished = false;

    function finishReveal() {
      if (finished) return;
      finished = true;
      if (tilesEl.isConnected) tilesEl.remove();
      revealComplete = true;
      scheduleAutoplay();
    }

    function runRevealAnimation() {
      if (revealStarted) return;
      revealStarted = true;
      const startTime = performance.now();
      let hiddenIndex = 0;

      window.setTimeout(finishReveal, 1000);

      function tick(now) {
        if (finished) return;
        const elapsed = now - startTime;
        const limit = (elapsed / 600) * count;
        while (hiddenIndex < count && limit >= hiddenIndex) {
          order[hiddenIndex].style.visibility = "hidden";
          hiddenIndex += 1;
        }
        if (elapsed >= 600 || hiddenIndex >= count) {
          finishReveal();
          return;
        }
        window.requestAnimationFrame(tick);
      }

      window.requestAnimationFrame(tick);
    }

    const failsafeTimer = window.setTimeout(runRevealAnimation, 1800);

    function waitDecode(img) {
      if (img.complete && img.naturalWidth > 0) {
        return typeof img.decode === "function" ? img.decode().catch(() => {}) : Promise.resolve();
      }
      return new Promise((resolve) => {
        const done = () => {
          if (typeof img.decode === "function") {
            img.decode().catch(() => {}).finally(resolve);
          } else {
            resolve();
          }
        };
        img.addEventListener("load", done, { once: true });
        img.addEventListener("error", resolve, { once: true });
      });
    }

    Promise.all([waitDecode(basePlate), waitDecode(wearPlates[0])]).then(() => {
      window.clearTimeout(failsafeTimer);
      runRevealAnimation();
    });
  }

  // =========================================================================
  // LocalStorage Shopping Bag
  // =========================================================================

  function loadBag() {
    try {
      const raw = window.localStorage.getItem(BAG_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(
        (item) =>
          item &&
          Number.isInteger(item.productId) &&
          item.productId >= 0 &&
          item.productId < PRODUCT_BASE.length &&
          VALID_SIZES.includes(item.size) &&
          Number.isInteger(item.qty) &&
          item.qty > 0
      );
    } catch (_err) {
      return [];
    }
  }

  function saveBag() {
    try {
      window.localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(bagItems));
    } catch (_err) {
      // ignore
    }
  }

  function getBagCount() {
    return bagItems.reduce((sum, item) => sum + item.qty, 0);
  }

  function getBagSubtotal() {
    return bagItems.reduce((sum, item) => sum + PRODUCT_BASE[item.productId].priceNum * item.qty, 0);
  }

  function updateBagBadge() {
    const count = getBagCount();
    bagBadge.textContent = String(count);
    const label =
      count === 0
        ? t("nav.bagEmpty")
        : count === 1
          ? t("nav.bagOne")
          : t("nav.bagMany", { count });
    bagBtn.setAttribute("aria-label", label);
  }

  function addItemToBag(productId, size) {
    const existing = bagItems.find((item) => item.productId === productId && item.size === size);
    if (existing) {
      existing.qty += 1;
    } else {
      bagItems.push({ productId, size, qty: 1 });
    }
    saveBag();
    updateBagBadge();
    renderBagModal();
    announce(t("announce.addedToBag", { name: getProduct(productId).pillName, size }));
  }

  function updateBagItemQty(idx, delta) {
    const item = bagItems[idx];
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) bagItems.splice(idx, 1);
    saveBag();
    updateBagBadge();
    renderBagModal();
  }

  function removeBagItem(idx) {
    if (idx < 0 || idx >= bagItems.length) return;
    const removed = bagItems.splice(idx, 1)[0];
    saveBag();
    updateBagBadge();
    renderBagModal();
    if (removed) {
      announce(t("announce.removedFromBag", { name: getProduct(removed.productId).pillName, size: removed.size }));
    }
  }

  function clearBag() {
    bagItems = [];
    saveBag();
    updateBagBadge();
    renderBagModal();
    announce(t("announce.bagCleared"));
  }

  function renderBagModal() {
    bagBody.innerHTML = "";
    const subtotal = getBagSubtotal();
    bagSubtotal.textContent = `$${subtotal.toFixed(2)}`;
    bagClearBtn.hidden = bagItems.length === 0;

    if (bagItems.length === 0) {
      const empty = document.createElement("div");
      empty.className = "bag-empty";
      const p = document.createElement("p");
      p.textContent = t("bag.emptyTitle");
      const span = document.createElement("span");
      span.textContent = t("bag.emptySub");
      empty.append(p, span);
      bagBody.appendChild(empty);
      return;
    }

    bagItems.forEach((item, idx) => {
      const product = getProduct(item.productId);
      const row = document.createElement("div");
      row.className = "bag-item";

      const thumbWrap = document.createElement("div");
      thumbWrap.className = "bag-item__thumb";
      thumbWrap.setAttribute("aria-hidden", "true");
      const thumbImg = document.createElement("div");
      applyFittedCrop(thumbImg, product.box, 58, 58, 0.88);
      thumbWrap.appendChild(thumbImg);

      const info = document.createElement("div");
      info.className = "bag-item__info";

      const nameEl = document.createElement("p");
      nameEl.className = "bag-item__name";
      nameEl.textContent = product.pillName;

      const metaEl = document.createElement("p");
      metaEl.className = "bag-item__meta";
      metaEl.textContent = t("bag.sizeMeta", {
        color: product.sub,
        size: item.size,
        price: product.price
      });

      const controls = document.createElement("div");
      controls.className = "bag-item__controls";

      const qtyGroup = document.createElement("div");
      qtyGroup.className = "bag-qty-group";

      const decBtn = document.createElement("button");
      decBtn.type = "button";
      decBtn.className = "bag-qty-btn";
      decBtn.textContent = "−";
      decBtn.setAttribute("aria-label", t("bag.decQty", { name: product.pillName, size: item.size }));
      decBtn.addEventListener("click", () => updateBagItemQty(idx, -1));

      const qtyVal = document.createElement("span");
      qtyVal.className = "bag-qty-val";
      qtyVal.textContent = String(item.qty);

      const incBtn = document.createElement("button");
      incBtn.type = "button";
      incBtn.className = "bag-qty-btn";
      incBtn.textContent = "+";
      incBtn.setAttribute("aria-label", t("bag.incQty", { name: product.pillName, size: item.size }));
      incBtn.addEventListener("click", () => updateBagItemQty(idx, 1));

      qtyGroup.append(decBtn, qtyVal, incBtn);

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "bag-remove-btn";
      removeBtn.textContent = t("bag.remove");
      removeBtn.setAttribute("aria-label", t("bag.removeItem", { name: product.pillName, size: item.size }));
      removeBtn.addEventListener("click", () => removeBagItem(idx));

      controls.append(qtyGroup, removeBtn);
      info.append(nameEl, metaEl, controls);

      const lineTotal = document.createElement("div");
      lineTotal.className = "bag-item__line-total";
      lineTotal.textContent = `$${(product.priceNum * item.qty).toFixed(2)}`;

      row.append(thumbWrap, info, lineTotal);
      bagBody.appendChild(row);
    });
  }

  // =========================================================================
  // Collections, Product Details & Settings Modals
  // =========================================================================

  function renderCollectionsModal() {
    collectionsGrid.innerHTML = "";
    const currentIdx = transitionTarget !== null ? transitionTarget : active;

    PRODUCT_BASE.forEach((base) => {
      const product = getProduct(base.id);
      const card = document.createElement("button");
      card.type = "button";
      card.className = "collection-card";
      if (product.id === currentIdx && stageMode === "lookbook") {
        card.classList.add("is-active");
      }
      card.dataset.product = String(product.id);

      const thumbWrap = document.createElement("div");
      thumbWrap.className = "collection-card__thumb";
      thumbWrap.setAttribute("aria-hidden", "true");
      const thumbImg = document.createElement("div");
      applyFittedCrop(thumbImg, product.box, 68, 68, 0.88);
      thumbWrap.appendChild(thumbImg);

      const info = document.createElement("div");
      info.className = "collection-card__info";

      if (product.id === currentIdx && stageMode === "lookbook") {
        const badge = document.createElement("span");
        badge.className = "collection-card__badge";
        badge.textContent = t("collections.wearingNow");
        info.appendChild(badge);
      }

      const title = document.createElement("p");
      title.className = "collection-card__title";
      title.textContent = product.title;

      const meta = document.createElement("p");
      meta.className = "collection-card__meta";
      meta.textContent = product.sub;

      const price = document.createElement("div");
      price.className = "collection-card__price";
      price.textContent = product.price;

      info.append(title, meta, price);
      card.append(thumbWrap, info);

      card.addEventListener("click", () => {
        closeDemoModal(false);
        noteUserInput();
        requestProduct(product.id);
      });

      collectionsGrid.appendChild(card);
    });
  }

  function setSelectedSize(size) {
    detailsSelectedSize = VALID_SIZES.includes(size) ? size : "M";
    detailsSizeSelected.textContent = t("details.sizePrefix", { size: detailsSelectedSize });
    sizeButtons.forEach((btn) => {
      const selected = btn.dataset.size === detailsSelectedSize;
      btn.classList.toggle("is-selected", selected);
      btn.setAttribute("aria-checked", String(selected));
    });
  }

  function populateDetailsModal(productId, keepSize = "M") {
    const product = getProduct(productId);
    detailsProductId = product.id;
    detailsModalTitle.textContent = product.pillName;
    detailsPrice.textContent = product.price;
    detailsColor.textContent = product.sub;
    detailsDesc.textContent = product.desc;
    applyFittedCrop(detailsPackshot, product.box, 196, 212, 0.9);
    setSelectedSize(keepSize);
  }

  function updateSettingsUI() {
    if (!settingsModelGroup) return;
    settingsModelGroup.querySelectorAll("[data-model-gender]").forEach((btn) => {
      const isActive = btn.dataset.modelGender === modelGender;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });

    const motionBtns = settingsMotionGroup.querySelectorAll("[data-motion]");
    motionBtns.forEach((btn) => {
      const wantOn = btn.dataset.motion === "on";
      const isOn = !prefersReducedMotion && !userPaused;
      const isActive = wantOn ? isOn : !isOn;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
      btn.disabled = prefersReducedMotion;
    });
    settingsMotionDesc.textContent = prefersReducedMotion
      ? t("settings.motionReducedHint")
      : t("settings.motionDesc");
  }

  // =========================================================================
  // Try-On Studio UI Controller
  // =========================================================================

  function getEditableSlotForTab(tab = activeStudioTab) {
    if (tab === "character") {
      if (studio.characterMode === "face") return "face";
      if (studio.characterMode === "full") return "character";
      return null;
    }
    return tab;
  }

  function setStudioViewZoom(view) {
    studioViewZoom = view === "head" ? "head" : "full";
    if (studioViewGroup) {
      studioViewGroup.querySelectorAll("[data-studio-view]").forEach((btn) => {
        const act = btn.dataset.studioView === studioViewZoom;
        btn.classList.toggle("is-active", act);
        btn.setAttribute("aria-pressed", String(act));
      });
    }
    renderStudioPreview();
  }

  function renderStudioPreview() {
    const editSlot = getEditableSlotForTab();
    const hasActiveLayer = Boolean(editSlot && studio.processed[editSlot] && studio.transforms[editSlot].visible);
    studio.renderToCanvas(studioCanvas, {
      highlightSlot: editSlot,
      showGuide: hasActiveLayer,
      viewZoom: studioViewZoom
    });
    studioCanvasHint.hidden = !hasActiveLayer;
  }

  function syncStudioUI() {
    // Base gender buttons in Studio
    studioGenderGroup.querySelectorAll("[data-studio-gender]").forEach((btn) => {
      const isActive = btn.dataset.studioGender === studio.baseGender;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });

    // View zoom buttons in Studio
    if (studioViewGroup) {
      studioViewGroup.querySelectorAll("[data-studio-view]").forEach((btn) => {
        const act = btn.dataset.studioView === studioViewZoom;
        btn.classList.toggle("is-active", act);
        btn.setAttribute("aria-pressed", String(act));
      });
    }

    // Character mode buttons
    charModeGroup.querySelectorAll("[data-char-upload-mode]").forEach((btn) => {
      const isActive = btn.dataset.charUploadMode === studio.characterMode;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });

    // Highlight active dropzone block on Character tab
    uploadBlockFace.classList.toggle("is-inactive", studio.characterMode === "full");
    uploadBlockCharacter.classList.toggle("is-inactive", studio.characterMode === "face");

    // Update tab indicator dots
    const tabHasUpload = {
      character: Boolean(studio.rawAssets.face || studio.rawAssets.character),
      top: Boolean(studio.rawAssets.top),
      pants: Boolean(studio.rawAssets.pants),
      shoes: Boolean(studio.rawAssets.shoes)
    };
    Object.entries(tabHasUpload).forEach(([tab, has]) => {
      const dot = studioTabsWrap.querySelector(`[data-dot-for="${tab}"]`);
      if (dot) dot.hidden = !has;
    });

    // Update upload dropzone previews & status badges
    ["face", "character", "top", "pants", "shoes"].forEach((slot) => {
      const dom = slotDom[slot];
      const raw = studio.rawAssets[slot];
      const proc = studio.processed[slot];
      const hasFile = Boolean(raw && raw.dataUrl);
      dom.empty.hidden = hasFile;
      dom.preview.hidden = !hasFile;
      dom.status.textContent = hasFile ? t("studio.statusLoaded") : t("studio.statusNoFile");
      dom.status.classList.toggle("is-loaded", hasFile);
      if (hasFile) {
        dom.thumb.src = (proc && proc.dataUrl) || raw.dataUrl;
        dom.name.textContent = raw.name || `${slot}.png`;
      } else {
        dom.thumb.removeAttribute("src");
        dom.name.textContent = "";
      }
    });

    // Sync fine-tune controls for currently active slot
    const editSlot = getEditableSlotForTab();
    const hasLayer = Boolean(editSlot && studio.processed[editSlot]);
    studioAdjustments.hidden = !hasLayer;

    if (hasLayer) {
      const tf = studio.transforms[editSlot];
      const isFace = editSlot === "face";
      const isHeadMode = isFace && tf.faceStyle === "head";
      const isGarment = editSlot === "top" || editSlot === "pants" || editSlot === "shoes";
      const isShoes = editSlot === "shoes";

      ctrlVisible.checked = Boolean(tf.visible);
      ctrlAutoMixBtn.hidden = !isFace;
      ctrlFaceStyleBlock.hidden = !isFace;

      if (isFace) {
        const faceStyle = tf.faceStyle === "head" ? "head" : "mix";
        faceStyleGroup.querySelectorAll("[data-face-style]").forEach((btn) => {
          const act = btn.dataset.faceStyle === faceStyle;
          btn.classList.toggle("is-active", act);
          btn.setAttribute("aria-pressed", String(act));
        });
      }

      // Scale & Y ranges tailored cleanly to slot type
      if (isFace) {
        ctrlScale.min = "6";
        ctrlScale.max = "30";
        ctrlScale.step = "0.2";
        ctrlY.min = "6";
        ctrlY.max = "35";
        ctrlY.step = "0.2";
        ctrlX.min = "30";
        ctrlX.max = "70";
        ctrlX.step = "0.2";
      } else if (editSlot === "character") {
        ctrlScale.min = "40";
        ctrlScale.max = "180";
        ctrlScale.step = "1";
        ctrlY.min = "5";
        ctrlY.max = "96";
        ctrlY.step = "0.5";
        ctrlX.min = "5";
        ctrlX.max = "95";
        ctrlX.step = "0.5";
      } else {
        ctrlScale.min = "10";
        ctrlScale.max = "110";
        ctrlScale.step = "0.5";
        ctrlY.min = "5";
        ctrlY.max = "96";
        ctrlY.step = "0.5";
        ctrlX.min = "5";
        ctrlX.max = "95";
        ctrlX.step = "0.5";
      }

      ctrlScale.value = String(tf.scale);
      valScale.textContent = `${Math.round(tf.scale * 10) / 10}%`;

      ctrlX.value = String(tf.x);
      valX.textContent = `${Math.round(tf.x * 10) / 10}%`;

      ctrlY.value = String(tf.y);
      valY.textContent = `${Math.round(tf.y * 10) / 10}%`;

      ctrlRotation.value = String(tf.rotation);
      valRotation.textContent = `${Math.round(tf.rotation)}°`;

      ctrlOpacity.value = String(tf.opacity ?? 100);
      valOpacity.textContent = `${Math.round(tf.opacity ?? 100)}%`;

      // Background removal controls (Garments AND Replace Head mode)
      const showBgBlock = isGarment || isHeadMode;
      ctrlBgBlock.hidden = !showBgBlock;
      if (showBgBlock) {
        ctrlAutoBg.checked = tf.autoBg !== false;
        ctrlBgTolRow.hidden = tf.autoBg === false;
        ctrlBgTol.value = String(tf.bgTolerance ?? 34);
        valBgTol.textContent = String(tf.bgTolerance ?? 34);
      }

      // Shoe pair controls
      ctrlShoeBlock.hidden = !isShoes;
      if (isShoes) {
        const pairMode = tf.pairMode === "mirror" ? "mirror" : "pair";
        shoePairGroup.querySelectorAll("[data-shoe-pair]").forEach((btn) => {
          const act = btn.dataset.shoePair === pairMode;
          btn.classList.toggle("is-active", act);
          btn.setAttribute("aria-pressed", String(act));
        });
        ctrlShoeSpacingRow.hidden = pairMode !== "mirror";
        ctrlShoeSpacing.value = String(tf.spacing ?? 13.5);
        valShoeSpacing.textContent = `${tf.spacing ?? 13.5}%`;
      }

      // Face-only Auto-Mix & Framing controls
      ctrlSkinMatchRow.hidden = !isFace;
      ctrlFaceZoomRow.hidden = !isFace;
      ctrlFaceCropYRow.hidden = !isFace;
      ctrlChinTrimRow.hidden = !isHeadMode;
      ctrlFeatherRow.hidden = !(isFace && !isHeadMode);
      ctrlBrightnessRow.hidden = !isFace;

      if (isFace) {
        ctrlSkinMatch.value = String(tf.skinMatch ?? 72);
        valSkinMatch.textContent = `${tf.skinMatch ?? 72}%`;
        ctrlFaceZoom.value = String(tf.cropZoom ?? 100);
        valFaceZoom.textContent = `${tf.cropZoom ?? 100}%`;
        ctrlFaceCropY.value = String(tf.cropShiftY ?? 0);
        valFaceCropY.textContent = `${tf.cropShiftY ?? 0}%`;
        ctrlChinTrim.value = String(tf.chinTrim ?? 18);
        valChinTrim.textContent = `${tf.chinTrim ?? 18}%`;
        ctrlFeather.value = String(tf.feather ?? 36);
        valFeather.textContent = `${tf.feather ?? 36}%`;
        ctrlBrightness.value = String(tf.brightness ?? 100);
        valBrightness.textContent = `${tf.brightness ?? 100}%`;
      }
    }

    renderStudioPreview();
  }

  function setStudioTab(tab) {
    if (!studioPanels[tab]) return;
    activeStudioTab = tab;
    studioTabBtns.forEach((btn) => {
      const act = btn.dataset.studioTab === tab;
      btn.classList.toggle("is-active", act);
      btn.setAttribute("aria-selected", String(act));
    });
    Object.entries(studioPanels).forEach(([key, panel]) => {
      panel.hidden = key !== tab;
    });
    // Automatically zoom to Face Close-Up when editing Face, and Full Body when editing garments
    if (tab === "character" && studio.characterMode === "face" && studio.processed.face) {
      studioViewZoom = "head";
    } else if (tab !== "character") {
      studioViewZoom = "full";
    }
    syncStudioUI();
  }

  async function handleSlotFileUpload(slot, file) {
    if (!file) return;
    try {
      await studio.uploadAsset(slot, file);
      if (slot === "face") {
        studioViewZoom = "head";
        setStudioTab("character");
      } else if (slot === "character") {
        studioViewZoom = "full";
        setStudioTab("character");
      } else {
        studioViewZoom = "full";
        setStudioTab(slot);
      }
    } catch (_err) {
      announce(t("studio.invalidFile"));
    }
  }

  // =========================================================================
  // Accessible Demo Modal Lifecycle
  // =========================================================================

  function getFocusable(container) {
    const selectors = [
      "a[href]",
      "button:not([disabled])",
      "textarea:not([disabled])",
      "input:not([disabled]):not(.studio-file-input)",
      "select:not([disabled])",
      '[tabindex]:not([tabindex="-1"])'
    ].join(",");
    return Array.from(container.querySelectorAll(selectors)).filter(
      (el) => !el.hasAttribute("hidden") && el.offsetParent !== null
    );
  }

  function openDemoModal(name, triggerEl) {
    const entry = modalRegistry[name];
    if (!entry) return;

    if (activeDemoModal && activeDemoModal !== name) {
      const prevEntry = modalRegistry[activeDemoModal];
      prevEntry.backdrop.hidden = true;
      openModals.delete(activeDemoModal);
    }

    if (!activeDemoModal) {
      modalReturnFocus = triggerEl instanceof HTMLElement
        ? triggerEl
        : document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
    }

    if (name === "collections") {
      renderCollectionsModal();
    } else if (name === "details") {
      populateDetailsModal(displayed);
    } else if (name === "bag") {
      renderBagModal();
    } else if (name === "settings") {
      updateSettingsUI();
    } else if (name === "studio") {
      syncStudioUI();
    } else if (name === "about") {
      renderAboutBody();
    }

    activeDemoModal = name;
    openModals.add(name);
    clearAutoplayTimer();
    entry.backdrop.hidden = false;

    window.requestAnimationFrame(() => {
      const focusables = getFocusable(entry.dialog);
      if (focusables.length > 0) {
        focusables[0].focus();
      }
    });
  }

  function closeDemoModal(restoreFocus = true) {
    if (!activeDemoModal) return;
    const entry = modalRegistry[activeDemoModal];
    entry.backdrop.hidden = true;
    openModals.delete(activeDemoModal);
    activeDemoModal = null;

    if (restoreFocus && modalReturnFocus && document.contains(modalReturnFocus)) {
      modalReturnFocus.focus();
    }
    modalReturnFocus = null;
    scheduleAutoplay();
  }

  // =========================================================================
  // Event Listeners
  // =========================================================================

  // Navigation & CTA triggers
  collectionsBtn.addEventListener("click", () => openDemoModal("collections", collectionsBtn));
  studioNavBtn.addEventListener("click", () => openDemoModal("studio", studioNavBtn));
  settingsBtn.addEventListener("click", () => openDemoModal("settings", settingsBtn));
  bagBtn.addEventListener("click", () => openDemoModal("bag", bagBtn));
  shopNowBtn.addEventListener("click", () => openDemoModal("details", shopNowBtn));
  pillAddBtn.addEventListener("click", () => openDemoModal("details", pillAddBtn));
  customEditBtn.addEventListener("click", () => openDemoModal("studio", customEditBtn));
  customPillEditBtn.addEventListener("click", () => openDemoModal("studio", customPillEditBtn));
  customDownloadBtn.addEventListener("click", () => {
    studio.exportPng();
    announce(t("announce.exportedPng"));
  });

  wordmark.addEventListener("click", (event) => {
    event.preventDefault();
    if (stageMode !== "lookbook") {
      setStageMode("lookbook", true);
    }
    if (active !== 0 || transitionTarget !== null) {
      noteUserInput();
      requestProduct(0);
    }
  });

  // Language toggles (navbar + settings modal)
  document.querySelectorAll("[data-lang]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetLang = btn.dataset.lang;
      if (targetLang && targetLang !== currentLang) {
        applyLanguage(targetLang, true);
      }
    });
  });

  // Stage Character Switcher (Male / Female / Custom)
  charSwitcherBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.dataset.charMode;
      if (mode === "male" || mode === "female") {
        noteUserInput();
        setModelGender(mode, true);
        if (stageMode !== "lookbook") {
          setStageMode("lookbook", false);
        }
      } else if (mode === "custom") {
        if (studio.hasCustomOutfitLayers() || studio.hasCustomFace()) {
          if (stageMode === "custom") {
            openDemoModal("studio", btn);
          } else {
            setStageMode("custom", true);
          }
        } else {
          openDemoModal("studio", btn);
        }
      }
    });
  });

  // Settings Modal controls
  settingsModelGroup.querySelectorAll("[data-model-gender]").forEach((btn) => {
    btn.addEventListener("click", () => {
      setModelGender(btn.dataset.modelGender, true);
    });
  });

  settingsMotionGroup.querySelectorAll("[data-motion]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (prefersReducedMotion) return;
      const wantOn = btn.dataset.motion === "on";
      userPaused = !wantOn;
      updatePauseButtonUI();
      if (userPaused) {
        clearAutoplayTimer();
        announce(t("announce.rotationPaused"));
      } else {
        userHoldUntil = 0;
        scheduleAutoplay();
        announce(t("announce.rotationResumed"));
      }
    });
  });

  settingsOpenStudioBtn.addEventListener("click", () => openDemoModal("studio", studioNavBtn));
  settingsOpenAboutBtn.addEventListener("click", () => openDemoModal("about", settingsBtn));
  settingsResetStudioBtn.addEventListener("click", async () => {
    await studio.clearAll();
    if (stageMode === "custom") {
      setStageMode("lookbook", false);
    }
    announce(t("settings.resetDone"));
  });

  // Studio Modal controls
  studioGenderGroup.querySelectorAll("[data-studio-gender]").forEach((btn) => {
    btn.addEventListener("click", () => {
      setModelGender(btn.dataset.studioGender, false);
    });
  });

  if (studioViewGroup) {
    studioViewGroup.querySelectorAll("[data-studio-view]").forEach((btn) => {
      btn.addEventListener("click", () => {
        setStudioViewZoom(btn.dataset.studioView);
      });
    });
  }

  studioTabBtns.forEach((btn) => {
    btn.addEventListener("click", () => setStudioTab(btn.dataset.studioTab));
  });

  charModeGroup.querySelectorAll("[data-char-upload-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.dataset.charUploadMode;
      studio.setCharacterMode(mode);
      if (mode === "face" && studio.processed.face) {
        setStudioViewZoom("head");
      } else if (mode === "full") {
        setStudioViewZoom("full");
      }
    });
  });

  // Upload dropzones (click, keyboard, drag-and-drop)
  document.querySelectorAll(".studio-dropzone").forEach((zone) => {
    const slot = zone.dataset.uploadSlot;
    const input = slotDom[slot] && slotDom[slot].input;
    if (!input) return;

    zone.addEventListener("click", (event) => {
      if (event.target instanceof Element && event.target.closest("button")) return;
      input.click();
    });

    zone.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        if (event.target instanceof Element && event.target.closest("button")) return;
        event.preventDefault();
        input.click();
      }
    });

    zone.addEventListener("dragover", (event) => {
      event.preventDefault();
      zone.classList.add("is-dragover");
    });

    zone.addEventListener("dragleave", () => {
      zone.classList.remove("is-dragover");
    });

    zone.addEventListener("drop", (event) => {
      event.preventDefault();
      zone.classList.remove("is-dragover");
      const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
      if (file) handleSlotFileUpload(slot, file);
    });

    input.addEventListener("change", () => {
      const file = input.files && input.files[0];
      if (file) handleSlotFileUpload(slot, file);
      input.value = "";
    });
  });

  document.querySelectorAll("[data-trigger-upload]").forEach((btn) => {
    btn.addEventListener("click", (event) => {
      event.stopPropagation();
      const slot = btn.dataset.triggerUpload;
      if (slotDom[slot] && slotDom[slot].input) {
        slotDom[slot].input.click();
      }
    });
  });

  document.querySelectorAll("[data-remove-slot]").forEach((btn) => {
    btn.addEventListener("click", (event) => {
      event.stopPropagation();
      studio.removeAsset(btn.dataset.removeSlot);
    });
  });

  // Studio adjustment sliders & checkboxes
  ctrlVisible.addEventListener("change", () => {
    const slot = getEditableSlotForTab();
    if (slot) studio.updateTransform(slot, { visible: ctrlVisible.checked });
  });

  ctrlAutoMixBtn.addEventListener("click", () => {
    studio.autoMixFace();
    setStudioViewZoom("head");
  });

  ctrlResetLayer.addEventListener("click", () => {
    const slot = getEditableSlotForTab();
    if (slot) studio.resetLayerTransform(slot);
  });

  faceStyleGroup.querySelectorAll("[data-face-style]").forEach((btn) => {
    btn.addEventListener("click", () => {
      studio.updateTransform("face", { faceStyle: btn.dataset.faceStyle });
      setStudioViewZoom("head");
    });
  });

  ctrlAutoBg.addEventListener("change", () => {
    const slot = getEditableSlotForTab();
    if (!slot) return;
    studio.updateTransform(slot, { autoBg: ctrlAutoBg.checked }, slot !== "face");
  });

  ctrlBgTol.addEventListener("input", () => {
    valBgTol.textContent = ctrlBgTol.value;
    const slot = getEditableSlotForTab();
    if (!slot) return;
    if (bgTolDebounce !== null) window.clearTimeout(bgTolDebounce);
    bgTolDebounce = window.setTimeout(() => {
      bgTolDebounce = null;
      studio.updateTransform(slot, { bgTolerance: Number(ctrlBgTol.value) }, slot !== "face");
    }, 90);
  });

  shoePairGroup.querySelectorAll("[data-shoe-pair]").forEach((btn) => {
    btn.addEventListener("click", () => {
      studio.updateTransform("shoes", { pairMode: btn.dataset.shoePair });
    });
  });

  ctrlShoeSpacing.addEventListener("input", () => {
    valShoeSpacing.textContent = `${ctrlShoeSpacing.value}%`;
    studio.updateTransform("shoes", { spacing: Number(ctrlShoeSpacing.value) });
  });

  ctrlScale.addEventListener("input", () => {
    const slot = getEditableSlotForTab();
    if (!slot) return;
    valScale.textContent = `${ctrlScale.value}%`;
    studio.updateTransform(slot, { scale: Number(ctrlScale.value) });
  });

  ctrlX.addEventListener("input", () => {
    const slot = getEditableSlotForTab();
    if (!slot) return;
    valX.textContent = `${ctrlX.value}%`;
    studio.updateTransform(slot, { x: Number(ctrlX.value) });
  });

  ctrlY.addEventListener("input", () => {
    const slot = getEditableSlotForTab();
    if (!slot) return;
    valY.textContent = `${ctrlY.value}%`;
    studio.updateTransform(slot, { y: Number(ctrlY.value) });
  });

  ctrlRotation.addEventListener("input", () => {
    const slot = getEditableSlotForTab();
    if (!slot) return;
    valRotation.textContent = `${ctrlRotation.value}°`;
    studio.updateTransform(slot, { rotation: Number(ctrlRotation.value) });
  });

  ctrlOpacity.addEventListener("input", () => {
    const slot = getEditableSlotForTab();
    if (!slot) return;
    valOpacity.textContent = `${ctrlOpacity.value}%`;
    studio.updateTransform(slot, { opacity: Number(ctrlOpacity.value) });
  });

  ctrlSkinMatch.addEventListener("input", () => {
    valSkinMatch.textContent = `${ctrlSkinMatch.value}%`;
    studio.updateTransform("face", { skinMatch: Number(ctrlSkinMatch.value) });
  });

  ctrlFaceZoom.addEventListener("input", () => {
    valFaceZoom.textContent = `${ctrlFaceZoom.value}%`;
    studio.updateTransform("face", { cropZoom: Number(ctrlFaceZoom.value) });
  });

  ctrlFaceCropY.addEventListener("input", () => {
    valFaceCropY.textContent = `${ctrlFaceCropY.value}%`;
    studio.updateTransform("face", { cropShiftY: Number(ctrlFaceCropY.value) });
  });

  ctrlChinTrim.addEventListener("input", () => {
    valChinTrim.textContent = `${ctrlChinTrim.value}%`;
    studio.updateTransform("face", { chinTrim: Number(ctrlChinTrim.value) });
  });

  ctrlFeather.addEventListener("input", () => {
    valFeather.textContent = `${ctrlFeather.value}%`;
    studio.updateTransform("face", { feather: Number(ctrlFeather.value) });
  });

  ctrlBrightness.addEventListener("input", () => {
    valBrightness.textContent = `${ctrlBrightness.value}%`;
    studio.updateTransform("face", { brightness: Number(ctrlBrightness.value) });
  });

  // Direct drag-on-canvas to reposition active layer (zoom-aware!)
  studioCanvas.addEventListener("pointerdown", (event) => {
    const slot = getEditableSlotForTab();
    if (!slot || !studio.processed[slot] || !studio.transforms[slot].visible) return;
    studioCanvasDragging = true;
    studioCanvas.classList.add("is-dragging");
    studioCanvas.setPointerCapture(event.pointerId);
    studioDragStartClientX = event.clientX;
    studioDragStartClientY = event.clientY;
    studioDragStartPosX = studio.transforms[slot].x;
    studioDragStartPosY = studio.transforms[slot].y;
  });

  studioCanvas.addEventListener("pointermove", (event) => {
    if (!studioCanvasDragging) return;
    const slot = getEditableSlotForTab();
    if (!slot || !studio.transforms[slot]) return;
    const rect = studioCanvas.getBoundingClientRect();
    const aspect = 1024 / 1536;
    let drawW = rect.width;
    let drawH = rect.height;
    if (rect.width / Math.max(1, rect.height) > aspect) {
      drawW = rect.height * aspect;
    } else {
      drawH = rect.width / aspect;
    }
    const viewConst = window.FASHION_STUDIO_CONSTANTS && window.FASHION_STUDIO_CONSTANTS.HEAD_ZOOM_VIEW;
    const zoomScaleX = studioViewZoom === "head" && viewConst ? viewConst.sw / 1024 : 1;
    const zoomScaleY = studioViewZoom === "head" && viewConst ? viewConst.sh / 1536 : 1;
    const dxPct = ((event.clientX - studioDragStartClientX) / Math.max(1, drawW)) * 100 * zoomScaleX;
    const dyPct = ((event.clientY - studioDragStartClientY) / Math.max(1, drawH)) * 100 * zoomScaleY;
    const nx = Math.max(5, Math.min(95, Math.round((studioDragStartPosX + dxPct) * 5) / 5));
    const ny = Math.max(5, Math.min(96, Math.round((studioDragStartPosY + dyPct) * 5) / 5));
    studio.updateTransform(slot, { x: nx, y: ny });
  });

  const endStudioDrag = () => {
    if (!studioCanvasDragging) return;
    studioCanvasDragging = false;
    studioCanvas.classList.remove("is-dragging");
  };
  studioCanvas.addEventListener("pointerup", endStudioDrag);
  studioCanvas.addEventListener("pointercancel", endStudioDrag);

  studioClearAllBtn.addEventListener("click", async () => {
    await studio.clearAll();
    if (stageMode === "custom") {
      setStageMode("lookbook", false);
    }
    announce(t("settings.resetDone"));
  });

  studioDownloadBtn.addEventListener("click", () => {
    studio.exportPng();
    announce(t("announce.exportedPng"));
  });

  studioApplyBtn.addEventListener("click", () => {
    closeDemoModal(false);
    // If custom outfit pieces (or full character) exist, switch main stage to Full-Body Custom Outfit!
    // If ONLY a face photo is uploaded onto the Studio Model, stay in Lookbook so they see their face on the animated jackets (or full custom if desired)!
    if (studio.hasCustomOutfitLayers()) {
      setStageMode("custom", false);
    } else {
      setStageMode("lookbook", false);
      syncLookbookFaceOverlay();
    }
    announce(t("studio.stageApplied"));
  });

  // Size selection inside details modal
  sizeButtons.forEach((btn) => {
    btn.addEventListener("click", () => setSelectedSize(btn.dataset.size));
  });

  detailsAddToCartBtn.addEventListener("click", () => {
    addItemToBag(detailsProductId, detailsSelectedSize);
    openDemoModal("bag", bagBtn);
  });

  bagContinueBtn.addEventListener("click", () => closeDemoModal(true));
  bagClearBtn.addEventListener("click", clearBag);

  // Close buttons & backdrop clicks for demo modals
  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => closeDemoModal(true));
  });

  Object.values(modalRegistry).forEach(({ backdrop }) => {
    backdrop.addEventListener("click", (event) => {
      if (event.target === backdrop) closeDemoModal(true);
    });
  });

  // Explicit Previous / Next / Pause controls
  prevBtn.addEventListener("click", () => {
    noteUserInput();
    step(-1);
  });

  nextBtn.addEventListener("click", () => {
    noteUserInput();
    step(1);
  });

  pauseBtn.addEventListener("click", () => {
    if (prefersReducedMotion) {
      announce(t("announce.rotationReduced"));
      return;
    }
    userPaused = !userPaused;
    updatePauseButtonUI();
    if (userPaused) {
      clearAutoplayTimer();
      announce(t("announce.rotationPaused"));
    } else {
      userHoldUntil = 0;
      scheduleAutoplay();
      announce(t("announce.rotationResumed"));
    }
  });

  // Pagination dash clicks
  dotButtons.forEach((dot) => {
    dot.addEventListener("click", () => {
      const idx = Number(dot.dataset.index);
      noteUserInput();
      requestProduct(idx);
    });
  });

  // Hover & focus pause over shopping controls
  [cartPill, shopNowBtn].forEach((el) => {
    el.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse") setHoverShopping(true);
    });
    el.addEventListener("pointerleave", (event) => {
      if (event.pointerType === "mouse") setHoverShopping(false);
    });
  });

  window.addEventListener("blur", () => {
    setHoverShopping(false);
    pointerDownOnHero = false;
  });

  document.documentElement.addEventListener("mouseleave", () => {
    setHoverShopping(false);
  });

  hero.addEventListener("focusin", (event) => {
    const insideShopping = isShoppingControl(event.target);
    if (insideShopping !== focusShopping) {
      focusShopping = insideShopping;
      if (focusShopping) clearAutoplayTimer();
      else scheduleAutoplay();
    }
  });

  hero.addEventListener("focusout", (event) => {
    const nextInside = isShoppingControl(event.relatedTarget);
    if (nextInside !== focusShopping) {
      focusShopping = nextInside;
      if (focusShopping) clearAutoplayTimer();
      else scheduleAutoplay();
    }
  });

  // Wheel navigation
  window.addEventListener(
    "wheel",
    (event) => {
      if (openModals.size > 0 || stageMode !== "lookbook") return;
      event.preventDefault();

      const m = metrics || computeMetrics();
      let dy = event.deltaY;
      if (event.deltaMode === 1) dy *= 16;
      else if (event.deltaMode === 2) dy *= m.vh;

      if (dy === 0) return;

      const now = performance.now();
      if (now - lastWheelTime > 250 || (wheelAccum !== 0 && Math.sign(dy) !== Math.sign(wheelAccum))) {
        wheelAccum = 0;
      }
      lastWheelTime = now;
      wheelAccum += dy;

      if (Math.abs(wheelAccum) >= 50 && now - lastWheelStepTime >= 140) {
        const dir = wheelAccum > 0 ? 1 : -1;
        wheelAccum = 0;
        lastWheelStepTime = now;
        noteUserInput();
        step(dir);
      }
    },
    { passive: false }
  );

  // Pointer drag / touch swipe on hero
  hero.addEventListener("pointerdown", (event) => {
    if (openModals.size > 0 || stageMode !== "lookbook") return;
    if (event.button !== 0 && event.pointerType === "mouse") return;
    if (
      event.target instanceof Element &&
      event.target.closest("#heroNav, #charSwitcher, #cartPill, #customPill, #stageControls, #dots, #shopNowBtn, #customEditBtn, #customDownloadBtn")
    ) {
      return;
    }

    pointerDownOnHero = true;
    clearAutoplayTimer();
    dragPointerId = event.pointerId;
    dragStartX = event.clientX;
    dragStartY = event.clientY;
    dragMoved = false;
  });

  window.addEventListener("pointermove", (event) => {
    if (dragPointerId === null || event.pointerId !== dragPointerId) return;
    const dx = event.clientX - dragStartX;
    const dy = event.clientY - dragStartY;
    if (Math.hypot(dx, dy) > 12) dragMoved = true;
  });

  function endHeroPointer(event, cancelled) {
    if (dragPointerId === null || event.pointerId !== dragPointerId) return;

    const dx = event.clientX - dragStartX;
    const dy = event.clientY - dragStartY;
    const wasTouch = event.pointerType === "touch";

    dragPointerId = null;
    pointerDownOnHero = false;

    if (!cancelled && (Math.abs(dx) > 40 || Math.abs(dy) > 40)) {
      suppressNextPackshotClick = true;
      window.setTimeout(() => {
        suppressNextPackshotClick = false;
      }, 80);

      let dir = 0;
      if (Math.abs(dx) >= Math.abs(dy)) {
        dir = dx < 0 ? 1 : -1;
      } else if (wasTouch || Math.abs(dy) > 40) {
        dir = dy < 0 ? 1 : -1;
      }

      if (dir !== 0) {
        noteUserInput();
        step(dir);
        return;
      }
    } else if (dragMoved) {
      suppressNextPackshotClick = true;
      window.setTimeout(() => {
        suppressNextPackshotClick = false;
      }, 80);
    }

    scheduleAutoplay();
  }

  window.addEventListener("pointerup", (event) => endHeroPointer(event, false));
  window.addEventListener("pointercancel", (event) => endHeroPointer(event, true));

  // Keyboard navigation & modal Escape / focus trap
  document.addEventListener("keydown", (event) => {
    if (activeDemoModal) {
      const entry = modalRegistry[activeDemoModal];
      if (event.key === "Escape") {
        event.preventDefault();
        closeDemoModal(true);
        return;
      }
      if (event.key === "Tab") {
        const focusables = getFocusable(entry.dialog);
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
      return;
    }

    if (openModals.size > 0 || stageMode !== "lookbook") return;

    const tag = document.activeElement ? document.activeElement.tagName : "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

    if (event.key === "ArrowRight" || event.key === "ArrowDown" || event.key === "PageDown") {
      event.preventDefault();
      noteUserInput();
      step(1);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp" || event.key === "PageUp") {
      event.preventDefault();
      noteUserInput();
      step(-1);
    }
  });

  // Visibility pause
  document.addEventListener("visibilitychange", () => {
    tabHidden = document.hidden;
    if (tabHidden) clearAutoplayTimer();
    else scheduleAutoplay();
  });

  // Reduced motion live updates
  const onReducedMotionChange = (event) => {
    prefersReducedMotion = event.matches;
    updatePauseButtonUI();
    if (prefersReducedMotion) clearAutoplayTimer();
    else scheduleAutoplay();
  };
  if (typeof reducedMotionMQ.addEventListener === "function") {
    reducedMotionMQ.addEventListener("change", onReducedMotionChange);
  } else if (typeof reducedMotionMQ.addListener === "function") {
    reducedMotionMQ.addListener(onReducedMotionChange);
  }

  // Responsive layout updates
  let resizeRaf = null;
  window.addEventListener("resize", () => {
    if (resizeRaf !== null) return;
    resizeRaf = window.requestAnimationFrame(() => {
      resizeRaf = null;
      applyLayout(true);
    });
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      applyLayout(!swapping);
    });
  }

  // =========================================================================
  // Initialization
  // =========================================================================

  setModelGender(modelGender, false);
  setSingleWearPlate(0);
  applyLanguage(currentLang, false);
  syncCharacterSwitcherUI();
  updatePauseButtonUI();
  applyLayout(true);
  startLoadingReveal();
  studio.init();
})();
