# jothibasuofficial.github.io

## Site build

The site is plain static files. A small script makes the light versions that visitors download: Tailwind CSS, fonts, icons and WebP images. Originals in `assets/images/projects` and `2019/img` are never modified.

Set up once per computer. This also switches on the commit hook:

    cd tools
    npm install

From then on, just commit. When a commit touches the home page, its scripts, Labs or images, the hook (`.githooks/pre-commit`) runs the build and adds the refreshed files to that commit.

    npm run build    # build by hand, for example to preview a new Tailwind class before committing
    npm run check    # tells you if something is out of date
    git commit --no-verify    # skip the hook

## Visitor count

`assets/js/visitors.js` counts visits with [GoatCounter](https://www.goatcounter.com) (free, no cookies) and shows the number in the footer of the home page and Labs. The account code and the one setting it needs are at the top of that file. Local previews are not counted, and the number stays hidden until GoatCounter returns one.
