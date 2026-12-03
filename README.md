# Bhargav Joshi's portfolio

A static portfolio. Preview with `python3 -m http.server 8000 --directory docs` and visit http://localhost:8000.

## Change the portrait

Add your photograph to `docs/assets/`, then change the portrait image's `src` in `docs/index.html` to that file and set its `alt` to “Bhargav Joshi”. The frame crops the photo to a 5:2 ratio.

## Hosting

For GitHub Pages, select **Settings → Pages → Deploy from a branch**, then **main** and **/docs**. For Vercel, import this repository as **Other** with no build step and `docs` as the output directory.
