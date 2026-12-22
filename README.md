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
