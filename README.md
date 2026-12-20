# Mohamed Aber Hassan · Portfolio

Personal portfolio of **Mohamed Aber Hassan**, QA Engineer working on test automation,
AI & LLM evaluation, and agentic AI testing workflows.

**Live site:** https://themohamedaber.github.io

**Visitor stats:** https://aber.goatcounter.com/

## What's on the site

- **About**: background and how I approach testing and development
- **Expertise**: QA Engineering and Full-Stack Development, switchable with tabs
- **Experience**: Procore Technologies, Valeo, Outlier (Scale AI), Resala Charity Organization
- **Projects**: Yaqazah, Tally, Aber Golds, Learning Management System and more
- **Skills**, **Education** and **Contact**
- A downloadable CV, light and dark themes, and a layout that works on phones, tablets and desktops

## Built with

Plain **HTML5, CSS3 and JavaScript**. No framework, no build step, no runtime dependencies.

- Semantic, accessible markup: skip link, keyboard-friendly menu and tabs, visible focus,
  reduced-motion support
- Modern CSS: custom properties, Grid, Flexbox and responsive media queries
- SEO: meta description, Open Graph tags, canonical URL and Person structured data
- Hosted on **GitHub Pages**; every push to `master` deploys the site

## Analytics

The site uses [GoatCounter](https://www.goatcounter.com), a lightweight, cookie-free
analytics service, so there's no cookie banner.

- **Visits** are counted on every page load.
- **CV downloads** are counted as a `cv-download` event whenever a Resume button is clicked.
- Stats: https://aber.goatcounter.com/

There's also a private dashboard with charts in [`_analytics/`](_analytics/README.md).
It runs locally only and isn't published with the site.

## Run it locally

The site is static, so any local web server works. From the repository folder:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

GoatCounter ignores visits from `localhost`, so testing locally doesn't affect the stats.

## Project structure

| Path | What it is |
|---|---|
| `index.html` | The whole site: one page with all sections |
| `styles.css` | Styles, theme colours and responsive layout |
| `script.js` | Theme toggle, typing effect, scroll reveal, mobile menu, expertise tabs |
| `assets/` | Profile photo (`profile-900.jpg` is the resized one the site uses) |
| `Mohamed_Aber_Hassan_Resume.pdf` | The CV the Resume buttons download |
| `favicon.svg` | Site icon |
| `_analytics/` | Local-only analytics dashboard ([README](_analytics/README.md)) |
| `server.js`, `package.json` | Optional Express server (`npm install && npm start`); not needed for GitHub Pages |

## Contact

- Portfolio: https://themohamedaber.github.io
- LinkedIn: https://www.linkedin.com/in/mohamedaber/
- GitHub: https://github.com/themohamedaber
- Codeforces: https://codeforces.com/profile/TheMohamedAber
