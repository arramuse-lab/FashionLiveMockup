(() => {
  "use strict";

  const DB_NAME = "fashion_live_mockup_studio_v1";
  const DB_STORE = "studio_state";
  const DB_KEY = "current";
  const MAX_UPLOAD_DIM = 1200;
  const CANVAS_W = 1024;
  const CANVAS_H = 1536;

  // Exact affine relationship between 2048x1360 Lookbook plates and 1024x1536 Full-Body plates
  const PLATE_AFFINE = {
    scale: 0.72,
    cropX0: 512,
    cropY0: 60,
    pasteX: 152,
    pasteY: 58
  };

  // Measured studio skin-tone RGB profiles of male (base.webp) and female (female-base.webp)
  const STUDIO_SKIN_TARGET = {
    male: { mean: [194.6, 144.3, 120.0], std: [34.3, 34.4, 32.3] },
    female: { mean: [193.7, 142.0, 111.7], std: [33.5, 33.0, 29.4] }
  };

  // Measured face & head placements (in Full-Body 1024x1536 percentages)
  const FACE_PRESETS = {
    mix: {
      male: { x: 50.1, y: 15.8, scale: 10.2, rotation: 0 },
      female: { x: 50.1, y: 15.5, scale: 10.4, rotation: 0 }
    },
    head: {
      male: { x: 50.1, y: 14.5, scale: 15.8, rotation: 0 },
      female: { x: 50.1, y: 14.3, scale: 16.0, rotation: 0 }
    }
  };

  // Crisp head & collar close-up viewport inside 1024x1536 Full-Body canvas (2:3 aspect)
  const HEAD_ZOOM_VIEW = {
    sx: 332,
    sy: 76,
    sw: 360,
    sh: 540
  };

  const DEFAULT_TRANSFORMS = {
    character: { x: 50, y: 50, scale: 100, rotation: 0, opacity: 100, visible: true },
    face: {
      x: 50.1,
      y: 15.5,
      scale: 10.4,
      rotation: 0,
      faceStyle: "mix", // "mix" (Auto Face Mix) | "head" (Replace Head)
      cropZoom: 100,
      cropShiftY: 0,
      chinTrim: 8,
      autoBg: true,
      bgTolerance: 36,
      feather: 42,
      skinMatch: 80,
      brightness: 100,
      opacity: 96,
      visible: true
    },
    top: { x: 50, y: 36.2, scale: 42, rotation: 0, opacity: 100, autoBg: true, bgTolerance: 34, visible: true },
    pants: { x: 50, y: 66.5, scale: 34, rotation: 0, opacity: 100, autoBg: true, bgTolerance: 34, visible: true },
    shoes: {
      x: 50,
      y: 89.8,
      scale: 26,
      rotation: 0,
      opacity: 100,
      autoBg: true,
      bgTolerance: 34,
      pairMode: "pair",
      spacing: 13.5,
      visible: true
    }
  };

  function cloneDefaults() {
    return JSON.parse(JSON.stringify(DEFAULT_TRANSFORMS));
  }

  function fullToLookbookRect(xPct, yPct, scalePct, aspect) {
    const fullX = (xPct / 100) * CANVAS_W;
    const fullY = (yPct / 100) * CANVAS_H;
    const fullW = (scalePct / 100) * CANVAS_W;
    const fullH = fullW * aspect;

    return {
      x: PLATE_AFFINE.cropX0 + (fullX - PLATE_AFFINE.pasteX) / PLATE_AFFINE.scale,
      y: PLATE_AFFINE.cropY0 + (fullY - PLATE_AFFINE.pasteY) / PLATE_AFFINE.scale,
      w: fullW / PLATE_AFFINE.scale,
      h: fullH / PLATE_AFFINE.scale
    };
  }

  // =========================================================================
  // IndexedDB persistence with safe in-memory fallback
  // =========================================================================

  function openDb() {
    return new Promise((resolve, reject) => {
      if (typeof window.indexedDB === "undefined") {
        reject(new Error("IndexedDB unavailable"));
        return;
      }
      const req = window.indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(DB_STORE)) {
          db.createObjectStore(DB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error("IndexedDB open error"));
    });
  }

  async function saveStudioState(payload) {
    try {
      const db = await openDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(DB_STORE, "readwrite");
        tx.objectStore(DB_STORE).put(payload, DB_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    } catch (_err) {
      // ignore
    }
  }

  async function loadStudioState() {
    try {
      const db = await openDb();
      const data = await new Promise((resolve, reject) => {
        const tx = db.transaction(DB_STORE, "readonly");
        const req = tx.objectStore(DB_STORE).get(DB_KEY);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
      db.close();
      return data;
    } catch (_err) {
      return null;
    }
  }

  async function clearStudioStorage() {
    try {
      const db = await openDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(DB_STORE, "readwrite");
        tx.objectStore(DB_STORE).delete(DB_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    } catch (_err) {
      // ignore
    }
  }

  // =========================================================================
  // Image Loading, Resizing & Background Removal
  // =========================================================================

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Failed to load image"));
      img.src = src;
    });
  }

  function fileToNormalizedDataUrl(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type || !file.type.startsWith("image/")) {
        reject(new Error("INVALID_FILE"));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("READ_ERROR"));
      reader.onload = async () => {
        try {
          const rawUrl = String(reader.result || "");
          const img = await loadImage(rawUrl);
          const scale = Math.min(1, MAX_UPLOAD_DIM / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
          const w = Math.max(1, Math.round(img.naturalWidth * scale));
          const h = Math.max(1, Math.round(img.naturalHeight * scale));
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, w, h);
          resolve({
            dataUrl: canvas.toDataURL("image/png"),
            width: w,
            height: h,
            name: file.name || "image.png"
          });
        } catch (err) {
          reject(err);
        }
      };
      reader.readAsDataURL(file);
    });
  }

  function sampleBorderBgColor(data, w, h) {
    const pts = [];
    const stepX = Math.max(1, Math.floor(w / 10));
    const stepY = Math.max(1, Math.floor(h / 10));
    for (let x = 1; x < w - 1; x += stepX) {
      pts.push([x, 1]);
      pts.push([x, Math.max(1, h - 2)]);
    }
    for (let y = 1; y < h - 1; y += stepY) {
      pts.push([1, y]);
      pts.push([Math.max(1, w - 2), y]);
    }
    let sr = 0;
    let sg = 0;
    let sb = 0;
    let n = 0;
    for (let i = 0; i < pts.length; i += 1) {
      const idx = (pts[i][1] * w + pts[i][0]) * 4;
      if (data[idx + 3] > 200) {
        sr += data[idx];
        sg += data[idx + 1];
        sb += data[idx + 2];
        n += 1;
      }
    }
    if (n === 0) return [245, 245, 245];
    return [sr / n, sg / n, sb / n];
  }

  function removeBorderBackgroundOnCanvas(canvas, tolerance = 34, forceRun = false) {
    const w = canvas.width;
    const h = canvas.height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;

    if (!forceRun) {
      let transparentBorderCount = 0;
      let totalBorderCount = 0;
      const stepX = Math.max(1, Math.floor(w / 40));
      const stepY = Math.max(1, Math.floor(h / 40));
      for (let x = 0; x < w; x += stepX) {
        totalBorderCount += 2;
        if (data[(0 * w + x) * 4 + 3] < 200) transparentBorderCount += 1;
        if (data[((h - 1) * w + x) * 4 + 3] < 200) transparentBorderCount += 1;
      }
      for (let y = 0; y < h; y += stepY) {
        totalBorderCount += 2;
        if (data[(y * w + 0) * 4 + 3] < 200) transparentBorderCount += 1;
        if (data[(y * w + (w - 1)) * 4 + 3] < 200) transparentBorderCount += 1;
      }
      if (transparentBorderCount / Math.max(1, totalBorderCount) > 0.25) {
        return imgData;
      }
    }

    const [bgR, bgG, bgB] = sampleBorderBgColor(data, w, h);

    const visited = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let head = 0;
    let tail = 0;

    const tolDist = tolerance * 2.25;
    const softDist = tolDist * 1.45;
    const nbTol = Math.max(24, tolerance * 1.35);

    const enqueueIfBg = (x, y) => {
      const p = y * w + x;
      if (visited[p]) return;
      const idx = p * 4;
      if (data[idx + 3] < 60) {
        visited[p] = 1;
        queue[tail++] = p;
        return;
      }
      const d = Math.abs(data[idx] - bgR) + Math.abs(data[idx + 1] - bgG) + Math.abs(data[idx + 2] - bgB);
      if (d <= softDist) {
        visited[p] = 1;
        queue[tail++] = p;
      }
    };

    for (let x = 0; x < w; x += 1) {
      enqueueIfBg(x, 0);
      enqueueIfBg(x, h - 1);
    }
    for (let y = 0; y < h; y += 1) {
      enqueueIfBg(0, y);
      enqueueIfBg(w - 1, y);
    }

    while (head < tail) {
      const p = queue[head++];
      const x = p % w;
      const y = (p - x) / w;
      const idx = p * 4;
      const wasTransparent = data[idx + 3] < 60;
      const r0 = wasTransparent ? bgR : data[idx];
      const g0 = wasTransparent ? bgG : data[idx + 1];
      const b0 = wasTransparent ? bgB : data[idx + 2];

      const neighbors = [];
      if (x > 0) neighbors.push(p - 1);
      if (x + 1 < w) neighbors.push(p + 1);
      if (y > 0) neighbors.push(p - w);
      if (y + 1 < h) neighbors.push(p + w);

      for (let i = 0; i < neighbors.length; i += 1) {
        const np = neighbors[i];
        if (visited[np]) continue;
        const nidx = np * 4;
        if (data[nidx + 3] < 60) {
          visited[np] = 1;
          queue[tail++] = np;
          continue;
        }
        const nr = data[nidx];
        const ng = data[nidx + 1];
        const nb = data[nidx + 2];
        const dBg = Math.abs(nr - bgR) + Math.abs(ng - bgG) + Math.abs(nb - bgB);
        const dNb = Math.abs(nr - r0) + Math.abs(ng - g0) + Math.abs(nb - b0);
        if (dBg <= tolDist && dNb <= nbTol) {
          visited[np] = 1;
          queue[tail++] = np;
        }
      }
    }

    for (let p = 0; p < w * h; p += 1) {
      if (visited[p]) data[p * 4 + 3] = 0;
    }

    // Soften 2px anti-aliased fringe along removed background boundary
    for (let y = 1; y < h - 1; y += 1) {
      const row = y * w;
      for (let x = 1; x < w - 1; x += 1) {
        const p = row + x;
        if (visited[p]) continue;
        const bgNeighbors = visited[p - 1] + visited[p + 1] + visited[p - w] + visited[p + w];
        if (bgNeighbors > 0) {
          const idx = p * 4;
          const dBg = Math.abs(data[idx] - bgR) + Math.abs(data[idx + 1] - bgG) + Math.abs(data[idx + 2] - bgB);
          if (dBg < softDist * 1.45) {
            const factor = Math.max(0.1, Math.min(1, (dBg - tolDist * 0.65) / (softDist * 0.9)));
            data[idx + 3] = Math.round(data[idx + 3] * factor);
          } else if (bgNeighbors >= 3) {
            data[idx + 3] = Math.round(data[idx + 3] * 0.5);
          }
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
    return imgData;
  }

  async function processGarmentImage(rawDataUrl, autoBg, tolerance = 34) {
    const img = await loadImage(rawDataUrl);
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);

    if (!autoBg) {
      return { dataUrl: rawDataUrl, img, width: w, height: h };
    }

    const imgData = removeBorderBackgroundOnCanvas(canvas, tolerance, false);
    const data = imgData.data;

    let minX = w;
    let minY = h;
    let maxX = 0;
    let maxY = 0;
    for (let y = 0; y < h; y += 1) {
      const row = y * w;
      for (let x = 0; x < w; x += 1) {
        if (data[(row + x) * 4 + 3] > 24) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxX > minX + 4 && maxY > minY + 4) {
      const pad = 4;
      const cx = Math.max(0, minX - pad);
      const cy = Math.max(0, minY - pad);
      const cw = Math.min(w - cx, maxX - minX + 1 + pad * 2);
      const ch = Math.min(h - cy, maxY - minY + 1 + pad * 2);
      const cropped = document.createElement("canvas");
      cropped.width = cw;
      cropped.height = ch;
      cropped.getContext("2d").drawImage(canvas, cx, cy, cw, ch, 0, 0, cw, ch);
      const outUrl = cropped.toDataURL("image/png");
      const outImg = await loadImage(outUrl);
      return { dataUrl: outUrl, img: outImg, width: cw, height: ch };
    }

    const outUrl = canvas.toDataURL("image/png");
    const outImg = await loadImage(outUrl);
    return { dataUrl: outUrl, img: outImg, width: w, height: h };
  }

  // =========================================================================
  // Automatic Face Localization + Seamless Frequency-Separated Auto-Mix Engine
  // =========================================================================

  function isSkinRgb(r, g, b) {
    const y = 0.299 * r + 0.587 * g + 0.114 * b;
    const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
    const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
    return (
      y > 40 &&
      y < 245 &&
      cb >= 76 &&
      cb <= 128 &&
      cr >= 132 &&
      cr <= 179 &&
      r > g + 3 &&
      r > b + 7 &&
      Math.abs(r - g) < 110
    );
  }

  /**
   * Computes a smooth low-frequency illumination/color map (downscale -> upscale).
   * Cross-browser fast & works identically on iOS Safari without relying on ctx.filter.
   */
  function buildLowFreqMap(sourceCanvas, gridW = 16, gridH = 20) {
    const small = document.createElement("canvas");
    small.width = gridW;
    small.height = gridH;
    const sctx = small.getContext("2d");
    sctx.imageSmoothingEnabled = true;
    sctx.imageSmoothingQuality = "high";
    sctx.drawImage(sourceCanvas, 0, 0, gridW, gridH);

    const up = document.createElement("canvas");
    up.width = sourceCanvas.width;
    up.height = sourceCanvas.height;
    const uctx = up.getContext("2d", { willReadFrequently: true });
    uctx.imageSmoothingEnabled = true;
    uctx.imageSmoothingQuality = "high";
    uctx.drawImage(small, 0, 0, up.width, up.height);
    return uctx.getImageData(0, 0, up.width, up.height).data;
  }

  /**
   * Detects the face bounding box in normalized coordinates (0..1) + sampled border background color.
   */
  async function detectFaceBox(img) {
    const iw = img.naturalWidth || img.width || 1;
    const ih = img.naturalHeight || img.height || 1;

    // Sample border background color of the uploaded portrait for wall-halo guard
    const aw = 160;
    const ah = Math.max(40, Math.round((ih / iw) * aw));
    const c = document.createElement("canvas");
    c.width = aw;
    c.height = ah;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, aw, ah);
    const data = ctx.getImageData(0, 0, aw, ah).data;
    const bgColor = sampleBorderBgColor(data, aw, ah);

    // 1. Try native FaceDetector if available
    if (typeof window.FaceDetector === "function") {
      try {
        const detector = new window.FaceDetector({ fastMode: true, maxDetectedFaces: 1 });
        const faces = await detector.detect(img);
        if (faces && faces.length > 0 && faces[0].boundingBox) {
          const b = faces[0].boundingBox;
          if (b.width > iw * 0.08 && b.height > ih * 0.08) {
            return {
              cx: (b.x + b.width * 0.5) / iw,
              cy: (b.y + b.height * 0.5) / ih,
              w: b.width / iw,
              h: b.height / ih,
              bgColor,
              source: "native"
            };
          }
        }
      } catch (_err) {
        // Fallback below
      }
    }

    // 2. Universal YCbCr skin-cluster + eye-line detector
    const skin = new Uint8Array(aw * ah);
    for (let y = 0; y < ah; y += 1) {
      const row = y * aw;
      for (let x = 0; x < aw; x += 1) {
        const idx = (row + x) * 4;
        if (data[idx + 3] < 128) continue;
        if (isSkinRgb(data[idx], data[idx + 1], data[idx + 2])) {
          skin[row + x] = 1;
        }
      }
    }

    const visited = new Uint8Array(aw * ah);
    const queue = new Int32Array(aw * ah);
    let bestComp = null;
    let bestScore = 0;

    for (let y = 2; y < Math.floor(ah * 0.88); y += 1) {
      for (let x = 2; x < aw - 2; x += 1) {
        const start = y * aw + x;
        if (!skin[start] || visited[start]) continue;
        let head = 0;
        let tail = 0;
        visited[start] = 1;
        queue[tail++] = start;

        let count = 0;
        let sumX = 0;
        let sumY = 0;
        const xs = [];
        const ys = [];

        while (head < tail) {
          const p = queue[head++];
          const px = p % aw;
          const py = (p - px) / aw;
          count += 1;
          sumX += px;
          sumY += py;
          xs.push(px);
          ys.push(py);

          if (px > 0 && skin[p - 1] && !visited[p - 1]) {
            visited[p - 1] = 1;
            queue[tail++] = p - 1;
          }
          if (px + 1 < aw && skin[p + 1] && !visited[p + 1]) {
            visited[p + 1] = 1;
            queue[tail++] = p + 1;
          }
          if (py > 0 && skin[p - aw] && !visited[p - aw]) {
            visited[p - aw] = 1;
            queue[tail++] = p - aw;
          }
          if (py + 1 < ah && skin[p + aw] && !visited[p + aw]) {
            visited[p + aw] = 1;
            queue[tail++] = p + aw;
          }
        }

        if (count < aw * ah * 0.012) continue;

        const meanX = sumX / count;
        const meanY = sumY / count;
        const dxNorm = Math.abs(meanX / aw - 0.5);
        const dyNorm = Math.abs(meanY / ah - 0.4);
        const score = count * Math.max(0.25, 1 - dxNorm * 1.3) * Math.max(0.25, 1 - dyNorm * 1.1);

        if (score > bestScore) {
          bestScore = score;
          bestComp = { xs, ys, count };
        }
      }
    }

    if (!bestComp) {
      const boxW = Math.min(0.56, (0.56 * ih) / Math.max(1, iw));
      return { cx: 0.5, cy: 0.42, w: boxW, h: Math.min(0.7, boxW * 1.24 * (iw / ih)), bgColor, source: "fallback" };
    }

    bestComp.xs.sort((a, b) => a - b);
    bestComp.ys.sort((a, b) => a - b);
    const n = bestComp.count;
    // Tight inner percentiles (8%..92%) cleanly exclude stray ears/neck wings
    const x0 = bestComp.xs[Math.floor(n * 0.08)];
    const x1 = bestComp.xs[Math.min(n - 1, Math.floor(n * 0.92))];
    const y0 = bestComp.ys[Math.floor(n * 0.05)];
    const y1 = bestComp.ys[Math.min(n - 1, Math.floor(n * 0.94))];

    const rawW = Math.max(12, x1 - x0);
    const maxFaceH = rawW * 1.28;
    const effH = Math.min(Math.max(14, y1 - y0), maxFaceH);
    const faceCx = (x0 + x1) * 0.5;
    const faceCy = y0 + effH * 0.52;

    return {
      cx: Math.max(0.12, Math.min(0.88, faceCx / aw)),
      cy: Math.max(0.12, Math.min(0.85, faceCy / ah)),
      w: Math.max(0.14, Math.min(0.9, rawW / aw)),
      h: Math.max(0.16, Math.min(0.9, effH / ah)),
      bgColor,
      source: "skin"
    };
  }

  /**
   * Builds the Auto-Mixed Face canvas (frequency-separated seamless skin & lighting transfer
   * onto the studio model's exact face patch + background-halo guard + anatomical face mask)
   * OR Replace-Head canvas (clean background removal on pre-cropped opaque canvas + chin trim).
   */
  function buildProcessedFaceCanvas(img, faceBox, tf, targetGender, baseModelImg) {
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    const style = tf.faceStyle === "head" ? "head" : "mix";
    const zoomFactor = Math.max(0.6, Math.min(2.6, (tf.cropZoom ?? 100) / 100));
    const shiftYPct = (tf.cropShiftY ?? 0) / 100;
    const mixStrength = Math.max(0, Math.min(1, (tf.skinMatch ?? 80) / 100));
    const bright = Math.max(0.55, Math.min(1.5, (tf.brightness ?? 100) / 100));

    const fb = faceBox || { cx: 0.5, cy: 0.42, w: 0.5, h: 0.6, bgColor: [240, 240, 240] };
    const facePxW = fb.w * iw;
    const facePxH = fb.h * ih;

    if (style === "mix") {
      const outW = 380;
      const outH = 475; // 1 : 1.25 anatomical face shield ratio
      const off = document.createElement("canvas");
      off.width = outW;
      off.height = outH;
      const ctx = off.getContext("2d", { willReadFrequently: true });

      // Tight inner-face crop (0.98x detected skin width) so bangs, ears & wall stay outside the shield!
      const desiredW = Math.max(facePxW * 0.98, (facePxH * 0.96) / 1.25) / zoomFactor;
      const desiredH = desiredW * (outH / outW);
      const sx = fb.cx * iw - desiredW * 0.5;
      // Slight downward shift (+0.03) avoids hair bangs at the very top of forehead
      const sy = fb.cy * ih - desiredH * 0.47 + shiftYPct * desiredH;

      ctx.drawImage(img, sx, sy, desiredW, desiredH, 0, 0, outW, outH);

      // Build target low-frequency skin/lighting map directly from the actual studio model's face!
      let targetLow = null;
      if (baseModelImg) {
        const tPatch = document.createElement("canvas");
        tPatch.width = outW;
        tPatch.height = outH;
        const tctx = tPatch.getContext("2d");
        const dstW = (tf.scale / 100) * CANVAS_W;
        const dstH = dstW * (outH / outW);
        const dstX = (tf.x / 100) * CANVAS_W - dstW * 0.5;
        const dstY = (tf.y / 100) * CANVAS_H - dstH * 0.5;
        tctx.drawImage(baseModelImg, dstX, dstY, dstW, dstH, 0, 0, outW, outH);
        targetLow = buildLowFreqMap(tPatch, 12, 15);
      }

      // Compute uploaded face skin RGB average for global color cast alignment
      const srcImgData = ctx.getImageData(0, 0, outW, outH);
      const data = srcImgData.data;

      let sr = 0;
      let sg = 0;
      let sb = 0;
      let skinCnt = 0;
      for (let y = Math.floor(outH * 0.2); y < Math.floor(outH * 0.82); y += 2) {
        const row = y * outW;
        for (let x = Math.floor(outW * 0.2); x < Math.floor(outW * 0.8); x += 2) {
          const idx = (row + x) * 4;
          if (isSkinRgb(data[idx], data[idx + 1], data[idx + 2])) {
            sr += data[idx];
            sg += data[idx + 1];
            sb += data[idx + 2];
            skinCnt += 1;
          }
        }
      }
      const targetProfile = STUDIO_SKIN_TARGET[targetGender] || STUDIO_SKIN_TARGET.female;
      const meanR = skinCnt > 40 ? sr / skinCnt : targetProfile.mean[0];
      const meanG = skinCnt > 40 ? sg / skinCnt : targetProfile.mean[1];
      const meanB = skinCnt > 40 ? sb / skinCnt : targetProfile.mean[2];

      const gainR = 1 + (Math.max(0.75, Math.min(1.32, targetProfile.mean[0] / Math.max(30, meanR))) - 1) * mixStrength * 0.65;
      const gainG = 1 + (Math.max(0.75, Math.min(1.32, targetProfile.mean[1] / Math.max(30, meanG))) - 1) * mixStrength * 0.65;
      const gainB = 1 + (Math.max(0.75, Math.min(1.32, targetProfile.mean[2] / Math.max(30, meanB))) - 1) * mixStrength * 0.65;

      // Apply global skin-tone gain first, then build source low-frequency lighting map
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const guard = Math.min(1, lum / 75);
        data[i] = Math.max(0, Math.min(255, r * (1 + (gainR - 1) * guard) * bright));
        data[i + 1] = Math.max(0, Math.min(255, g * (1 + (gainG - 1) * guard) * bright));
        data[i + 2] = Math.max(0, Math.min(255, b * (1 + (gainB - 1) * guard) * bright));
      }
      ctx.putImageData(srcImgData, 0, 0);

      // Frequency-separated low-frequency seamless lighting transfer (Poisson-like blend!)
      const srcLow = targetLow ? buildLowFreqMap(off, 12, 15) : null;
      const finalImgData = ctx.getImageData(0, 0, outW, outH);
      const out = finalImgData.data;

      const featherAmt = Math.max(0.18, Math.min(0.65, (tf.feather ?? 42) / 100));
      const innerCut = Math.max(0.28, 0.88 - featherAmt * 0.92);
      const [bgR, bgG, bgB] = fb.bgColor || [245, 245, 245];

      for (let y = 0; y < outH; y += 1) {
        const ny = (y / (outH - 1)) * 2 - 1;
        // Anatomical jawline & forehead taper
        const jawTaper =
          ny > 0.08
            ? 1.0 - 0.28 * Math.pow((ny - 0.08) / 0.92, 1.45)
            : 1.0 - 0.1 * Math.pow(Math.max(0, -ny - 0.25) / 0.75, 1.5);
        const row = y * outW;

        for (let x = 0; x < outW; x += 1) {
          const idx = (row + x) * 4;
          const nx = ((x / (outW - 1)) * 2 - 1) / Math.max(0.52, jawTaper);
          const r = Math.pow(Math.pow(Math.abs(nx), 2.1) + Math.pow(Math.abs(ny), 2.1), 1 / 2.1);

          if (r >= 0.98) {
            out[idx + 3] = 0;
            continue;
          }

          let cr = out[idx];
          let cg = out[idx + 1];
          let cb = out[idx + 2];

          // Seamless low-frequency illumination match (stronger near outer cheeks/forehead/jaw!)
          if (targetLow && srcLow && mixStrength > 0.01) {
            const lum = 0.299 * cr + 0.587 * cg + 0.114 * cb;
            const darkGuard = Math.min(1, lum / 72);
            const radialWeight = 0.34 + 0.62 * Math.min(1, Math.pow(r / 0.95, 1.3));
            const wLow = mixStrength * radialWeight * darkGuard;
            cr = Math.max(0, Math.min(255, cr + (targetLow[idx] - srcLow[idx]) * wLow));
            cg = Math.max(0, Math.min(255, cg + (targetLow[idx + 1] - srcLow[idx + 1]) * wLow));
            cb = Math.max(0, Math.min(255, cb + (targetLow[idx + 2] - srcLow[idx + 2]) * wLow));
            out[idx] = cr;
            out[idx + 1] = cg;
            out[idx + 2] = cb;
          }

          // Smooth cosine feather along anatomical face perimeter
          let alphaFactor = 1;
          if (r > innerCut) {
            const t = (r - innerCut) / Math.max(0.05, 0.98 - innerCut);
            alphaFactor = 0.5 * (1 + Math.cos(Math.PI * t));
          }

          // Background-Halo Guard in outer zone (r > 0.48):
          // Suppresses any bright neutral wall / background pixels peeking beside narrow cheeks or chin!
          if (r > 0.48 && alphaFactor > 0) {
            const origR = srcImgData.data[idx];
            const origG = srcImgData.data[idx + 1];
            const origB = srcImgData.data[idx + 2];
            const dWall = Math.abs(origR - bgR) + Math.abs(origG - bgG) + Math.abs(origB - bgB);
            const maxC = Math.max(origR, origG, origB);
            const minC = Math.min(origR, origG, origB);
            const sat = maxC - minC;
            const isNeutralBright = maxC > 205 && sat < 26;
            if (dWall < 55 || isNeutralBright) {
              const rimT = Math.min(1, (r - 0.48) / 0.32);
              alphaFactor *= 1 - rimT * 0.92;
            }
          }

          out[idx + 3] = Math.round(out[idx + 3] * alphaFactor);
        }
      }

      ctx.putImageData(finalImgData, 0, 0);
      return { canvas: off, aspect: outH / outW };
    }

    // Replace Head mode: keeps user's hair + head, removes background cleanly BEFORE crop so border isn't transparent!
    const cleanSrc = document.createElement("canvas");
    cleanSrc.width = iw;
    cleanSrc.height = ih;
    const cctx = cleanSrc.getContext("2d", { willReadFrequently: true });
    cctx.drawImage(img, 0, 0, iw, ih);
    if (tf.autoBg !== false) {
      removeBorderBackgroundOnCanvas(cleanSrc, tf.bgTolerance ?? 36, false);
    }

    const outW = 460;
    const outH = 540;
    const off = document.createElement("canvas");
    off.width = outW;
    off.height = outH;
    const ctx = off.getContext("2d", { willReadFrequently: true });

    const desiredW = Math.max(facePxW * 1.72, (facePxH * 1.65) / (outH / outW)) / zoomFactor;
    const desiredH = desiredW * (outH / outW);
    const sx = fb.cx * iw - desiredW * 0.5;
    const sy = fb.cy * ih - desiredH * 0.52 + shiftYPct * desiredH;

    ctx.drawImage(cleanSrc, sx, sy, desiredW, desiredH, 0, 0, outW, outH);

    // Subtle skin-only studio lighting harmonization (never brightens background/hair!)
    const imgData = ctx.getImageData(0, 0, outW, outH);
    const data = imgData.data;
    const chinTrimPct = Math.max(0, Math.min(0.55, (tf.chinTrim ?? 8) / 100));
    const bottomCutY = outH * (1 - chinTrimPct);
    const fadeBand = Math.max(18, outH * 0.08);

    for (let y = 0; y < outH; y += 1) {
      const row = y * outW;
      for (let x = 0; x < outW; x += 1) {
        const idx = (row + x) * 4;
        if (data[idx + 3] === 0) continue;

        if (Math.abs(bright - 1) > 0.01) {
          data[idx] = Math.max(0, Math.min(255, data[idx] * bright));
          data[idx + 1] = Math.max(0, Math.min(255, data[idx + 1] * bright));
          data[idx + 2] = Math.max(0, Math.min(255, data[idx + 2] * bright));
        }

        const nx = (x / (outW - 1)) * 2 - 1;
        const shoulderLift = Math.pow(Math.abs(nx), 1.8) * outH * 0.18;
        const localCutY = bottomCutY - shoulderLift;
        let factor = 1;

        if (y > localCutY) {
          factor = 0;
        } else if (y > localCutY - fadeBand) {
          const t = (y - (localCutY - fadeBand)) / fadeBand;
          factor *= 0.5 * (1 + Math.cos(Math.PI * t));
        }

        const ny = (y / (outH - 1)) * 2 - 1;
        const r = Math.hypot(nx * 0.96, ny * 0.96);
        if (r > 0.88) {
          const t = Math.min(1, (r - 0.88) / 0.12);
          factor *= 0.5 * (1 + Math.cos(Math.PI * t));
        }

        data[idx + 3] = Math.round(data[idx + 3] * factor);
      }
    }

    ctx.putImageData(imgData, 0, 0);
    return { canvas: off, aspect: outH / outW };
  }

  function drawFullBodyHeadEraser(ctx) {
    const cx = 513;
    const topY = 104;
    const botY = 286;
    const rx = 90;
    const ry = (botY - topY) * 0.5;
    const cy = topY + ry;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    const grad = ctx.createRadialGradient(0, -6, rx * 0.62, 0, 0, rx * 1.12);
    grad.addColorStop(0, "rgba(218, 226, 230, 1)");
    grad.addColorStop(0.78, "rgba(218, 226, 230, 0.98)");
    grad.addColorStop(1, "rgba(218, 226, 230, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx * 1.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // =========================================================================
  // Studio Controller Class
  // =========================================================================

  class FashionTryOnStudio {
    constructor(options) {
      this.onChange = options.onChange || (() => {});
      this.baseGender = options.initialGender === "female" ? "female" : "male";
      this.characterMode = "studio";

      this.rawAssets = {
        character: null,
        face: null,
        top: null,
        pants: null,
        shoes: null
      };

      this.processed = {
        character: null,
        face: null,
        top: null,
        pants: null,
        shoes: null
      };

      this.transforms = cloneDefaults();
      this.applyFacePresetToTransform(false);

      this.baseImages = {
        male: null,
        female: null
      };
      this.ready = false;
      this.saveTimer = null;
    }

    applyFacePresetToTransform(resetStyle = false) {
      const style = resetStyle ? "mix" : this.transforms.face.faceStyle === "head" ? "head" : "mix";
      const preset = FACE_PRESETS[style][this.baseGender] || FACE_PRESETS.mix.female;
      this.transforms.face.faceStyle = style;
      this.transforms.face.x = preset.x;
      this.transforms.face.y = preset.y;
      this.transforms.face.scale = preset.scale;
      this.transforms.face.rotation = preset.rotation;
    }

    async init() {
      const [maleImg, femaleImg, saved] = await Promise.all([
        loadImage("assets/male-full.webp").catch(() => null),
        loadImage("assets/female-full.webp").catch(() => null),
        loadStudioState()
      ]);
      this.baseImages.male = maleImg;
      this.baseImages.female = femaleImg;

      if (saved && typeof saved === "object") {
        if (saved.characterMode === "face" || saved.characterMode === "full" || saved.characterMode === "studio") {
          this.characterMode = saved.characterMode;
        }
        if (saved.transforms && typeof saved.transforms === "object") {
          Object.keys(DEFAULT_TRANSFORMS).forEach((key) => {
            if (saved.transforms[key]) {
              this.transforms[key] = Object.assign({}, DEFAULT_TRANSFORMS[key], saved.transforms[key]);
            }
          });
          // Upgrade legacy saved face transform (pre-v4 Auto Mix) to clean auto-mix defaults
          if (!saved.transforms.face || !saved.transforms.face.faceStyle) {
            this.applyFacePresetToTransform(true);
            this.transforms.face.skinMatch = 80;
            this.transforms.face.feather = 42;
            this.transforms.face.cropZoom = 100;
            this.transforms.face.cropShiftY = 0;
          }
        }
        if (saved.rawAssets && typeof saved.rawAssets === "object") {
          for (const key of ["character", "face", "top", "pants", "shoes"]) {
            if (saved.rawAssets[key] && saved.rawAssets[key].dataUrl) {
              this.rawAssets[key] = saved.rawAssets[key];
              await this.rebuildProcessedAsset(key);
            }
          }
        }
      }

      this.ready = true;
      this.onChange("init");
    }

    setBaseGender(gender) {
      const next = gender === "female" ? "female" : "male";
      const changed = next !== this.baseGender;
      this.baseGender = next;
      if (changed && this.processed.face) {
        const style = this.transforms.face.faceStyle === "head" ? "head" : "mix";
        const prevPreset = FACE_PRESETS[style][next === "female" ? "male" : "female"];
        const nextPreset = FACE_PRESETS[style][next];
        this.transforms.face.y = Math.round((this.transforms.face.y + (nextPreset.y - prevPreset.y)) * 20) / 20;
        this.restampFaceSync();
      }
      this.onChange("gender");
    }

    setCharacterMode(mode) {
      if (mode !== "studio" && mode !== "face" && mode !== "full") return;
      this.characterMode = mode;
      this.scheduleSave();
      this.onChange("characterMode");
    }

    hasCustomOutfitLayers() {
      return Boolean(
        (this.characterMode === "full" && this.processed.character && this.transforms.character.visible) ||
        (this.processed.top && this.transforms.top.visible) ||
        (this.processed.pants && this.transforms.pants.visible) ||
        (this.processed.shoes && this.transforms.shoes.visible)
      );
    }

    hasCustomFace() {
      return Boolean(this.characterMode === "face" && this.processed.face && this.transforms.face.visible);
    }

    isReplaceHeadActive() {
      return this.hasCustomFace() && this.transforms.face.faceStyle === "head";
    }

    getActiveCustomLayerCount() {
      let n = 0;
      if (this.characterMode === "full" && this.processed.character && this.transforms.character.visible) n += 1;
      if (this.characterMode === "face" && this.processed.face && this.transforms.face.visible) n += 1;
      if (this.processed.top && this.transforms.top.visible) n += 1;
      if (this.processed.pants && this.transforms.pants.visible) n += 1;
      if (this.processed.shoes && this.transforms.shoes.visible) n += 1;
      return n;
    }

    async uploadAsset(slot, file) {
      const normalized = await fileToNormalizedDataUrl(file);
      this.rawAssets[slot] = {
        dataUrl: normalized.dataUrl,
        name: normalized.name
      };
      if (slot === "face") {
        this.characterMode = "face";
        this.transforms.face.cropZoom = 100;
        this.transforms.face.cropShiftY = 0;
        this.applyFacePresetToTransform(false);
      } else if (slot === "character") {
        this.characterMode = "full";
      }
      this.transforms[slot].visible = true;
      await this.rebuildProcessedAsset(slot);
      this.scheduleSave();
      this.onChange(`upload:${slot}`);
    }

    restampFaceSync() {
      if (!this.processed.face || !this.processed.face.img) return;
      const baseImg = this.baseImages[this.baseGender] || this.baseImages.female || this.baseImages.male;
      const { canvas, aspect } = buildProcessedFaceCanvas(
        this.processed.face.img,
        this.processed.face.faceBox,
        this.transforms.face,
        this.baseGender,
        baseImg
      );
      this.processed.face.stampedCanvas = canvas;
      this.processed.face.dataUrl = canvas.toDataURL("image/png");
      this.processed.face.aspect = aspect;
    }

    async rebuildProcessedAsset(slot) {
      const raw = this.rawAssets[slot];
      if (!raw || !raw.dataUrl) {
        this.processed[slot] = null;
        return;
      }

      if (slot === "character") {
        const img = await loadImage(raw.dataUrl);
        this.processed.character = { img, dataUrl: raw.dataUrl };
      } else if (slot === "face") {
        const img = await loadImage(raw.dataUrl);
        const faceBox = await detectFaceBox(img);
        const baseImg = this.baseImages[this.baseGender] || this.baseImages.female || this.baseImages.male;
        const { canvas, aspect } = buildProcessedFaceCanvas(img, faceBox, this.transforms.face, this.baseGender, baseImg);
        this.processed.face = {
          img,
          faceBox,
          stampedCanvas: canvas,
          dataUrl: canvas.toDataURL("image/png"),
          aspect
        };
      } else {
        const t = this.transforms[slot];
        const res = await processGarmentImage(raw.dataUrl, t.autoBg, t.bgTolerance);
        this.processed[slot] = res;
      }
    }

    async autoMixFace() {
      if (!this.processed.face) return;
      this.transforms.face.faceStyle = "mix";
      this.transforms.face.cropZoom = 100;
      this.transforms.face.cropShiftY = 0;
      this.transforms.face.feather = 42;
      this.transforms.face.skinMatch = 80;
      this.transforms.face.brightness = 100;
      this.transforms.face.opacity = 96;
      this.applyFacePresetToTransform(true);
      this.restampFaceSync();
      this.scheduleSave();
      this.onChange("autoMix:face");
    }

    async updateTransform(slot, patch, reprocess = false) {
      if (!this.transforms[slot]) return;
      const prevStyle = slot === "face" ? this.transforms.face.faceStyle : null;
      Object.assign(this.transforms[slot], patch);

      if (slot === "face" && "faceStyle" in patch && patch.faceStyle !== prevStyle) {
        this.applyFacePresetToTransform(false);
        this.transforms.face.cropZoom = 100;
        this.transforms.face.cropShiftY = 0;
      }

      if (reprocess && this.rawAssets[slot]) {
        await this.rebuildProcessedAsset(slot);
      } else if (
        slot === "face" &&
        this.processed.face &&
        ("faceStyle" in patch ||
          "cropZoom" in patch ||
          "cropShiftY" in patch ||
          "chinTrim" in patch ||
          "autoBg" in patch ||
          "bgTolerance" in patch ||
          "feather" in patch ||
          "skinMatch" in patch ||
          "brightness" in patch ||
          "x" in patch ||
          "y" in patch ||
          "scale" in patch)
      ) {
        this.restampFaceSync();
      }
      this.scheduleSave();
      this.onChange(`transform:${slot}`);
    }

    async resetLayerTransform(slot) {
      if (!DEFAULT_TRANSFORMS[slot]) return;
      if (slot === "face") {
        const style = this.transforms.face.faceStyle === "head" ? "head" : "mix";
        this.transforms.face = Object.assign({}, DEFAULT_TRANSFORMS.face, { faceStyle: style });
        this.applyFacePresetToTransform(false);
        if (this.processed.face) this.restampFaceSync();
      } else {
        const keepAutoBg = this.transforms[slot].autoBg;
        const keepTol = this.transforms[slot].bgTolerance;
        const keepPair = this.transforms[slot].pairMode;
        this.transforms[slot] = Object.assign({}, DEFAULT_TRANSFORMS[slot]);
        if (typeof keepAutoBg === "boolean") this.transforms[slot].autoBg = keepAutoBg;
        if (typeof keepTol === "number") this.transforms[slot].bgTolerance = keepTol;
        if (keepPair) this.transforms[slot].pairMode = keepPair;
      }
      this.scheduleSave();
      this.onChange(`reset:${slot}`);
    }

    removeAsset(slot) {
      this.rawAssets[slot] = null;
      this.processed[slot] = null;
      if (slot === "face" && this.characterMode === "face") {
        this.characterMode = this.rawAssets.character ? "full" : "studio";
      } else if (slot === "character" && this.characterMode === "full") {
        this.characterMode = this.rawAssets.face ? "face" : "studio";
      }
      this.scheduleSave();
      this.onChange(`remove:${slot}`);
    }

    async clearAll() {
      this.characterMode = "studio";
      this.transforms = cloneDefaults();
      this.applyFacePresetToTransform(true);
      ["character", "face", "top", "pants", "shoes"].forEach((k) => {
        this.rawAssets[k] = null;
        this.processed[k] = null;
      });
      await clearStudioStorage();
      this.onChange("clearAll");
    }

    scheduleSave() {
      if (this.saveTimer !== null) window.clearTimeout(this.saveTimer);
      this.saveTimer = window.setTimeout(() => {
        this.saveTimer = null;
        saveStudioState({
          characterMode: this.characterMode,
          transforms: this.transforms,
          rawAssets: this.rawAssets
        });
      }, 250);
    }

    getFaceLookbookRect() {
      if (!this.hasCustomFace() || !this.processed.face) return null;
      const tf = this.transforms.face;
      const aspect = this.processed.face.aspect || 1.25;
      return fullToLookbookRect(tf.x, tf.y, tf.scale, aspect);
    }

    getLayerRect(slot) {
      const t = this.transforms[slot];
      const proc = this.processed[slot];
      if (!t || !proc || !proc.img) return null;

      const cx = (t.x / 100) * CANVAS_W;
      const cy = (t.y / 100) * CANVAS_H;

      if (slot === "character") {
        const iw = proc.img.naturalWidth || proc.img.width;
        const ih = proc.img.naturalHeight || proc.img.height;
        const baseScale = Math.min((CANVAS_W * 0.92) / iw, (CANVAS_H * 0.94) / ih);
        const w = iw * baseScale * (t.scale / 100);
        const h = ih * baseScale * (t.scale / 100);
        return { cx, cy, w, h, rotation: t.rotation };
      }

      if (slot === "face") {
        const w = (t.scale / 100) * CANVAS_W;
        const h = w * (proc.aspect || 1.25);
        return { cx, cy, w, h, rotation: t.rotation };
      }

      const iw = proc.img.naturalWidth || proc.img.width;
      const ih = proc.img.naturalHeight || proc.img.height;
      const aspect = ih / Math.max(1, iw);

      if (slot === "shoes" && t.pairMode === "mirror") {
        const singleW = (t.scale / 100) * CANVAS_W * 0.48;
        const singleH = singleW * aspect;
        const spacingPx = (t.spacing / 100) * CANVAS_W;
        return {
          cx,
          cy,
          w: singleW * 2 + spacingPx,
          h: singleH,
          singleW,
          singleH,
          spacingPx,
          rotation: t.rotation,
          mirrored: true
        };
      }

      const w = (t.scale / 100) * CANVAS_W;
      const h = w * aspect;
      return { cx, cy, w, h, rotation: t.rotation };
    }

    drawSlotLayer(ctx, slot) {
      const t = this.transforms[slot];
      const proc = this.processed[slot];
      if (!t || !t.visible || !proc) return null;
      const rect = this.getLayerRect(slot);
      if (!rect) return null;

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, (t.opacity ?? 100) / 100));

      if (slot === "face" && proc.stampedCanvas) {
        ctx.translate(rect.cx, rect.cy);
        ctx.rotate((rect.rotation * Math.PI) / 180);
        ctx.drawImage(proc.stampedCanvas, -rect.w / 2, -rect.h / 2, rect.w, rect.h);
      } else if (slot === "shoes" && rect.mirrored) {
        ctx.save();
        ctx.globalAlpha *= 0.22;
        ctx.fillStyle = "#18222D";
        ctx.beginPath();
        ctx.ellipse(rect.cx - rect.spacingPx / 2, rect.cy + rect.singleH * 0.44, rect.singleW * 0.46, rect.singleH * 0.14, 0, 0, Math.PI * 2);
        ctx.ellipse(rect.cx + rect.spacingPx / 2, rect.cy + rect.singleH * 0.44, rect.singleW * 0.46, rect.singleH * 0.14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.translate(rect.cx - rect.spacingPx / 2, rect.cy);
        ctx.rotate((rect.rotation * Math.PI) / 180);
        ctx.drawImage(proc.img, -rect.singleW / 2, -rect.singleH / 2, rect.singleW, rect.singleH);
        ctx.restore();

        ctx.save();
        ctx.translate(rect.cx + rect.spacingPx / 2, rect.cy);
        ctx.rotate((-rect.rotation * Math.PI) / 180);
        ctx.scale(-1, 1);
        ctx.drawImage(proc.img, -rect.singleW / 2, -rect.singleH / 2, rect.singleW, rect.singleH);
        ctx.restore();
      } else {
        ctx.translate(rect.cx, rect.cy);
        ctx.rotate((rect.rotation * Math.PI) / 180);
        if (slot === "top" || slot === "pants" || slot === "shoes") {
          ctx.shadowColor = "rgba(24, 34, 45, 0.14)";
          ctx.shadowBlur = 14;
          ctx.shadowOffsetY = 6;
        }
        ctx.drawImage(proc.img, -rect.w / 2, -rect.h / 2, rect.w, rect.h);
      }

      ctx.restore();
      return rect;
    }

    renderSceneToContext(ctx, options = {}) {
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.fillStyle = "#DEE4E8";
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      let activeRect = null;
      if (this.characterMode === "full" && this.processed.character && this.transforms.character.visible) {
        const r = this.drawSlotLayer(ctx, "character");
        if (options.highlightSlot === "character") activeRect = r;
      } else {
        const baseImg = this.baseImages[this.baseGender] || this.baseImages.male;
        if (baseImg) {
          ctx.drawImage(baseImg, 0, 0, CANVAS_W, CANVAS_H);
        }
        if (this.characterMode === "face" && this.processed.face && this.transforms.face.visible) {
          if (this.transforms.face.faceStyle === "head") {
            drawFullBodyHeadEraser(ctx);
          }
          const r = this.drawSlotLayer(ctx, "face");
          if (options.highlightSlot === "face") activeRect = r;
        }
      }

      const shoesRect = this.drawSlotLayer(ctx, "shoes");
      const pantsRect = this.drawSlotLayer(ctx, "pants");
      const topRect = this.drawSlotLayer(ctx, "top");

      if (options.highlightSlot === "shoes") activeRect = shoesRect;
      if (options.highlightSlot === "pants") activeRect = pantsRect;
      if (options.highlightSlot === "top") activeRect = topRect;

      if (options.showGuide && activeRect) {
        ctx.save();
        ctx.translate(activeRect.cx, activeRect.cy);
        if (!activeRect.mirrored) ctx.rotate((activeRect.rotation * Math.PI) / 180);
        const lw = options.viewZoom === "head" ? 1.5 : 2.5;
        ctx.strokeStyle = "rgba(24, 34, 45, 0.42)";
        ctx.lineWidth = lw;
        ctx.setLineDash([8, 6]);
        ctx.strokeRect(-activeRect.w / 2, -activeRect.h / 2, activeRect.w, activeRect.h);
        ctx.setLineDash([]);
        ctx.restore();
      }
    }

    renderToCanvas(canvas, options = {}) {
      if (!canvas) return;
      if (canvas.width !== CANVAS_W || canvas.height !== CANVAS_H) {
        canvas.width = CANVAS_W;
        canvas.height = CANVAS_H;
      }
      const ctx = canvas.getContext("2d");

      if (options.viewZoom === "head") {
        if (!this._offscreen) {
          this._offscreen = document.createElement("canvas");
          this._offscreen.width = CANVAS_W;
          this._offscreen.height = CANVAS_H;
        }
        const octx = this._offscreen.getContext("2d");
        this.renderSceneToContext(octx, options);
        ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
        ctx.drawImage(
          this._offscreen,
          HEAD_ZOOM_VIEW.sx,
          HEAD_ZOOM_VIEW.sy,
          HEAD_ZOOM_VIEW.sw,
          HEAD_ZOOM_VIEW.sh,
          0,
          0,
          CANVAS_W,
          CANVAS_H
        );
      } else {
        this.renderSceneToContext(ctx, options);
      }
    }

    exportPng() {
      const exp = document.createElement("canvas");
      exp.width = CANVAS_W;
      exp.height = CANVAS_H;
      this.renderToCanvas(exp, { showGuide: false, viewZoom: "full" });
      const link = document.createElement("a");
      link.download = `fashion-live-mockup-${this.baseGender}.png`;
      link.href = exp.toDataURL("image/png");
      document.body.appendChild(link);
      link.click();
      link.remove();
    }
  }

  window.FashionTryOnStudio = FashionTryOnStudio;
  window.FASHION_STUDIO_CONSTANTS = {
    CANVAS_W,
    CANVAS_H,
    HEAD_ZOOM_VIEW,
    PLATE_AFFINE,
    DEFAULT_TRANSFORMS,
    fullToLookbookRect
  };
})();
