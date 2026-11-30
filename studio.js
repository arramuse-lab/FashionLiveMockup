(() => {
  "use strict";

  const DB_NAME = "fashion_live_mockup_studio_v1";
  const DB_STORE = "studio_state";
  const DB_KEY = "current";
  const MAX_UPLOAD_DIM = 1200;
  const CANVAS_W = 1024;
  const CANVAS_H = 1536;

  const DEFAULT_TRANSFORMS = {
    character: { x: 50, y: 50, scale: 100, rotation: 0, opacity: 100, visible: true },
    face: { x: 50, y: 14.7, scale: 13.8, rotation: 0, feather: 32, brightness: 100, opacity: 100, visible: true },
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
      pairMode: "pair", // "pair" | "mirror"
      spacing: 13.5,
      visible: true
    }
  };

  function cloneDefaults() {
    return JSON.parse(JSON.stringify(DEFAULT_TRANSFORMS));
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
      // Fallback: ignore persistence error in restricted private browsing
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
      // Ignore
    }
  }

  // =========================================================================
  // Image Loading, Resizing & Smart Automatic Background Removal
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
          // Preserve alpha transparency via PNG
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

  /**
   * Smart border flood-fill background remover with soft edge anti-aliasing and tight auto-crop.
   * If image already has transparent edges (PNG cutout), preserves existing alpha and only tight-crops.
   */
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

    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;

    // Detect if image already has transparent border (existing PNG cutout)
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

    const alreadyTransparent = transparentBorderCount / Math.max(1, totalBorderCount) > 0.25;

    if (!alreadyTransparent) {
      // Sample 4 corners to estimate background color(s)
      const corners = [
        [2, 2],
        [Math.max(0, w - 3), 2],
        [2, Math.max(0, h - 3)],
        [Math.max(0, w - 3), Math.max(0, h - 3)],
        [Math.floor(w / 2), 2],
        [2, Math.floor(h / 2)],
        [Math.max(0, w - 3), Math.floor(h / 2)]
      ];
      let sr = 0;
      let sg = 0;
      let sb = 0;
      corners.forEach(([cx, cy]) => {
        const idx = (cy * w + cx) * 4;
        sr += data[idx];
        sg += data[idx + 1];
        sb += data[idx + 2];
      });
      const bgR = sr / corners.length;
      const bgG = sg / corners.length;
      const bgB = sb / corners.length;

      const visited = new Uint8Array(w * h);
      const queue = new Int32Array(w * h);
      let head = 0;
      let tail = 0;

      const tolDist = tolerance * 2.2;
      const softDist = tolDist * 1.45;
      const nbTol = Math.max(22, tolerance * 1.3);

      const enqueueIfBg = (x, y) => {
        const p = y * w + x;
        if (visited[p]) return;
        const idx = p * 4;
        const d = Math.abs(data[idx] - bgR) + Math.abs(data[idx + 1] - bgG) + Math.abs(data[idx + 2] - bgB);
        if (d <= softDist) {
          visited[p] = 1;
          queue[tail++] = p;
        }
      };

      // Seed all 4 edges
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
        const r0 = data[idx];
        const g0 = data[idx + 1];
        const b0 = data[idx + 2];

        const neighbors = [];
        if (x > 0) neighbors.push(p - 1);
        if (x + 1 < w) neighbors.push(p + 1);
        if (y > 0) neighbors.push(p - w);
        if (y + 1 < h) neighbors.push(p + w);

        for (let i = 0; i < neighbors.length; i += 1) {
          const np = neighbors[i];
          if (visited[np]) continue;
          const nidx = np * 4;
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

      // Apply transparent matte + 1px soft boundary anti-aliasing
      for (let p = 0; p < w * h; p += 1) {
        if (visited[p]) {
          data[p * 4 + 3] = 0;
        }
      }

      // Soften 1px fringe adjacent to removed background
      for (let y = 1; y < h - 1; y += 1) {
        const row = y * w;
        for (let x = 1; x < w - 1; x += 1) {
          const p = row + x;
          if (visited[p]) continue;
          const bgNeighbors =
            visited[p - 1] + visited[p + 1] + visited[p - w] + visited[p + w];
          if (bgNeighbors > 0) {
            const idx = p * 4;
            const dBg = Math.abs(data[idx] - bgR) + Math.abs(data[idx + 1] - bgG) + Math.abs(data[idx + 2] - bgB);
            if (dBg < softDist * 1.4) {
              const factor = Math.max(0.15, Math.min(1, (dBg - tolDist * 0.65) / (softDist * 0.9)));
              data[idx + 3] = Math.round(data[idx + 3] * factor);
            } else if (bgNeighbors >= 3) {
              data[idx + 3] = Math.round(data[idx + 3] * 0.55);
            }
          }
        }
      }
      ctx.putImageData(imgData, 0, 0);
    }

    // Tight auto-crop around non-transparent bounding box so garment scaling is consistent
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
  // Feathered Oval Face Stamp Builder
  // =========================================================================

  function buildFeatheredFaceCanvas(img, featherPct = 32, brightnessPct = 100) {
    const size = 480;
    const off = document.createElement("canvas");
    off.width = size;
    off.height = Math.round(size * 1.22);
    const w = off.width;
    const h = off.height;
    const ctx = off.getContext("2d");

    // Draw center-cropped face image filling the oval frame
    const imgRatio = (img.naturalWidth || img.width) / Math.max(1, img.naturalHeight || img.height);
    const boxRatio = w / h;
    let sx = 0;
    let sy = 0;
    let sw = img.naturalWidth || img.width;
    let sh = img.naturalHeight || img.height;
    if (imgRatio > boxRatio) {
      sw = sh * boxRatio;
      sx = ((img.naturalWidth || img.width) - sw) / 2;
    } else {
      sh = sw / boxRatio;
      sy = ((img.naturalHeight || img.height) - sh) * 0.35; // slight bias upward for portraits
    }

    ctx.save();
    if (brightnessPct !== 100) {
      ctx.filter = `brightness(${brightnessPct}%)`;
    }
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
    ctx.restore();

    // Soft radial feathered oval alpha mask
    ctx.globalCompositeOperation = "destination-in";
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(1, h / w);
    const maxR = w * 0.48;
    const innerR = maxR * Math.max(0.25, 1 - (featherPct / 100) * 0.85);
    const grad = ctx.createRadialGradient(0, 0, innerR, 0, 0, maxR);
    grad.addColorStop(0, "rgba(0,0,0,1)");
    grad.addColorStop(0.65, "rgba(0,0,0,0.92)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, maxR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.globalCompositeOperation = "source-over";

    return off;
  }

  // =========================================================================
  // Studio Controller Class
  // =========================================================================

  class FashionTryOnStudio {
    constructor(options) {
      this.onChange = options.onChange || (() => {});
      this.baseGender = options.initialGender === "female" ? "female" : "male";
      this.characterMode = "studio"; // "studio" | "face" | "full"

      this.rawAssets = {
        character: null, // { dataUrl, name }
        face: null,
        top: null,
        pants: null,
        shoes: null
      };

      this.processed = {
        character: null, // { img, dataUrl }
        face: null, // { img, stampedCanvas }
        top: null, // { img, dataUrl }
        pants: null,
        shoes: null
      };

      this.transforms = cloneDefaults();
      this.baseImages = {
        male: null,
        female: null
      };
      this.ready = false;
      this.saveTimer = null;
    }

    async init() {
      // Preload full-body male & female studio plates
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
      this.baseGender = gender === "female" ? "female" : "male";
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
      } else if (slot === "character") {
        this.characterMode = "full";
      }
      this.transforms[slot].visible = true;
      await this.rebuildProcessedAsset(slot);
      this.scheduleSave();
      this.onChange(`upload:${slot}`);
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
        const t = this.transforms.face;
        const stampedCanvas = buildFeatheredFaceCanvas(img, t.feather, t.brightness);
        this.processed.face = {
          img,
          dataUrl: stampedCanvas.toDataURL("image/png"),
          stampedCanvas
        };
      } else {
        const t = this.transforms[slot];
        const res = await processGarmentImage(raw.dataUrl, t.autoBg, t.bgTolerance);
        this.processed[slot] = res;
      }
    }

    async updateTransform(slot, patch, reprocess = false) {
      if (!this.transforms[slot]) return;
      Object.assign(this.transforms[slot], patch);
      if (reprocess && this.rawAssets[slot]) {
        await this.rebuildProcessedAsset(slot);
      } else if (slot === "face" && this.processed.face && ("feather" in patch || "brightness" in patch)) {
        const t = this.transforms.face;
        const stampedCanvas = buildFeatheredFaceCanvas(this.processed.face.img, t.feather, t.brightness);
        this.processed.face.stampedCanvas = stampedCanvas;
        this.processed.face.dataUrl = stampedCanvas.toDataURL("image/png");
      }
      this.scheduleSave();
      this.onChange(`transform:${slot}`);
    }

    async resetLayerTransform(slot) {
      if (!DEFAULT_TRANSFORMS[slot]) return;
      const keepAutoBg = this.transforms[slot].autoBg;
      const keepTol = this.transforms[slot].bgTolerance;
      const keepPair = this.transforms[slot].pairMode;
      this.transforms[slot] = Object.assign({}, DEFAULT_TRANSFORMS[slot]);
      if (typeof keepAutoBg === "boolean") this.transforms[slot].autoBg = keepAutoBg;
      if (typeof keepTol === "number") this.transforms[slot].bgTolerance = keepTol;
      if (keepPair) this.transforms[slot].pairMode = keepPair;
      if (slot === "face" && this.processed.face) {
        await this.rebuildProcessedAsset("face");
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
      ["character", "face", "top", "pants", "shoes"].forEach((k) => {
        this.rawAssets[k] = null;
        this.processed[k] = null;
      });
      await clearStudioStorage();
      this.onChange("clearAll");
    }

    scheduleSave() {
      if (this.saveTimer !== null) {
        window.clearTimeout(this.saveTimer);
      }
      this.saveTimer = window.setTimeout(() => {
        this.saveTimer = null;
        saveStudioState({
          characterMode: this.characterMode,
          transforms: this.transforms,
          rawAssets: this.rawAssets
        });
      }, 250);
    }

    // Compute draw rect in canvas coordinates (1024 x 1536) for a given slot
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
        const h = w * 1.22;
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
        // Soft ground shadow beneath shoes
        ctx.save();
        ctx.globalAlpha *= 0.22;
        ctx.fillStyle = "#18222D";
        ctx.beginPath();
        ctx.ellipse(rect.cx - rect.spacingPx / 2, rect.cy + rect.singleH * 0.44, rect.singleW * 0.46, rect.singleH * 0.14, 0, 0, Math.PI * 2);
        ctx.ellipse(rect.cx + rect.spacingPx / 2, rect.cy + rect.singleH * 0.44, rect.singleW * 0.46, rect.singleH * 0.14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Left shoe
        ctx.save();
        ctx.translate(rect.cx - rect.spacingPx / 2, rect.cy);
        ctx.rotate((rect.rotation * Math.PI) / 180);
        ctx.drawImage(proc.img, -rect.singleW / 2, -rect.singleH / 2, rect.singleW, rect.singleH);
        ctx.restore();

        // Right shoe (horizontally mirrored)
        ctx.save();
        ctx.translate(rect.cx + rect.spacingPx / 2, rect.cy);
        ctx.rotate((-rect.rotation * Math.PI) / 180);
        ctx.scale(-1, 1);
        ctx.drawImage(proc.img, -rect.singleW / 2, -rect.singleH / 2, rect.singleW, rect.singleH);
        ctx.restore();
      } else {
        ctx.translate(rect.cx, rect.cy);
        ctx.rotate((rect.rotation * Math.PI) / 180);
        // Subtle garment drop shadow for dimensional studio depth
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

    renderToCanvas(canvas, options = {}) {
      if (!canvas) return;
      if (canvas.width !== CANVAS_W || canvas.height !== CANVAS_H) {
        canvas.width = CANVAS_W;
        canvas.height = CANVAS_H;
      }
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

      // Studio cyclorama background (#DEE4E8)
      ctx.fillStyle = "#DEE4E8";
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Base layer: Uploaded Full Character OR Male/Female Full-Body Studio Model
      let activeRect = null;
      if (this.characterMode === "full" && this.processed.character && this.transforms.character.visible) {
        const r = this.drawSlotLayer(ctx, "character");
        if (options.highlightSlot === "character") activeRect = r;
      } else {
        const baseImg = this.baseImages[this.baseGender] || this.baseImages.male;
        if (baseImg) {
          ctx.drawImage(baseImg, 0, 0, CANVAS_W, CANVAS_H);
        }
        // Face overlay onto studio model
        if (this.characterMode === "face") {
          const r = this.drawSlotLayer(ctx, "face");
          if (options.highlightSlot === "face") activeRect = r;
        }
      }

      // Garment layers: Shoes -> Pants (so trouser hem drapes naturally over shoes) -> Top/Shirt
      const shoesRect = this.drawSlotLayer(ctx, "shoes");
      const pantsRect = this.drawSlotLayer(ctx, "pants");
      const topRect = this.drawSlotLayer(ctx, "top");

      if (options.highlightSlot === "shoes") activeRect = shoesRect;
      if (options.highlightSlot === "pants") activeRect = pantsRect;
      if (options.highlightSlot === "top") activeRect = topRect;

      // Subtle dashed guide frame around currently selected editable layer (studio preview only)
      if (options.showGuide && activeRect) {
        ctx.save();
        ctx.translate(activeRect.cx, activeRect.cy);
        if (!activeRect.mirrored) {
          ctx.rotate((activeRect.rotation * Math.PI) / 180);
        }
        ctx.strokeStyle = "rgba(24, 34, 45, 0.55)";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([10, 8]);
        ctx.strokeRect(-activeRect.w / 2, -activeRect.h / 2, activeRect.w, activeRect.h);
        ctx.setLineDash([]);
        // Corner dots
        const corners = [
          [-activeRect.w / 2, -activeRect.h / 2],
          [activeRect.w / 2, -activeRect.h / 2],
          [activeRect.w / 2, activeRect.h / 2],
          [-activeRect.w / 2, activeRect.h / 2]
        ];
        ctx.fillStyle = "#FFFFFF";
        ctx.strokeStyle = "#18222D";
        ctx.lineWidth = 2.5;
        corners.forEach(([x, y]) => {
          ctx.beginPath();
          ctx.arc(x, y, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });
        ctx.restore();
      }
    }

    exportPng() {
      const exp = document.createElement("canvas");
      exp.width = CANVAS_W;
      exp.height = CANVAS_H;
      this.renderToCanvas(exp, { showGuide: false });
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
    DEFAULT_TRANSFORMS
  };
})();
