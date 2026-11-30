![The model wearing the navy Harbor Parka in the storefront, with the $284 price, jacket carousel and Add to cart button visible.](docs/images/harbor-parka-cover.png)

# Fashion Live Mockup

Pick a jacket and watch it glide from the product rail onto the model. Fashion Live Mockup is an interactive virtual try-on lookbook featuring both **Male** and **Female** studio models, an **EN / ID** bilingual interface (English & Bahasa Indonesia), and a client-side **Try-On Studio** for uploading your own character/face photo along with shirt, pants, and shoes samples.

**[Explore the live lookbook](https://arramuse-lab.github.io/FashionLiveMockup/)**

## Explore the collection

1. Switch between **Male** and **Female** studio models directly from the stage pill or Settings, and toggle the interface language between **EN** and **ID** from the top bar or **Settings**.
2. Open **Collections** to jump to the Alpine Puffer, Ridge Fleece, Drift Shell or Harbor Parka. You can also swipe the stage, use the arrow keys or select a jacket thumbnail to change looks. Use the pause button to hold a look on screen.
3. Open **Try-On Studio** (or select **Custom**) to upload a **character photo** or **character face**, plus **shirt / top**, **pants**, and **shoes** samples with automatic client-side background removal, drag-to-reposition controls, single-shoe pair mirroring, and PNG export.
4. Select **Shop Now** to read the garment details, choose a size from XS to XL and add it to the demo bag. The browser saves your bag, language preference, and studio uploads locally between visits.

## How the try-on works

Each jacket has a cutout product image and matching studio photographs for both the male and female models. When you switch looks, the Web Animations API moves the cutout onto the model while the studio photographs crossfade. In Try-On Studio, uploaded photos are processed 100% locally in the browser using HTML5 Canvas and IndexedDB—no images are sent to any server. With reduced motion enabled, the storefront switches directly to the selected look and pauses automatic rotation.

## Run locally

The storefront uses plain HTML, CSS and JavaScript. From the repository directory, run this command with Python 3 installed.

```sh
python3 -m http.server 8000
```

Open [localhost:8000](http://localhost:8000/). Translations live in [i18n.js](i18n.js), the virtual try-on compositing engine lives in [studio.js](studio.js), storefront logic lives in [app.js](app.js), and the studio images and fonts are in [assets](assets/).
