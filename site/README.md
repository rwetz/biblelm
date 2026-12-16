# BibleLM site

The landing page for BibleLM, at biblelm.ryanwetzstein.com. A
static Vite and React page built apart from the app (`vite.site.config.ts`)
that borrows the app's dither engine (`src/art/dither.ts`) and its faces.

```sh
pnpm site:dev       # http://localhost:1430
pnpm site:build     # static files in dist-site/
pnpm site:preview   # serve the build on :1432
```

## Hosting

GitHub Pages, deployed by `.github/workflows/site.yml` on a push to `main`
that touches the site (or by hand from the Actions tab). The domain is
`public/CNAME`. Once, outside the repo: a DNS CNAME record from `biblelm` to
`rwetz.github.io`, and in the repo's Settings, Pages, the source set to
GitHub Actions, then Enforce HTTPS when the certificate is ready.

## Design

- **Themes.** Nocturne (dark) by default, Vellum (light) from the sun and moon
  in the bar, remembered in `localStorage`. Tokens in `src/site.css`; one
  accent each, gilt and rubric red, used only for the oversized pilcrow, the
  rose and the primary action.
- **Faces.** UnifrakturMaguntia for the name and big titles, EB Garamond for
  the rest, small capitals (`.caps`) for labels. No sans.
- **Pictures.** Doré's plates and the nave are dithered live at their drawn
  size and resolve dot by dot the first time they scroll into view
  (`src/Dither.tsx`). The Art carousel's open slice shows its picture
  undithered: an engraving as the reader sets it, a painting in its own
  colours. Each picture is laid out at the open width and centred in its
  slice, so opening widens a window rather than rescaling it. The picture
  comes through its dots in Bayer order (CSS mask keyframes made in
  `Gallery.tsx`), the one it leaves goes back the same way, and the slices
  either side drift. Light dots on dark surfaces, ink dots on paper.
- **Mark.** The app icon (`assets/app-icon.png`, copied to `public/mark.png`
  and `public/favicon.png`): a woven seven-pointed star in dots, drawn as a
  mask in the accent (`StarMark` in `src/ui.tsx`). The heptagram in the
  footer is the author's own mark.
- **The woven star.** Finding's margin holds the same star in 3D
  (`src/WovenStar.tsx`): one ribbon drawn round the {7/2} star, over then
  under at each crossing, drawn small by three.js and printed through a
  Bayer screen in the accent, with solid edges and a dotted middle like the
  icon and a gap cut where one band passes over another. It turns with the scroll. three.js is its own chunk, loaded when
  the star comes near the view.
- **Colour dots.** Paintings in the Art carousel dither in their own colours
  (`colour` on `Dither`: each channel ordered-dithered to four levels);
  engravings stay in ink.
- **Scrollbar.** A dotted track and a dithered accent thumb (`site.css`).
- **Sections.** Hero, Finding (I: twelve plain-words questions typed in turn,
  each held about half a minute and answered with verses the app's own index
  returns for it), Reader (II),
  the figures band (the one surface in the other theme's colours), Art (III),
  the Nave (IV, always dark: a dark interior prints as a negative on paper;
  St. Vigilia is a fictional cathedral and the copy says so), the close and
  colophon. The band sits between two sections of the page's own colour, so
  no two dark surfaces meet in Vellum.
- **Motion.** Rises and reveals on custom easing (`ease-settle`), transform and
  opacity only; reduced motion shows everything still.

## The nave

`cathedral-of-st-vigilia` is not ready. `NAVE_LIVE` in `src/config.ts` is
false, so the section is a dithered still marked in progress and no part of
the engine loads. To open it, serve the walkthrough's build at `NAVE_URL` and
set `NAVE_LIVE` to true; the section then offers "Walk in".

## Assets

`public/art` holds `statue.jpg` (a carved Virgin and Child, an image supplied
by the author; `statue-paper.jpg` is the same cut out onto white for paper
surfaces), Doré Bible plates, two of his Paradise Lost plates and
three Caravaggios, copied and resized from the app's built art (public domain,
see `docs/art-credits.md` and `docs/painting-credits.md`), and `nave.jpg`, a
grayscale render of the cathedral. `public/shots` holds the reader and the
verse panel in Nocturne and Vellum, taken from the running app by
`node scripts/site-shots.mjs` (start `pnpm dev` first); the verse panel is a
crop of the second shot. Retake them when the reader changes.
