# Bhargav Joshi's portfolio

A static portfolio. Preview with `python3 -m http.server 8000 --directory docs` and visit http://localhost:8000.

## This is me compiling

The homepage in `docs/index.html` presents six chapters as a record collection. Pick a sleeve to send its record to the sun. When switching eras, both records move together while the landscape in `worlds.js` fades between scenes. Switch records with the arrow keys or return to the introduction with Escape. `page.js` controls the chapters and `record.js` coordinates the sleeve animation with the sky and water in `backdrop.js` and `shore.js`. On phones, tap the catalog heading for the full list of eras. The projects shortcut opens a five-track collection with previous and next controls. The homepage fonts and licenses are in `docs/lib/`.

`disc.js` draws a groove per merged pull request and runs the interactive project samples locally. The résumé, GitHub and email links sit over the water beside the catalog on desktop and above it on smaller screens. The lake control pauses the reflections, which also stay still when reduced motion is enabled.

The speaker starts muted. Enabling sound loads the local MP3s from `docs/sounds/` and starts the lake ambience. `sound.js` uses Web Audio to play short cues for the records, water and hidden interactions. Hiding the tab stops playback. Sound and lake motion have separate controls.

Replace both `docs/Bhargav-Joshi.pdf` and `docs/assets/Resume_Bhargav.pdf` when updating the résumé. The second path keeps previously shared links working.

## Loading the lake

The initial HTML shows a WebP capture of the first frame, even without JavaScript. The canvas fades in after drawing the full scene. The vinyl in the heading turns while the scene loads unless the visitor prefers reduced motion. If a layer or animation module fails twice after the initial attempt, the still and chapter text remain usable.

When the landscape changes, capture the lake canvas before any interaction at 390 CSS pixels wide (2×) and 1152 CSS pixels wide (1×). Save the frames as `lake-phone.webp` and `lake.webp` respectively. The smaller sheets for screens up to 760px wide use the same proportions and transparency as the originals. Keep `eras-preview.webp` small so the printed sleeves appear while the sharper sheet loads.

## Existing routes

The pages at `/builds/`, `/writings/`, `/journey/`, `/privacy/` and `/writings/cryptocurrency-price-analysis/` keep their original URLs and styling. Existing HTML bookmarks redirect to the section routes. Project and Journey anchors remain shareable.

## Builds previews

The examples run locally in the page with no uploads or API calls. Select the preview or press Enter or Space on its caption button to switch views. With reduced motion enabled the result appears immediately.

- Syncognito uses the peak shapes from the four demo tracks in its timing editor. The offsets are 0, 1375, 3000 and 4500 ms. No recordings are bundled.
- Pre-AI pairs a capture of the [museum entrance](https://humansdidthis.pages.dev/) with its first three Hall of Fame awards. The brain icon and pixel trophies come from [Pre-AI](https://github.com/Bhargavvvvvv/Pre-AI).
- The PaperPal images are captures of its chat UI at two widths. The sample chat uses a local Llama 3.2 3B answer to a one-page PDF excerpt of Syncognito’s benchmark notes. Its text is reproduced alongside the capture with the relevant passage highlighted.
- Dopamigo pairs its original mascot and sample literature review with a condensed reminder and task list over the Stockholm wallpaper.
- Support Pack shows the timeline and a ticket excerpt from running its CLI on the synthetic checkout example.

## Hosting

The shared icon sheet and the main and Builds stylesheets use content versions in their URLs. After editing any of these files, run `node scripts/asset-versions.mjs` to refresh the HTML references. The preview check flags old references. Public page URLs stay unchanged.

For GitHub Pages, select **Settings → Pages → Source → GitHub Actions**. For Vercel, import this repository as **Other** with no build step and `docs` as the output directory.

The Pages workflow refreshes the public activity SVG and `docs/pressing.json` daily at 00:17 Stockholm time and on pushes to main. Run `python3 scripts/sync_activity.py` and `python3 scripts/sync_pulls.py` to update them locally. Each row of the record contains a URL, title, UTC merge time and repository star count. The collaboration era starts with this snapshot, then checks GitHub for newer merges. Only contributions to repositories owned by other accounts appear.

## Release checks and availability

Run `npm ci --ignore-scripts` and `npm run check`. Set `CHROME_BIN` to a local Chromium-compatible browser if it is outside /usr/bin/google-chrome. The check serves the Pages source under /portfolio/, verifies the publishing inventory and links, and exercises the six routes at mobile and desktop widths. The CSP is delivered in each HTML document before any asset loads.

Pull requests to main must pass the **portfolio preview** check. The **Portfolio availability** workflow probes the public routes twice per hour from a GitHub-hosted runner and opens an issue assigned to the repository owner on failure. Close the alert after recovery. To test delivery, run the workflow manually with **drill** enabled. This adds a deliberately missing URL to the probe and opens a separately titled test issue.
