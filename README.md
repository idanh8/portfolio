# Portfolio (prototype)

Personal portfolio for Idan Horowitz: five project pages, a home page with filterable project cards, light and dark themes, and an interactive forest plot built from the causality project's seeded rerun.

Static HTML, one stylesheet and two small scripts. No framework, no build step, and no external requests (no CDN, web fonts, analytics or trackers). Every page works with JavaScript turned off; the scripts only add interactivity.

## Structure

```
index.html                         Home: intro, filterable project cards, contact
projects/nescal-thesis.html        M.Sc. thesis research (NeSCal)
projects/football-causality.html   Manager-replacement causal study, with the interactive forest plot
projects/retail-sales-forecasting.html  Time-series course project: classical models vs Prophet and an LSTM
projects/clara.html                CLARA multi-agent loan risk assessment
projects/future-of-typing.html     The Future of Typing (concept keyboard for AR)
404.html                           Not-found page
cv.html                            CV page (experience, education, awards, volunteering), linked from every "CV" link
Idan_Horowitz_CV.pdf               CV, linked from the header and footer
assets/css/site.css                All styling, including light/dark tokens at the top
assets/js/site.js                  Theme toggle, project filters, contents highlighting, image lightbox, scroll reveal
assets/js/forest.js                Interactive forest plot (outcome and bootstrap toggles, tooltips, table view)
assets/img/                        Figures (assets/img/forecasting/ holds the retail forecasting plots)
tools/update_forest_data.py        Optional helper to refresh the plot data from a new results.csv
```

## Preview locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` directly from disk also works.

## Before launch

1. Placeholders render as yellow `[[...]]` boxes. There are none now; this must keep printing nothing:

   ```bash
   grep -rn '\[\[' --include='*.html' .
   ```

2. Every page has `<meta name="robots" content="noindex">`, so search engines will not list the site. Remove that line from each page if you want it to be found by search.

## Editing content

The HTML files are the content; edit the text inside the tags directly.

- Project card order is NeSCal, CLARA, football causality, retail forecasting, typing; the next-project links at the end of each project page follow the same order. Project card titles, summaries and tags: `index.html`, inside `<ul class="work-grid">`. A card's `data-tags` attribute (separated by `|`) controls which filter chips show it; the chips are in `<div class="filters">`.
- Project text: the matching file in `projects/`. Each `<section>` has an `<h2>` with an `id`; the "On this page" list at the bottom of the file links to those ids, so rename both together.
- Header and footer are repeated in every page. Change them in all eight files.
- Colours: the custom properties at the top of `assets/css/site.css` (light first, then the same names for dark).
- CV PDF: replace `Idan_Horowitz_CV.pdf` with a file of the same name.

HTML escaping: write `&amp;` for an ampersand and `&quot;` for a double quote inside attribute values.

## The interactive forest plot

The plot on the football page reads its data from the `<script type="application/json" id="forest-data">` block in `projects/football-causality.html`. That data is `rerun/results.csv` from
https://github.com/idanh8/manager_replacement_causality/tree/main/rerun (the 32 rows for league points and the composite score: eight estimators, two bootstrap schemes each).

If the rerun output ever changes:

```bash
python3 tools/update_forest_data.py path/to/results.csv
```

Without JavaScript the page shows the static figure `assets/img/forest-points.png` instead.

## Deploy to GitHub Pages

1. Create a public repository and push the contents of this folder to the root of `main`.
2. Settings > Pages > Build and deployment: Source "Deploy from a branch", branch `main`, folder `/ (root)`, Save.
3. The site appears at `https://<user>.github.io/<repo>/` (here `https://idanh8.github.io/portfolio/`) within a couple of minutes.

The `.nojekyll` file tells GitHub Pages to serve the files as they are.

## If links give "There isn't a GitHub Pages site here"

That page is GitHub's, not this site's, so the request never reached the site. Check, in order:

1. Settings > Pages shows "Your site is live at ...". Use exactly that address.
2. Settings > Pages > Custom domain. If a domain is filled in (for example `idanh.co`), GitHub redirects every page to it, and the site only works once that domain's DNS points to GitHub. Either clear the field and click Save, or finish the DNS setup (GitHub's guide: "Managing a custom domain for your GitHub Pages site").
3. After renaming the repository, the address changes to match the new name (`https://<user>.github.io/<new-name>/`). Old bookmarks and cached tabs point at the old address.

The pages also guard against the one case the site itself can cause: opening the home page at an address without a trailing slash, where relative links would otherwise resolve one folder too high. The 404 page sets its base address itself, so its styles and links work at any depth.

## Custom domain (idanhorowitz.me)

The domain is attached to the user site `idanh8/idanh8.github.io`, not to this repository. That makes every project site of `idanh8` appear under the domain, so this one is served at `https://idanhorowitz.me/portfolio/`, and the user site redirects `https://idanhorowitz.me/` there.

Do not set a custom domain in this repository's Settings > Pages; leave the field empty. The 404 page detects the `/portfolio/` prefix itself, so it works on the domain and on `idanh8.github.io`.
