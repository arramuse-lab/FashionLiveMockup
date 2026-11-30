(() => {
  "use strict";

  const PLATE_W = 2048;
  const PLATE_H = 1360;
  const SHEET_SIZE = 2048;
  const BAG_STORAGE_KEY = "fashion_live_mockup_bag_v1";
  const VALID_SIZES = ["XS", "S", "M", "L", "XL"];

  const PRODUCTS = [
    {
      id: 0,
      title: "Alpine Puffer",
      price: "$238.00",
      priceNum: 238,
      pillName: "Alpine Puffer Jacket",
      sub: "Ice Grey",
      box: { x: 134, y: 79, w: 760, h: 863 },
      desc: "Glossy ice-grey ripstop down puffer engineered for crisp cold-weather insulation with a high stand collar and concealed zip pockets."
    },
    {
      id: 1,
      title: "Ridge Fleece",
      price: "$148.00",
      priceNum: 148,
      pillName: "Ridge Fleece Jacket",
      sub: "Sage",
      box: { x: 1138, y: 79, w: 790, h: 863 },
      desc: "Lofty sage-green thermal fleece zip jacket cut with raglan shoulders, a clean funnel neck, and soft elasticated cuffs for everyday layering."
    },
    {
      id: 2,
      title: "Drift Shell",
      price: "$196.00",
      priceNum: 196,
      pillName: "Drift Shell Jacket",
      sub: "Light Grey",
      box: { x: 137, y: 1024, w: 748, h: 901 },
      desc: "Lightweight technical hooded shell in matte light grey with sealed seams, vertical weather-resistant chest pockets, and storm-cinch cuffs."
    },
    {
      id: 3,
      title: "Harbor Parka",
      price: "$284.00",
      priceNum: 284,
      pillName: "Harbor Parka",
      sub: "Navy",
      box: { x: 1146, y: 1011, w: 776, h: 966 },
      desc: "Longline deep-navy hooded parka built with a snap storm placket, insulated adjustable hood, and dual bellowed front pockets."
    }
  ];

  // DOM references
  const hero = document.getElementById("hero");
  const plateWrap = document.getElementById("plateWrap");
  const basePlate = document.getElementById("basePlate");
  const wearPlates = [
    document.getElementById("wearPlate0"),
    document.getElementById("wearPlate1"),
    document.getElementById("wearPlate2"),
    document.getElementById("wearPlate3")
  ];
  const rail = document.getElementById("rail");
  const flyerLayer = document.getElementById("flyerLayer");
  const titleMask = document.getElementById("titleMask");
  const priceMask = document.getElementById("priceMask");
  const shopNowBtn = document.getElementById("shopNowBtn");
  const dotsWrap = document.getElementById("dots");
  const dotButtons = Array.from(dotsWrap.querySelectorAll(".dot"));
  const cartPill = document.getElementById("cartPill");
  const pillThumb = document.getElementById("pillThumb");
  const pillThumbImg = document.getElementById("pillThumbImg");
  const pillMeta = document.getElementById("pillMeta");
  const pillName = document.getElementById("pillName");
  const pillSub = document.getElementById("pillSub");
  const pillPrice = document.getElementById("pillPrice");
  const pillAddBtn = document.getElementById("pillAddBtn");
  const stageControls = document.getElementById("stageControls");
  const prevBtn = document.getElementById("prevBtn");
  const nextBtn = document.getElementById("nextBtn");
  const pauseBtn = document.getElementById("pauseBtn");
  const iconPause = pauseBtn.querySelector(".icon-pause");
  const iconPlay = pauseBtn.querySelector(".icon-play");
  const tilesEl = document.getElementById("tiles");
  const liveAnnouncer = document.getElementById("liveAnnouncer");

  // Navigation buttons
  const collectionsBtn = document.getElementById("collectionsBtn");
  const wordmark = document.getElementById("wordmark");
  const accountBtn = document.getElementById("accountBtn");
  const bagBtn = document.getElementById("bagBtn");
  const bagBadge = document.getElementById("bagBadge");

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

  // Reduced motion media query
  const reducedMotionMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
  let prefersReducedMotion = reducedMotionMQ.matches;

  // Core garment state machine — tracks transitionTarget separately from active & queuedTarget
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

  // Cached metrics
  let metrics = null;

  // Shopping bag state
  let bagItems = loadBag();

  // =========================================================================
  // Packshot sprite helpers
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
    const shopRect = shopNowBtn.getBoundingClientRect();
    const cartRect = cartPill.getBoundingClientRect();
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

    const shopBottom = shopRect.height > 0 ? shopRect.bottom - heroRect.top : 224;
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
      : 204;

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

    if (rebuildRailNow && !swapping) {
      buildRail(active, false);
    }
  }

  // =========================================================================
  // Product rail & cart pill rendering
  // =========================================================================

  function createPackshotButton(productIndex, slotIndex, m) {
    const product = PRODUCTS[productIndex];
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "packshot";
    btn.dataset.product = String(productIndex);
    btn.dataset.slot = String(slotIndex);
    btn.setAttribute("aria-label", `Try on ${product.title}, ${product.price}`);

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
    const slotProducts = [(baseIndex + 1) % PRODUCTS.length, (baseIndex + 2) % PRODUCTS.length];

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
    const product = PRODUCTS[index];
    applyFittedCrop(pillThumbImg, product.box, m.pillThumbSize, m.pillThumbSize, 0.92);
  }

  function updatePillContent(index) {
    const product = PRODUCTS[index];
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

    titleMask.innerHTML = "";
    const titleSpan = document.createElement("span");
    titleSpan.className = "title-text";
    titleSpan.textContent = PRODUCTS[targetIndex].title;
    titleMask.appendChild(titleSpan);

    priceMask.innerHTML = "";
    const priceSpan = document.createElement("span");
    priceSpan.className = "price-text";
    priceSpan.textContent = PRODUCTS[targetIndex].price;
    priceMask.appendChild(priceSpan);

    buildRail(targetIndex, false);
    updateDots(targetIndex);
    updatePillContent(targetIndex);
    announce(`${PRODUCTS[targetIndex].title}, ${PRODUCTS[targetIndex].price}`);
  }

  function swapTo(T) {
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

    // 0 ms: Layer order — wear plate A stays fully opaque at z-index 1; wear plate T at z-index 2 held at opacity 0 until 420ms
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

    // 420–1180 ms: Wear plate T fades 0 -> 1 on top of A; bare base plate never shows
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

    // Title & price masks: old rolls 0 -> -105% (100–350ms), new rolls 105% -> 0 (350–800ms)
    const oldTitle = titleMask.querySelector(".title-text");
    const oldPrice = priceMask.querySelector(".price-text");

    const newTitle = document.createElement("span");
    newTitle.className = "title-text";
    newTitle.textContent = PRODUCTS[T].title;

    const newPrice = document.createElement("span");
    newPrice.className = "price-text";
    newPrice.textContent = PRODUCTS[T].price;

    if (oldTitle) {
      oldTitle.style.position = "absolute";
      oldTitle.style.top = "0";
      oldTitle.style.left = "0";
      oldTitle.style.width = "100%";
      const outTitleAnim = oldTitle.animate(
        [{ transform: "translateY(0)" }, { transform: "translateY(-105%)" }],
        {
          delay: 100,
          duration: 250,
          easing: "cubic-bezier(.55,0,.8,.3)",
          fill: "both"
        }
      );
      outTitleAnim.onfinish = () => oldTitle.remove();
    }
    titleMask.appendChild(newTitle);
    const inTitleAnim = newTitle.animate(
      [{ transform: "translateY(105%)" }, { transform: "translateY(0)" }],
      {
        delay: 350,
        duration: 450,
        easing: "cubic-bezier(.22,.61,.36,1)",
        fill: "both"
      }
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
        {
          delay: 100,
          duration: 250,
          easing: "cubic-bezier(.55,0,.8,.3)",
          fill: "both"
        }
      );
      outPriceAnim.onfinish = () => oldPrice.remove();
    }
    priceMask.appendChild(newPrice);
    const inPriceAnim = newPrice.animate(
      [{ transform: "translateY(105%)" }, { transform: "translateY(0)" }],
      {
        delay: 350,
        duration: 450,
        easing: "cubic-bezier(.22,.61,.36,1)",
        fill: "both"
      }
    );
    inPriceAnim.onfinish = () => {
      newPrice.style.transform = "";
      inPriceAnim.cancel();
    };

    // Rail packshots & flyer glide
    const railItems = Array.from(rail.querySelectorAll(".packshot"));
    const sourceBtn = railItems.find((el) => Number(el.dataset.product) === T) || null;
    const wasInRail = Boolean(sourceBtn);

    // 100–300 ms: Every rail packshot except the flyer fades to 0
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

    // Build flyer in its own layer (z-index 4) so rail rebuild at 600ms never interrupts flight
    const targetProduct = PRODUCTS[T];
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

    // 60–1010 ms (950 ms): Glide transform onto torso centre (ox + 1012*ps, oy + 710*ps)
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
      {
        delay: 60,
        duration: 950,
        easing: "cubic-bezier(.22,.9,.3,1)",
        fill: "both"
      }
    );

    // 60–1070 ms (1010 ms): Flyer opacity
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
    flyerOpAnim.onfinish = () => {
      flyer.remove();
    };

    // 600 ms: Rail rebuilds with T+1 and T+2, dash moves to T, cart pill crossfades
    window.setTimeout(() => {
      buildRail(T, true);
      updateDots(T);
      animatePillSwap(T);
    }, 600);

    // 1200 ms: Swap complete
    window.setTimeout(() => {
      if (oldTitle && oldTitle.isConnected) oldTitle.remove();
      if (oldPrice && oldPrice.isConnected) oldPrice.remove();
      if (flyer.isConnected) flyer.remove();

      setSingleWearPlate(T);
      active = T;
      displayed = T;
      transitionTarget = null;
      swapping = false;

      announce(`${PRODUCTS[T].title}, ${PRODUCTS[T].price}`);

      if (queuedTarget !== null) {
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
    const normalized = ((targetIndex % PRODUCTS.length) + PRODUCTS.length) % PRODUCTS.length;
    if (swapping) {
      if (normalized === transitionTarget) {
        queuedTarget = null;
      } else {
        queuedTarget = normalized;
      }
      return;
    }
    if (normalized === active) return;
    swapTo(normalized);
  }

  function step(dir) {
    const base = queuedTarget !== null
      ? queuedTarget
      : transitionTarget !== null
        ? transitionTarget
        : active;
    const next = ((base + dir) % PRODUCTS.length + PRODUCTS.length) % PRODUCTS.length;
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
      swapTo((active + 1) % PRODUCTS.length);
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
      pauseBtn.setAttribute("aria-label", "Automatic rotation disabled due to reduced motion");
    } else {
      pauseBtn.setAttribute(
        "aria-label",
        userPaused ? "Resume automatic rotation" : "Pause automatic rotation"
      );
    }
    iconPause.toggleAttribute("hidden", pausedVisual);
    iconPlay.toggleAttribute("hidden", !pausedVisual);
  }

  // =========================================================================
  // Loading reveal tiles (Section 9)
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
      if (tilesEl.isConnected) {
        tilesEl.remove();
      }
      revealComplete = true;
      scheduleAutoplay();
    }

    function runRevealAnimation() {
      if (revealStarted) return;
      revealStarted = true;

      const startTime = performance.now();
      let hiddenIndex = 0;

      // 1000 ms safety removal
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

    // Wait for base plate and wear plate 0 to decode, or 1800 ms failsafe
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
          item.productId < PRODUCTS.length &&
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
      // Storage unavailable (e.g. private mode quota) — keep in-memory session state
    }
  }

  function getBagCount() {
    return bagItems.reduce((sum, item) => sum + item.qty, 0);
  }

  function getBagSubtotal() {
    return bagItems.reduce((sum, item) => sum + PRODUCTS[item.productId].priceNum * item.qty, 0);
  }

  function updateBagBadge() {
    const count = getBagCount();
    bagBadge.textContent = String(count);
    const label = count === 1 ? "Shopping bag, 1 item" : `Shopping bag, ${count} items`;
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
    announce(`Added ${PRODUCTS[productId].pillName}, size ${size} to bag.`);
  }

  function updateBagItemQty(idx, delta) {
    const item = bagItems[idx];
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) {
      bagItems.splice(idx, 1);
    }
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
      announce(`Removed ${PRODUCTS[removed.productId].pillName}, size ${removed.size} from bag.`);
    }
  }

  function clearBag() {
    bagItems = [];
    saveBag();
    updateBagBadge();
    renderBagModal();
    announce("Shopping bag cleared.");
  }

  function renderBagModal() {
    bagBody.innerHTML = "";
    const subtotal = getBagSubtotal();
    bagSubtotal.textContent = `$${subtotal.toFixed(2)}`;
    bagClearBtn.hidden = bagItems.length === 0;

    if (bagItems.length === 0) {
      const empty = document.createElement("div");
      empty.className = "bag-empty";
      empty.innerHTML =
        "<p>Your demonstration bag is empty.</p><span>Select any jacket with Shop Now or Add to cart to choose a size and add it here.</span>";
      bagBody.appendChild(empty);
      return;
    }

    bagItems.forEach((item, idx) => {
      const product = PRODUCTS[item.productId];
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
      metaEl.textContent = `${product.sub} · Size ${item.size} · ${product.price} each`;

      const controls = document.createElement("div");
      controls.className = "bag-item__controls";

      const qtyGroup = document.createElement("div");
      qtyGroup.className = "bag-qty-group";

      const decBtn = document.createElement("button");
      decBtn.type = "button";
      decBtn.className = "bag-qty-btn";
      decBtn.textContent = "−";
      decBtn.setAttribute("aria-label", `Decrease quantity of ${product.pillName} size ${item.size}`);
      decBtn.addEventListener("click", () => updateBagItemQty(idx, -1));

      const qtyVal = document.createElement("span");
      qtyVal.className = "bag-qty-val";
      qtyVal.textContent = String(item.qty);

      const incBtn = document.createElement("button");
      incBtn.type = "button";
      incBtn.className = "bag-qty-btn";
      incBtn.textContent = "+";
      incBtn.setAttribute("aria-label", `Increase quantity of ${product.pillName} size ${item.size}`);
      incBtn.addEventListener("click", () => updateBagItemQty(idx, 1));

      qtyGroup.append(decBtn, qtyVal, incBtn);

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "bag-remove-btn";
      removeBtn.textContent = "Remove";
      removeBtn.setAttribute("aria-label", `Remove ${product.pillName} size ${item.size}`);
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
  // Collections & Product Details rendering
  // =========================================================================

  function renderCollectionsModal() {
    collectionsGrid.innerHTML = "";
    const currentIdx = transitionTarget !== null ? transitionTarget : active;

    PRODUCTS.forEach((product) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "collection-card";
      if (product.id === currentIdx) {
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

      if (product.id === currentIdx) {
        const badge = document.createElement("span");
        badge.className = "collection-card__badge";
        badge.textContent = "Wearing now";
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
    detailsSizeSelected.textContent = `Size: ${detailsSelectedSize}`;
    sizeButtons.forEach((btn) => {
      const selected = btn.dataset.size === detailsSelectedSize;
      btn.classList.toggle("is-selected", selected);
      btn.setAttribute("aria-checked", String(selected));
    });
  }

  function populateDetailsModal(productId) {
    const product = PRODUCTS[productId];
    detailsProductId = product.id;
    detailsModalTitle.textContent = product.pillName;
    detailsPrice.textContent = product.price;
    detailsColor.textContent = product.sub;
    detailsDesc.textContent = product.desc;
    applyFittedCrop(detailsPackshot, product.box, 196, 212, 0.9);
    setSelectedSize("M");
  }

  // =========================================================================
  // Accessible Demo Modal Lifecycle
  // =========================================================================

  function getFocusable(container) {
    const selectors = [
      "a[href]",
      "button:not([disabled])",
      "textarea:not([disabled])",
      "input:not([disabled])",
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
  accountBtn.addEventListener("click", () => openDemoModal("about", accountBtn));
  bagBtn.addEventListener("click", () => openDemoModal("bag", bagBtn));
  shopNowBtn.addEventListener("click", () => openDemoModal("details", shopNowBtn));
  pillAddBtn.addEventListener("click", () => openDemoModal("details", pillAddBtn));

  wordmark.addEventListener("click", (event) => {
    event.preventDefault();
    if (active !== 0 || transitionTarget !== null) {
      noteUserInput();
      requestProduct(0);
    }
  });

  // Size selection inside details modal
  sizeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      setSelectedSize(btn.dataset.size);
    });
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
      if (event.target === backdrop) {
        closeDemoModal(true);
      }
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
      announce("Automatic rotation stays off while reduced motion is enabled.");
      return;
    }
    userPaused = !userPaused;
    updatePauseButtonUI();
    if (userPaused) {
      clearAutoplayTimer();
      announce("Automatic jacket rotation paused.");
    } else {
      userHoldUntil = 0;
      scheduleAutoplay();
      announce("Automatic jacket rotation resumed.");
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

  // Hover & focus pause over shopping controls (packshots, cart pill, Shop Now)
  [cartPill, shopNowBtn].forEach((el) => {
    el.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse") {
        setHoverShopping(true);
      }
    });
    el.addEventListener("pointerleave", (event) => {
      if (event.pointerType === "mouse") {
        setHoverShopping(false);
      }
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
      if (focusShopping) {
        clearAutoplayTimer();
      } else {
        scheduleAutoplay();
      }
    }
  });

  hero.addEventListener("focusout", (event) => {
    const nextInside = isShoppingControl(event.relatedTarget);
    if (nextInside !== focusShopping) {
      focusShopping = nextInside;
      if (focusShopping) {
        clearAutoplayTimer();
      } else {
        scheduleAutoplay();
      }
    }
  });

  // Wheel navigation (Section 8)
  window.addEventListener(
    "wheel",
    (event) => {
      if (openModals.size > 0) return;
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
    if (openModals.size > 0) return;
    if (event.button !== 0 && event.pointerType === "mouse") return;
    if (
      event.target instanceof Element &&
      event.target.closest("#heroNav, #cartPill, #stageControls, #dots, #shopNowBtn")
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
    if (Math.hypot(dx, dy) > 12) {
      dragMoved = true;
    }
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

    if (openModals.size > 0) return;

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
    if (tabHidden) {
      clearAutoplayTimer();
    } else {
      scheduleAutoplay();
    }
  });

  // Reduced motion live updates
  const onReducedMotionChange = (event) => {
    prefersReducedMotion = event.matches;
    updatePauseButtonUI();
    if (prefersReducedMotion) {
      clearAutoplayTimer();
    } else {
      scheduleAutoplay();
    }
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

  // Re-measure once fonts finish loading so mobile shopNowBtn alignment is exact
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      applyLayout(!swapping);
    });
  }

  // =========================================================================
  // Initialization
  // =========================================================================

  setSingleWearPlate(0);
  updateBagBadge();
  updatePauseButtonUI();
  applyLayout(true);
  startLoadingReveal();
})();
