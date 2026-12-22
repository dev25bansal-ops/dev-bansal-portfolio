# Dev Bansal · Portfolio v8

A full portfolio of AI systems and quantitative research. It includes nine case studies, a searchable Work archive, a separate Labs collection, Capabilities, About, Contact, an Avatar Studio, and a one-page recruiter brief in HTML and PDF.

The homepage has an interactive orbital stage with an original desk/wave illustration. Visitors can drag the orbit, rotate it using a button, or pause motion. The site respects reduced-motion settings. The site directory, swipeable project reel, quick previews, and visual notes on each case offer several ways into the same work. Case diagrams are original illustrations, not screenshots or measured outputs. The OmniDB exercise uses a fictional corpus, not the real implementation. Contact opens an email draft; the website does not send or store messages.

Version 8 adds an opening sequence on the homepage, inspired by the supplied screen recording: oversized type, a wave ribbon, and three scroll chapters that each lead to a real case study. The animation is optional and the chapter content also exists as a static article. `VIDEO-STUDY.md` describes how the video was translated into the original design.

## Preview

Unzip this folder, run `python source/serve.py 8080 .`, and open `http://127.0.0.1:8080/`. No build tool or external service is required to preview, and the site makes no third-party requests. The relative links expect the root assets and `work/` to stay together. Legacy `#case/<slug>` links redirect to the corresponding case page in JavaScript.

## Hosting

The site is published on GitHub Pages at `https://dev25bansal-ops.github.io/dev-bansal-portfolio/` from the `dev25bansal-ops/dev-bansal-portfolio` repository. It is indexable: every page except `404.html` has a canonical URL and no `noindex` meta, `robots.txt` allows crawling, and `sitemap.xml` lists all 17 pages. `404.html` is served for unknown paths and carries `noindex` and no canonical. Social previews use `og-card.png` (1200×630). Each page sends a Content-Security-Policy `<meta>` that allows only same-origin scripts, styles, images and fonts: there is no inline script, no inline style, and no `style="…"` attribute anywhere in the generated HTML.

## Edit and rebuild

- `source/projects.json`: project facts and links.
- `source/content.py`: shared copy — `BASE_URL`, contact details, socials, categories, and the page titles and descriptions in `META`.
- `source/generate.py`: page templates, navigation, and long-form case content.
- `source/editorial.py`, `source/folio_film.py`, `source/art.py`, `source/retrieval.py`: site components, homepage scroll story, case illustrations, and the illustrative search exercise.
- `source/sprite.py`: collects the SVG symbols each page uses into one sprite at the end of `<body>`; call sites use `<use href="#…">`.
- `source/theme.css` and `source/portfolio-editorial.css`: layout, type, and visual system. `portfolio-v5.css` is built from `source/fonts.css` + `source/theme.css`.
- `source/fonts.css` and `source/fonts/`: the two local WOFF2 files (Manrope variable, IBM Plex Mono 500); `licenses/` holds their OFL notices.
- `source/theme-boot.js`: the pre-paint theme/motion bootstrap (output as `theme-boot.js`).
- `source/enhance.js` and `source/portfolio-editorial.js`: archive, navigation, contact, and interactive previews (the former is output as `portfolio-v7-base.js`).
- `source/folio_film.py`, `source/portfolio-v8-film.css`, and `source/portfolio-v8-film.js`: the homepage’s scroll story and static alternatives.
- `source/scene-stage.html`, `source/portfolio-studio.css`, and `source/portfolio-studio.js`: the orbital scene.
- `source/print.css`: print layout for the PDF brief.

## Build, check, and deploy

`python source/generate.py build` writes the whole publishable site to `build/` (UTF-8, LF line endings, works on any locale): the 17 HTML pages plus `404.html`, `robots.txt`, `sitemap.xml`, the CSS/JS files, `fonts/`, `licenses/`, the avatar WebPs, `og-card.png`, and `_print.html` for the PDF step.

`python source/make_pdf.py build` renders `build/_print.html` to `build/portfolio-brief.pdf` with Playwright’s Chromium (set `CHROMIUM_EXECUTABLE` to use another Chromium binary) and removes `_print.html`. Always regenerate the PDF this way; never copy a PDF by hand.

`python source/check.py build` runs the static checks: no inline script/style/handlers, CSP present, no duplicate IDs or dangling ARIA references, heading order, every `<use>` matches a sprite symbol, canonical and indexability per page, `og:image`/`twitter:card`, internal links resolve, `robots.txt`/`sitemap.xml` contents, assets and font files exist, LF line endings, no stale `zo.site` host, CSS composition and `source/`↔output parity, and the PDF’s link annotations (all must point at the live site). Add `--deploy` to verify the deploy folder matches the build byte for byte, and `--root` to verify the project root preview copy matches too.

`python source/deploy.py` does the whole pipeline: generate → make_pdf → check → mirror `build/` into `D:\dev-bansal-portfolio-deploy` (copy changed files, delete stale ones, leave the docs and `licenses/` alone) and refresh the project root preview copy (copy changed files only, never delete project files) → `check.py build --deploy --root` → `git add`, commit, and push to GitHub Pages. Pass `--no-push` to commit without pushing.

The deploy folder holds only the publishable set — HTML, CSS, JS, WebP, PNG, `fonts/`, the PDF, `work/`, `licenses/`, `robots.txt`, `sitemap.xml`, and the three markdown docs. `source/`, `build/`, and `.claude/` are never published. `licenses/` contains the font notices; `REFERENCE-STUDY.md` documents the design study and how it was adapted to Dev’s work.
