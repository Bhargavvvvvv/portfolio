# Bhargav Joshi's portfolio

A static portfolio. Preview with `python3 -m http.server 8000 --directory docs` and visit http://localhost:8000.

## Routes

Each section has an `index.html` under `docs/`. GitHub Pages serves `/builds/`, `/writings/`, `/journey/`, and `/privacy/` directly. Individual publications live under `/writings/<slug>/`. Existing `.html` bookmarks redirect to the section routes. Navigation uses ordinary links. The address bar keeps the directory path even when a visitor opens an explicit `index.html`. The footer returns to the top without adding a history entry. Existing season and signature preview links apply once and drop their parameters. Project and Journey anchors remain shareable.

## Stockholm panorama

The sky switch saves the day or night theme on this device. The skyline’s opacity controls the light on the water, train and surrounding landscape. Switching again during twilight reverses the fade, keeping the train in place or in motion as before. The home page combines seven locally served WebP illustrations of Stockholm and the train with three canvas layers. `docs/waterfront.js` draws drifting clouds, gulls, boats and water. These layers move as soon as the scene is visible and have no input handlers. `docs/harbour.js` runs the animation loop and draws the train and meadow.

On the first visit the train is parked. A small hand taps the roof once. The browser stores `trainHintSeen` after the gesture or an earlier click. On later visits the train starts moving unless reduced motion is enabled. Within one tab the train’s relative position and explicit pause choice survive navigation via session storage. Hovering over the train or focusing it with the keyboard brightens the headlights. Click the carriages to accelerate or brake.

The season follows the Stockholm calendar. Append `?season=spring`, `?season=summer`, `?season=autumn` or `?season=winter` to preview a season for one page view. `docs/seasons.js` draws the seasonal plants, snowdrifts and particles. Winter uses a single roof mask aligned with both exposures.

Brush over the meadow for a breeze or tap it to scatter petals, leaves or snow. Both controls support Tab, Space and Enter. All animation stops when the scene leaves the screen. On narrow displays the enlarged view frames the engine and the India → Sweden route board. Swipe or use the arrow keys to explore. Press Escape to close it.

The portrait, signature and layered project icons are in `docs/assets/sprites.svg`. The header character blinks by switching between three pixel poses. Reduced motion keeps the eyes open. When the footer enters view, four SVG masks trace the signature over two seconds. It replays after leaving the viewport. Reduced motion and script-free visits show the finished mark. The optional `?signature=play` preview enables only this gesture on a page even with reduced motion. Hovering or focusing a project plays a brief gesture. Same-origin view transitions keep the header in place and slide the active underline between sections where supported. The icon gestures, seasonal particles and page transitions respect reduced motion. Typefaces and licenses are in `docs/assets/type/`. Geist Pixel Square sets the name and dates on the home page.

The seven layers were created with ImageGen. The train and meadow interactions take inspiration from [Palak Sharma’s portfolio](https://palakonweb.in/) and [Cosmos Express](https://backdrops.fun/cosmos-express). The theme control adapts the Day Night Sky Toggle and the active navigation uses the pixel motif from [Rewamp UI](https://rewampui.com/components).

The browser tab uses `docs/assets/golden-fan.svg` at rest, including a simpler drawing for small, single-density tabs. After the page loads, seven pixel frames in `docs/assets/fan/` fold the fan closed and open around its pin. The fan rests for 11 seconds between gestures. Hidden tabs and reduced motion use the open icon. If JavaScript is disabled or a frame fails to load, the original SVG stays in place.

## Builds previews

The home page puts Experience beside the bio on desktop and directly after it on mobile. Syncognito, Pre-AI and Dopamigo have large previews, followed by compact links for PaperPal and Support Pack. The Builds page follows the same order.

The examples run locally in the page with no uploads or API calls. Select the preview or press Enter or Space on its caption button to switch views. With reduced motion enabled the result appears immediately.

- Syncognito uses the peak shapes from the four demo tracks in its timing editor. The offsets are 0, 1375, 3000 and 4500 ms. No recordings are bundled.
- Pre-AI pairs a capture of the [museum entrance](https://humansdidthis.pages.dev/) with its first three Hall of Fame awards. The brain icon and pixel trophies come from [Pre-AI](https://github.com/Bhargavvvvvv/Pre-AI).
- The PaperPal images are captures of its chat UI at two widths. The sample chat uses a local Llama 3.2 3B answer to a one-page PDF excerpt of Syncognito’s benchmark notes. Its text is reproduced alongside the capture with the relevant passage highlighted.
- Dopamigo pairs its original mascot and sample literature review with a condensed reminder and task list over the Stockholm wallpaper.
- Support Pack shows the timeline and a ticket excerpt from running its CLI on the synthetic checkout example.

## Hosting

The shared icon sheet and the main and Builds stylesheets use content versions in their URLs. After editing any of these files, run `node scripts/asset-versions.mjs` to refresh the HTML references. The preview check flags old references. Public page URLs stay unchanged.

For GitHub Pages, select **Settings → Pages → Source → GitHub Actions**. For Vercel, import this repository as **Other** with no build step and `docs` as the output directory.

The Pages workflow refreshes the GitHub contribution calendar, merged pull requests and repository star counts daily at 00:17 Stockholm time and on pushes to main. Each refresh looks up each external repository once, even when several PRs belong to it. Run `python3 scripts/sync_activity.py` and `python3 scripts/sync_pulls.py` to refresh them locally. The list includes public PRs authored by Bhargavvvvvv in repositories owned by other accounts, sorted by merge time in UTC. The list works without client-side scripts. A failed refresh leaves the previous deployment online. Edit “What I’m working on” directly in `docs/index.html`.

## Release checks and availability

Run `npm ci --ignore-scripts` and `npm run check`. Set `CHROME_BIN` to a local Chromium-compatible browser if it is outside /usr/bin/google-chrome. The check serves the Pages source under /portfolio/, verifies the publishing inventory and links, and exercises the six routes at mobile and desktop widths. The CSP is delivered in each HTML document before any asset loads.

Pull requests to main must pass the **portfolio preview** check. The **Portfolio availability** workflow probes the public routes twice per hour from a GitHub-hosted runner and opens an issue assigned to the repository owner on failure. Close the alert after recovery. To test delivery, run the workflow manually with **drill** enabled. This adds a deliberately missing URL to the probe and opens a separately titled test issue.
