# ActiveMoMa project page

Static site: `index.html` with `static/` (CSS, JavaScript, images, videos, fonts). No build step and no dependencies.

Preview locally:

```sh
python3 -m http.server 8000    # then open http://localhost:8000
```

Publish with GitHub Pages: push this folder to a repository (for a page at `https://<org>.github.io/`, name the repository
`<org>.github.io`), then choose *Settings → Pages → Deploy from a branch*, branch `main`, folder `/ (root)`.
`.nojekyll` tells GitHub Pages to serve the files as they are.

Fonts: Inter and JetBrains Mono, subset to Latin, under the SIL Open Font License (`static/fonts/LICENSE-*.txt`).
Icons: Feather (MIT) and the GitHub mark.
