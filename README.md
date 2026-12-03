# Bhargav Joshi's portfolio

A static portfolio. Preview with `python3 -m http.server 8000` and visit http://localhost:8000.

## Change the portrait

Add your photograph to `assets/`, then change the portrait image's `src` in `index.html` to that file and set its `alt` to “Bhargav Joshi”. The frame crops the photo to a 8:5 ratio.

## Hosting

For GitHub Pages, select **Settings → Pages → Deploy from a branch**, then **main** and **/ (root)**. For Vercel, import this repository as **Other** with no build step and the repository root as the output directory.
