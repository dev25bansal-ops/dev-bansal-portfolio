# Dev Bansal · Portfolio v8

A full portfolio of AI systems and quantitative research. It includes nine case studies, a searchable Work archive, a separate Labs collection, Capabilities, About, Contact, an Avatar Studio, and a one-page recruiter brief in HTML and PDF.

The homepage has an interactive orbital stage with an original desk/wave illustration. Visitors can drag the orbit, rotate it using a button, or pause motion. The site respects reduced-motion settings. The site directory, swipeable project reel, quick previews, and visual notes on each case offer several ways into the same work. Case diagrams are original illustrations, not screenshots or measured outputs. The OmniDB exercise uses a fictional corpus, not the real implementation. Contact opens an email draft; the website does not send or store messages.

Version 8 adds an opening sequence on the homepage, inspired by the supplied screen recording: oversized type, a wave ribbon, and three scroll chapters that each lead to a real case study. The animation is optional and the chapter content also exists as a static article. `VIDEO-STUDY.md` describes how the video was translated into the original design.

## Preview

Unzip this folder, run `python source/serve.py 8080 .`, and open `http://127.0.0.1:8080/`. No build tool or external service is required to preview. The hosted Zo route requires sign-in; the HTML requests no indexing. The relative links expect the root assets and `work/` to stay together. Legacy `#case/<slug>` links redirect to the corresponding case page in JavaScript.

## Edit and rebuild

- `source/projects.json`: project facts and links.
- `source/generate.py`: pages, navigation, and long-form case content.
- `source/editorial.py` and `source/retrieval.py`: site components and the illustrative search exercise.
- `source/theme.css` and `source/portfolio-editorial.css`: layout, type, and visual system.
- `source/enhance.js` and `source/portfolio-editorial.js`: archive, navigation, contact, and interactive previews.
- `source/folio_film.py`, `source/portfolio-v8-film.css`, and `source/portfolio-v8-film.js`: the homepage’s scroll story and static alternatives.
- `source/scene-stage.html`, `source/portfolio-studio.css`, and `source/portfolio-studio.js`: the orbital scene.

Run `python source/generate.py build`, then copy the included `portfolio-brief.pdf` into `build/` (or regenerate it with `python source/make_pdf.py build` using Playwright and Chromium). Remove `build/_print.html`; it only exists to generate the PDF. Publish the root HTML, CSS, JavaScript, avatar WebP files, the PDF, and `work/`, not the generator files.

`licenses/` contains font notices. `REFERENCE-STUDY.md` documents the design study and how it was adapted to Dev’s work.
