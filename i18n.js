(() => {
  "use strict";

  const I18N = {
    en: {
      meta: {
        title: "Fashion Live Mockup",
        description:
          "Fashion Live Mockup — interactive virtual try-on lookbook with male & female models, custom character/face upload, and top, pants & shoes styling."
      },
      nav: {
        collections: "Collections",
        studio: "Try-On Studio",
        settings: "Settings",
        about: "About this demo",
        bagEmpty: "Shopping bag, 0 items",
        bagOne: "Shopping bag, 1 item",
        bagMany: "Shopping bag, {count} items",
        langToggleLabel: "Switch language between English and Indonesian"
      },
      character: {
        label: "Model character",
        male: "Male",
        female: "Female",
        custom: "Custom",
        stageOuterwear: "Lookbook",
        stageCustomOutfit: "My Outfit",
        editStudio: "Edit Outfit"
      },
      hero: {
        eyebrow: "NEW SEASON",
        eyebrowCustom: "CUSTOM LOOK",
        shopNow: "Shop Now",
        openStudio: "Open Try-On Studio",
        addToCart: "Add to cart",
        dragHint: "Drag to explore",
        prevJacket: "Previous jacket",
        nextJacket: "Next jacket",
        pauseAuto: "Pause automatic rotation",
        resumeAuto: "Resume automatic rotation",
        pauseReduced: "Automatic rotation disabled due to reduced motion",
        tryOnProduct: "Try on {title}, {price}",
        customTitle: "Custom Outfit",
        customSub: "Personal Try-On",
        customPieces: "{count} custom items",
        customReady: "Studio Ready",
        downloadMockup: "Download PNG"
      },
      products: [
        {
          title: "Alpine Puffer",
          pillName: "Alpine Puffer Jacket",
          sub: "Ice Grey",
          desc: "Glossy ice-grey ripstop down puffer engineered for crisp cold-weather insulation with a high stand collar and concealed zip pockets."
        },
        {
          title: "Ridge Fleece",
          pillName: "Ridge Fleece Jacket",
          sub: "Sage",
          desc: "Lofty sage-green thermal fleece zip jacket cut with raglan shoulders, a clean funnel neck, and soft elasticated cuffs for everyday layering."
        },
        {
          title: "Drift Shell",
          pillName: "Drift Shell Jacket",
          sub: "Light Grey",
          desc: "Lightweight technical hooded shell in matte light grey with sealed seams, vertical weather-resistant chest pockets, and storm-cinch cuffs."
        },
        {
          title: "Harbor Parka",
          pillName: "Harbor Parka",
          sub: "Navy",
          desc: "Longline deep-navy hooded parka built with a snap storm placket, insulated adjustable hood, and dual bellowed front pockets."
        }
      ],
      collections: {
        eyebrow: "NEW SEASON · OUTERWEAR",
        title: "Collections",
        close: "Close Collections dialog",
        wearingNow: "Wearing now"
      },
      details: {
        eyebrow: "PRODUCT DETAILS",
        close: "Close Product Details dialog",
        selectSize: "Select size",
        sizePrefix: "Size: {size}",
        addToCart: "Add to cart",
        notice:
          "Demonstration storefront — selections are saved in your browser bag only. No real payment or order is sent."
      },
      bag: {
        eyebrow: "LOCAL DEMO BAG",
        title: "Shopping Bag",
        close: "Close Shopping Bag dialog",
        bannerStrong: "Demonstration only:",
        bannerText:
          "Bag items stay in your browser's local storage. No real payment or order is sent.",
        emptyTitle: "Your demonstration bag is empty.",
        emptySub:
          "Select any jacket with Shop Now or Add to cart to choose a size and add it here.",
        each: "each",
        sizeMeta: "{color} · Size {size} · {price} each",
        remove: "Remove",
        subtotal: "Subtotal",
        continueBtn: "Continue exploring",
        clearBtn: "Clear bag",
        decQty: "Decrease quantity of {name} size {size}",
        incQty: "Increase quantity of {name} size {size}",
        removeItem: "Remove {name} size {size}"
      },
      settings: {
        eyebrow: "PREFERENCES",
        title: "Settings",
        close: "Close Settings dialog",
        languageLabel: "Language",
        languageDesc: "Switch interface language between English and Bahasa Indonesia.",
        langEn: "English",
        langId: "Bahasa Indonesia",
        modelLabel: "Model Character",
        modelDesc: "Choose the default studio lookbook model.",
        maleModel: "Male Model",
        femaleModel: "Female Model",
        motionLabel: "Automatic Rotation",
        motionDesc: "Cycle through outerwear silhouettes automatically on the hero stage.",
        motionOn: "On",
        motionOff: "Paused",
        motionReducedHint: "Disabled by system reduced-motion setting.",
        studioShortcutTitle: "Character & Outfit Upload Studio",
        studioShortcutDesc:
          "Upload a full character photo or face portrait, plus shirt, pants, and shoes samples.",
        studioShortcutBtn: "Open Try-On Studio",
        resetLabel: "Custom Try-On Data",
        resetDesc: "Remove all uploaded character, face, shirt, pants, and shoes images from this browser.",
        resetBtn: "Reset Custom Uploads",
        resetDone: "All custom uploads cleared.",
        aboutBtn: "About this demo"
      },
      studio: {
        eyebrow: "VIRTUAL TRY-ON STUDIO",
        title: "Character & Outfit Studio",
        close: "Close Try-On Studio dialog",
        previewHint: "Drag active layer on canvas to reposition",
        baseModelLabel: "Base Character",
        tabCharacter: "Character / Face",
        tabTop: "Shirt / Top",
        tabPants: "Pants",
        tabShoes: "Shoes",
        charModeLabel: "Character Upload Mode",
        modeStudioModel: "Studio Model",
        modeFaceOverlay: "Face Photo",
        modeFullCharacter: "Character Photo",
        uploadFaceTitle: "Upload Character Face",
        uploadFaceHint: "Front-facing portrait photo (JPG, PNG, WEBP). Softly blended onto the selected male or female model.",
        uploadCharTitle: "Upload Full Character Photo",
        uploadCharHint: "Full-body or portrait character photo (JPG, PNG, WEBP) used as the base canvas.",
        uploadTopTitle: "Upload Shirt / Top Sample",
        uploadTopHint: "Upload a shirt, t-shirt, blouse, or jacket image. White/solid backgrounds are removed automatically.",
        uploadPantsTitle: "Upload Pants / Bottoms Sample",
        uploadPantsHint: "Upload trousers, jeans, or skirt image. White/solid backgrounds are removed automatically.",
        uploadShoesTitle: "Upload Shoes Sample",
        uploadShoesHint: "Upload a pair of shoes or a single shoe photo. Enable auto-mirror for single-shoe shots.",
        dropOrBrowse: "Click to upload or drag & drop image",
        replaceImage: "Replace image",
        removeImage: "Remove",
        autoBgRemove: "Auto remove background",
        bgTolerance: "Background sensitivity",
        shoePairMode: "Shoes layout",
        shoePairFull: "Pair photo",
        shoePairMirror: "Mirror single shoe",
        shoeSpacing: "Foot spacing",
        adjustTitle: "Fine-tune placement",
        scale: "Scale",
        posX: "Horizontal (X)",
        posY: "Vertical (Y)",
        rotation: "Rotation",
        feather: "Edge blend",
        opacity: "Opacity",
        brightness: "Tone brightness",
        layerVisible: "Show layer",
        resetLayer: "Reset fit",
        applyStage: "Apply to Stage",
        downloadPng: "Download PNG",
        clearAll: "Clear All",
        stageApplied: "Custom look applied to the main stage.",
        savedLocally: "Saved locally in your browser. Photos never leave your device.",
        statusNoFile: "No file uploaded yet",
        statusLoaded: "Uploaded",
        invalidFile: "Please choose a valid image file (PNG, JPG, or WEBP).",
        presetNote: "Tip: Use clean front-facing garment photos on light or plain backgrounds for the cleanest automatic cutout."
      },
      about: {
        eyebrow: "DEMO INFORMATION",
        title: "About this demo",
        close: "Close About this demo dialog",
        p1: "<strong>Fashion Live Mockup</strong> is an interactive virtual try-on storefront showcase supporting both Male and Female studio lookbook models, bilingual EN/ID interface, and client-side custom character, face, shirt, pants, and shoes compositing.",
        h1: "Studio Lookbook & Custom Try-On",
        p2: "In Lookbook mode, each jacket animates from the product rail onto the Male or Female model with Web Animations API glide and crossfade. In Try-On Studio, you can upload your own character or face photo plus shirt, pants, and shoes samples — processed 100% locally in your browser with automatic background removal and PNG export.",
        h2: "Controls",
        li1: "<strong>Scroll wheel / Trackpad:</strong> Step forward (down) or backward (up) one jacket per gesture.",
        li2: "<strong>Drag or Swipe:</strong> Drag horizontally or swipe vertically on the studio stage.",
        li3: "<strong>Keyboard:</strong> Use Arrow keys or Page Up / Page Down to step jackets; Escape closes dialogs.",
        li4: "<strong>Models & Studio:</strong> Switch between Male, Female, and Custom Outfit directly on the stage, or open Try-On Studio to upload photos.",
        li5: "<strong>Settings & Bag:</strong> Toggle EN / ID language in the top bar or Settings, choose sizes XS–XL, and manage items in the browser-local demo bag.",
        notice:
          "This is a static client-side interface demonstration with no backend server or checkout processing. Uploaded photos stay strictly in your browser."
      },
      announce: {
        addedToBag: "Added {name}, size {size} to bag.",
        removedFromBag: "Removed {name}, size {size} from bag.",
        bagCleared: "Shopping bag cleared.",
        rotationPaused: "Automatic jacket rotation paused.",
        rotationResumed: "Automatic jacket rotation resumed.",
        rotationReduced: "Automatic rotation stays off while reduced motion is enabled.",
        langSwitched: "Language switched to English.",
        modelSwitched: "Switched to {model} model.",
        outfitModeSwitched: "Switched to custom outfit view.",
        lookbookModeSwitched: "Switched to outerwear lookbook view.",
        exportedPng: "Mockup image downloaded."
      }
    },

    id: {
      meta: {
        title: "Fashion Live Mockup",
        description:
          "Fashion Live Mockup — lookbook virtual try-on interaktif dengan model pria & wanita, upload foto karakter/wajah, serta contoh baju, celana, dan sepatu."
      },
      nav: {
        collections: "Koleksi",
        studio: "Studio Try-On",
        settings: "Pengaturan",
        about: "Tentang demo ini",
        bagEmpty: "Keranjang belanja, 0 item",
        bagOne: "Keranjang belanja, 1 item",
        bagMany: "Keranjang belanja, {count} item",
        langToggleLabel: "Ubah bahasa antara Inggris dan Indonesia"
      },
      character: {
        label: "Karakter model",
        male: "Pria",
        female: "Wanita",
        custom: "Kustom",
        stageOuterwear: "Lookbook",
        stageCustomOutfit: "Outfit Saya",
        editStudio: "Edit Outfit"
      },
      hero: {
        eyebrow: "MUSIM BARU",
        eyebrowCustom: "GAYA KUSTOM",
        shopNow: "Belanja Sekarang",
        openStudio: "Buka Studio Try-On",
        addToCart: "Tambah ke keranjang",
        dragHint: "Geser untuk jelajahi",
        prevJacket: "Jaket sebelumnya",
        nextJacket: "Jaket berikutnya",
        pauseAuto: "Jeda rotasi otomatis",
        resumeAuto: "Lanjutkan rotasi otomatis",
        pauseReduced: "Rotasi otomatis nonaktif karena mode kurangi gerakan",
        tryOnProduct: "Coba {title}, {price}",
        customTitle: "Outfit Kustom",
        customSub: "Try-On Pribadi",
        customPieces: "{count} item kustom",
        customReady: "Siap di Studio",
        downloadMockup: "Unduh PNG"
      },
      products: [
        {
          title: "Alpine Puffer",
          pillName: "Jaket Alpine Puffer",
          sub: "Abu Es",
          desc: "Jaket puffer down ripstop abu es mengilap yang dirancang untuk insulasi cuaca dingin dengan kerah tegak tinggi dan saku ritsleting tersembunyi."
        },
        {
          title: "Ridge Fleece",
          pillName: "Jaket Ridge Fleece",
          sub: "Hijau Sage",
          desc: "Jaket ritsleting fleece termal hijau sage yang lembut dengan potongan bahu raglan, kerah funnel rapi, dan manset elastis untuk gaya harian."
        },
        {
          title: "Drift Shell",
          pillName: "Jaket Drift Shell",
          sub: "Abu Muda",
          desc: "Jaket shell teknis bertudung ringan berwarna abu muda matte dengan jahitan tahan cuaca, saku dada vertikal, dan manset storm-cinch."
        },
        {
          title: "Harbor Parka",
          pillName: "Harbor Parka",
          sub: "Biru Dongker",
          desc: "Parka bertudung potongan panjang biru dongker dengan kancing storm placket, tudung berinsulasi yang dapat diatur, dan saku depan ganda."
        }
      ],
      collections: {
        eyebrow: "MUSIM BARU · OUTERWEAR",
        title: "Koleksi",
        close: "Tutup dialog Koleksi",
        wearingNow: "Sedang dipakai"
      },
      details: {
        eyebrow: "DETAIL PRODUK",
        close: "Tutup dialog Detail Produk",
        selectSize: "Pilih ukuran",
        sizePrefix: "Ukuran: {size}",
        addToCart: "Tambah ke keranjang",
        notice:
          "Etalase demonstrasi — pilihan hanya disimpan di keranjang browser Anda. Tidak ada pembayaran atau pesanan nyata yang dikirim."
      },
      bag: {
        eyebrow: "KERANJANG DEMO LOKAL",
        title: "Keranjang Belanja",
        close: "Tutup dialog Keranjang Belanja",
        bannerStrong: "Hanya demonstrasi:",
        bannerText:
          "Item keranjang tersimpan di penyimpanan lokal browser Anda. Tidak ada pembayaran atau pesanan nyata yang dikirim.",
        emptyTitle: "Keranjang demonstrasi Anda masih kosong.",
        emptySub:
          "Pilih jaket melalui Belanja Sekarang atau Tambah ke keranjang untuk memilih ukuran dan menambahkannya ke sini.",
        each: "per item",
        sizeMeta: "{color} · Ukuran {size} · {price} / item",
        remove: "Hapus",
        subtotal: "Subtotal",
        continueBtn: "Lanjut menjelajah",
        clearBtn: "Kosongkan",
        decQty: "Kurangi jumlah {name} ukuran {size}",
        incQty: "Tambah jumlah {name} ukuran {size}",
        removeItem: "Hapus {name} ukuran {size}"
      },
      settings: {
        eyebrow: "PREFERENSI",
        title: "Pengaturan",
        close: "Tutup dialog Pengaturan",
        languageLabel: "Bahasa / Language",
        languageDesc: "Ganti bahasa antarmuka antara Bahasa Inggris (EN) dan Bahasa Indonesia (ID).",
        langEn: "English",
        langId: "Bahasa Indonesia",
        modelLabel: "Karakter Model",
        modelDesc: "Pilih karakter model studio default untuk tampilan lookbook.",
        maleModel: "Model Pria",
        femaleModel: "Model Wanita",
        motionLabel: "Rotasi Otomatis",
        motionDesc: "Putar koleksi jaket secara otomatis di panggung utama.",
        motionOn: "Aktif",
        motionOff: "Dijeda",
        motionReducedHint: "Dinonaktifkan oleh pengaturan kurangi gerakan perangkat.",
        studioShortcutTitle: "Studio Upload Karakter & Outfit",
        studioShortcutDesc:
          "Unggah foto karakter atau foto wajah, serta contoh baju, celana, dan sepatu.",
        studioShortcutBtn: "Buka Studio Try-On",
        resetLabel: "Data Upload Kustom",
        resetDesc: "Hapus semua foto karakter, wajah, baju, celana, dan sepatu yang diunggah dari browser ini.",
        resetBtn: "Reset Semua Upload",
        resetDone: "Semua foto kustom telah dihapus.",
        aboutBtn: "Tentang demo ini"
      },
      studio: {
        eyebrow: "STUDIO TRY-ON VIRTUAL",
        title: "Studio Karakter & Outfit",
        close: "Tutup dialog Studio Try-On",
        previewHint: "Seret layer aktif di kanvas untuk menggeser posisi",
        baseModelLabel: "Karakter Dasar",
        tabCharacter: "Karakter / Wajah",
        tabTop: "Baju / Atasan",
        tabPants: "Celana",
        tabShoes: "Sepatu",
        charModeLabel: "Mode Upload Karakter",
        modeStudioModel: "Model Studio",
        modeFaceOverlay: "Foto Wajah",
        modeFullCharacter: "Foto Karakter",
        uploadFaceTitle: "Upload Foto Wajah Karakter",
        uploadFaceHint: "Foto wajah menghadap depan (JPG, PNG, WEBP). Dipadukan halus ke model pria atau wanita pilihan.",
        uploadCharTitle: "Upload Foto Karakter Penuh",
        uploadCharHint: "Foto karakter seluruh badan atau potret (JPG, PNG, WEBP) sebagai kanvas dasar.",
        uploadTopTitle: "Upload Contoh Baju / Atasan",
        uploadTopHint: "Unggah foto kemeja, kaos, blus, atau jaket. Latar putih/polos dihapus otomatis.",
        uploadPantsTitle: "Upload Contoh Celana / Bawahan",
        uploadPantsHint: "Unggah foto celana panjang, jeans, atau rok. Latar putih/polos dihapus otomatis.",
        uploadShoesTitle: "Upload Contoh Sepatu",
        uploadShoesHint: "Unggah foto sepasang sepatu atau satu sepatu. Aktifkan cermin otomatis untuk foto satu sepatu.",
        dropOrBrowse: "Klik untuk upload atau seret gambar ke sini",
        replaceImage: "Ganti foto",
        removeImage: "Hapus",
        autoBgRemove: "Hapus latar otomatis",
        bgTolerance: "Sensitivitas hapus latar",
        shoePairMode: "Tata letak sepatu",
        shoePairFull: "Foto sepasang",
        shoePairMirror: "Cerminkan 1 sepatu",
        shoeSpacing: "Jarak kaki",
        adjustTitle: "Sesuaikan posisi & ukuran",
        scale: "Ukuran",
        posX: "Horizontal (X)",
        posY: "Vertikal (Y)",
        rotation: "Rotasi",
        feather: "Kehalusan tepi",
        opacity: "Opasitas",
        brightness: "Kecerahan warna",
        layerVisible: "Tampilkan layer",
        resetLayer: "Reset posisi",
        applyStage: "Terapkan ke Panggung",
        downloadPng: "Unduh PNG",
        clearAll: "Hapus Semua",
        stageApplied: "Outfit kustom diterapkan ke panggung utama.",
        savedLocally: "Tersimpan lokal di browser Anda. Foto tidak dikirim ke server mana pun.",
        statusNoFile: "Belum ada foto",
        statusLoaded: "Terunggah",
        invalidFile: "Pilih file gambar yang valid (PNG, JPG, atau WEBP).",
        presetNote: "Tips: Gunakan foto baju, celana, atau sepatu menghadap depan dengan latar terang/polos agar potongan otomatis paling rapi."
      },
      about: {
        eyebrow: "INFORMASI DEMO",
        title: "Tentang demo ini",
        close: "Tutup dialog Tentang demo ini",
        p1: "<strong>Fashion Live Mockup</strong> adalah etalase virtual try-on interaktif yang mendukung model studio Pria dan Wanita, bahasa Inggris & Indonesia (EN/ID), serta studio kustom untuk upload foto karakter/wajah, contoh baju, celana, dan sepatu langsung di browser.",
        h1: "Lookbook Studio & Try-On Kustom",
        p2: "Pada mode Lookbook, setiap jaket meluncur dari rel produk ke model Pria atau Wanita dengan animasi Web Animations API dan crossfade. Pada Studio Try-On, Anda dapat mengunggah foto karakter atau wajah sendiri beserta contoh baju, celana, dan sepatu — diproses 100% lokal di browser dengan penghapus latar otomatis dan ekspor PNG.",
        h2: "Kontrol",
        li1: "<strong>Scroll / Trackpad:</strong> Pindah maju (bawah) atau mundur (atas) satu jaket per gestur.",
        li2: "<strong>Seret atau Usap:</strong> Seret horizontal atau usap vertikal di panggung studio.",
        li3: "<strong>Keyboard:</strong> Gunakan tombol Panah atau Page Up / Page Down untuk ganti jaket; Escape menutup dialog.",
        li4: "<strong>Model & Studio:</strong> Ganti antara Pria, Wanita, dan Outfit Kustom langsung di panggung, atau buka Studio Try-On untuk unggah foto.",
        li5: "<strong>Pengaturan & Keranjang:</strong> Ubah bahasa EN / ID di bilah atas atau Pengaturan, pilih ukuran XS–XL, dan kelola keranjang lokal browser.",
        notice:
          "Ini adalah demonstrasi antarmuka statis tanpa server backend atau pemrosesan pembayaran. Foto yang Anda unggah tetap tersimpan aman di browser Anda sendiri."
      },
      announce: {
        addedToBag: "{name}, ukuran {size} ditambahkan ke keranjang.",
        removedFromBag: "{name}, ukuran {size} dihapus dari keranjang.",
        bagCleared: "Keranjang belanja dikosongkan.",
        rotationPaused: "Rotasi jaket otomatis dijeda.",
        rotationResumed: "Rotasi jaket otomatis dilanjutkan.",
        rotationReduced: "Rotasi otomatis tetap mati saat mode kurangi gerakan aktif.",
        langSwitched: "Bahasa diubah ke Bahasa Indonesia.",
        modelSwitched: "Beralih ke model {model}.",
        outfitModeSwitched: "Beralih ke tampilan outfit kustom.",
        lookbookModeSwitched: "Beralih ke tampilan lookbook jaket.",
        exportedPng: "Gambar mockup berhasil diunduh."
      }
    }
  };

  window.FASHION_I18N = I18N;
})();
