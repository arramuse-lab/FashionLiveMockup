![The model wearing the navy Harbor Parka in the storefront, with the $284 price, jacket carousel and Add to cart button visible.](docs/images/harbor-parka-cover.png)

# Fashion Live Mockup

Pick a jacket and watch it glide from the product rail onto the model. Fashion Live Mockup is an interactive menswear lookbook that lets you compare four outerwear silhouettes on the same model, from the cropped Alpine Puffer to the longline Harbor Parka.

**[Explore the live lookbook](https://arramuse-lab.github.io/FashionLiveMockup/)**

## Explore the collection

1. Open **Collections** to jump to the Alpine Puffer, Ridge Fleece, Drift Shell or Harbor Parka. You can also swipe the stage, use the arrow keys or select a jacket thumbnail to change looks. Use the pause button to hold a look on screen.
2. Select **Shop Now** to read the garment details, choose a size from XS to XL and add it to the demo bag.
3. Open the bag to change quantities, remove a jacket or compare the subtotal. The browser saves your selections locally between visits.

## How the try-on works

Each jacket has a cutout product image and a matching studio photograph of the model wearing it. When you switch looks, the Web Animations API moves the cutout onto the model while the studio photographs crossfade. With reduced motion enabled, the storefront switches directly to the selected look and pauses automatic rotation.

## Run locally

The storefront uses plain HTML, CSS and JavaScript. From the repository directory, run this command with Python 3 installed.

```sh
python3 -m http.server 8000
```

Open [localhost:8000](http://localhost:8000/). Product names, prices and descriptions live in [app.js](app.js), and the studio images and fonts are in [assets](assets/).
