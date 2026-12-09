# Bhargav Joshi's portfolio

A static portfolio. Preview with `python3 -m http.server 8000 --directory docs` and visit http://localhost:8000.

## Change the portrait

Add your photograph to `docs/assets/`, then change the portrait image's `src` in `docs/index.html` to that file and set its `alt` to “Bhargav Joshi”. The frame crops the photo to a 5:2 ratio.

## Hosting

For GitHub Pages, select **Settings → Pages → Source → GitHub Actions**. For Vercel, import this repository as **Other** with no build step and `docs` as the output directory.

The Pages workflow refreshes the GitHub contribution calendar and three most recently pushed public repositories on pushes to main and hourly. To refresh the local preview, run `python3 scripts/sync_activity.py`. A failed refresh leaves the previous deployment online.

## Release checks and availability

Run `npm ci --ignore-scripts` and `npm run check`. Set `CHROME_BIN` to a local Chromium-compatible browser if it is outside /usr/bin/google-chrome. The check serves the Pages source under /portfolio/, verifies the publishing inventory and links, and exercises the five pages at mobile and desktop widths. The CSP is delivered in each HTML document before any asset loads.

Pull requests to main must pass the **portfolio preview** check. The **Portfolio availability** workflow probes the public routes twice per hour from a GitHub-hosted runner and opens an issue assigned to the repository owner on failure. Close the alert after recovery. To test delivery, run the workflow manually with **drill** enabled. This adds a deliberately missing URL to the probe and opens a separately titled test issue.
