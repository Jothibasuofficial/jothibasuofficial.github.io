# jothibasuofficial.github.io

## Where things are

The site is made of small files, each with one job and under 100 lines. A build joins them, so visitors still download a few files.

| To change | Edit |
|---|---|
| Home page | `src/home/html`, `src/home/css`, `src/home/js` (not `index.html`, it is generated) |
| Numbers under the hero | the sentence, years and companies in `src/home/html/numbers.html`; the build counts and lists products and labs from the catalogues below |
| Projects, playground catalogue | `assets/js/projects/`, `assets/js/playgrounds/` |
| Technology logos | `assets/images/brands/` (older ones stay in `2019/img/brands/`), named in `TECH_META` in `assets/js/projects/lookup.js` |
| Case study drawings and sections | `assets/js/story-art/`, `case-art/`, `eng-art.js`, `case-sections/`, `assets/css/case-study/` |
| Labs | `experiments/`, see its [README](experiments/README.md) |

`bundle.json` lists which parts make which file, in order. Generated pages are also squeezed: notes and extra spacing in the parts never reach visitors, so write them freely. The home page loads `assets/css/home-base.css` (fonts, icons, Tailwind), `assets/dist/home.css` and `assets/dist/home.js`. `2018/` and `2019/` are the earlier sites and stay as they are.

## Site build

The site is plain static files. The build joins the parts and makes the light versions that visitors download: Tailwind CSS, fonts, icons and WebP images. Originals in `assets/images/projects` and `2019/img` are never modified.

Set up once per computer. This also switches on the commit hook:

    cd tools
    npm install

From then on, just commit. When a commit touches the home page, its scripts, Labs or images, the hook (`.githooks/pre-commit`) runs the build and adds the refreshed files to that commit.

    npm run build    # build by hand, to see a change before committing
    npm run check    # tells you if something is out of date
    git commit --no-verify    # skip the hook

## Search, sharing and AI assistants

A page only needs its `<title>`, a description, and `<!-- gen:seo --><!-- /gen:seo -->` in its `<head>`. The build fills in the rest from data the site already has (`tools/lib/seo/`): canonical address, preview tags, structured data, the preview picture in `assets/images/og/`, and `robots.txt`, `sitemap.xml`, `llms.txt` and `llms-full.txt`. A new playground or project gets all of it by being in its catalogue. The person, career and articles are read from `experiments/os-portfolio/js/data/`.

## Visitor count

`assets/js/visitors.js` counts visits with [GoatCounter](https://www.goatcounter.com) (free, no cookies) and shows the number in the footer of the home page and Labs. The account code and the one setting it needs are at the top of that file. Local previews are not counted, and the number stays hidden until GoatCounter returns one.
