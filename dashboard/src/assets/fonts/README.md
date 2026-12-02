# Cairo font files

Put the supplied Cairo files in this folder. `src/index.css` registers them with `@font-face`.

Expected file (Google Fonts download, variable font, weights 200-1000):

- `Cairo-VariableFont_wght.ttf`

If you were given static files instead (`Cairo-Regular.ttf`, `Cairo-SemiBold.ttf`, `Cairo-Bold.ttf`, ...),
replace the single `@font-face` block in `src/index.css` with one block per file, each with its own
`font-weight` (Regular 400, Medium 500, SemiBold 600, Bold 700, ExtraBold 800, Black 900).
