# My Office

An interactive 3D model of my home office in Laceby, built with Three.js and TypeScript. Explore the room, identify the objects, browse the main pieces of gear, or lay everything out in a knolling view.

The room was reconstructed from an iPhone room capture and refined against photographs and LiDAR measurements. The furniture, guitars, printer and small collectibles are editable geometry authored in `src/office/`, rather than a single flattened scan. Fine details and hidden surfaces are approximations.

The project is prepared for [office.trovster.com](https://office.trovster.com), served as a static site by GitHub Pages.

## Explore

- **Room:** orbit, pan and zoom around the office, with item labels and camera cutaways. Camera buttons offer Default, Top, North, East, South and West views; the named side is the wall you look towards. Top preserves your current focus, distance and heading, and camera buttons animate smoothly between views.
- **Look:** enter from the last camera control. Use WASD or the arrow keys to move, drag to look, C to toggle crouching (or hold Ctrl), and Space to jump. Walls, furniture, floor and ceiling stop movement, including while jumping. Crouching and standing animate smoothly; standing waits for headroom. Touch devices also have movement buttons. Escape or Exit Look restores the previous orbit view.
- **Layout:** a measured floor plan with room dimensions, approximate area in m² and sq ft, window and door positions, and a numbered furniture legend. Select a furniture name to inspect it in the room.
- **Wireframe:** inspect the geometry with the same camera buttons.
- **Knolling:** all items in one block by default. Switch to Grouped to arrange related items together, including books, posters and printer spools. All 19 books lie with their catalog cover artwork facing upward in both arrangements and the social preview. A loading screen appears while each arrangement is prepared and rendered. Select a labelled item to see it in the room. Labels work in both arrangements.
- **My Gear:** 18 main items in the room, based on [Things I Use](https://www.trovster.com/about/uses), with rotatable model previews and detail links. Drag a preview or use the arrow keys to rotate it; Home resets it. The AMS preview includes its four filament reels.

Room and Knolling share one WebGL renderer. Inactive room post-processing buffers are released while browsing Knolling or My Gear. On touch devices, Knolling caps its rendering pixel ratio at 1 and uses a smaller shadow map to reduce GPU memory use.

On first load, the untextured room box appears before any item modules or textures load. Cached low-poly versions of all 110 assemblies fill the room next, starting with the reading chair, office chair, desk and dresser. This preview uses about 59,000 triangles rather than the full scene's 1.8 million. Each preview stays visible until its detailed model is ready, then is replaced and its GPU buffers are released. The viewer paints between completed assemblies and allows orbiting while loading. A small progress indicator stays below the room; full lighting, reflections and rendering quality are applied at the end. Walking, labels and alternate views become available once the room is complete.

The detailed reading chair uses about 44,000 triangles, down from 778,000. Its upholstery grid concentrates vertices around the five back tufts; rounded edges, seams and feet use fewer segments. The preview generator allows 4,050 triangles per large assembly and 900 per smaller assembly.

Drag to orbit, right-drag to pan and scroll or pinch to zoom. Click or tap an object to inspect it; double-click in Room to zoom in. Hold Option/Alt while dragging for faster movement. Use the view buttons across the top. Smaller screens can zoom into individual items and use Fit all to return to the complete knolling arrangement.

The Nest Hub shows the browser's local time and updates each minute, including after returning to the tab.

Item details show the name and a relevant link. Select the Nanoleaf panels or lava lamp to switch their light on and off. Music artwork uses artist–album titles from [Defining Albums](https://www.trovster.com/music/lists/defining-albums); album, film, director, LEGO, guitar and printing links lead to the corresponding pages on my site.

Book labels include verified edition ISBNs, with links to their pages on my site. Book popups show locally stored covers between the title and detail link. The two independently published Chris Piascik drawing collections have no verified ISBN.

## Run locally

Requires Node.js 24 or newer.

With Flock, open <https://office.trovster.test/>. Flock starts and manages Vite automatically.

To run without Flock:

```sh
npm ci
npm run dev
```

Open <http://127.0.0.1:5188/>. There is no backend or account setup.

To review the exact static production build:

```sh
npm run build
npm run preview
```

Open <http://127.0.0.1:5189/>. The deployable site is in `dist/`.

Run `npm run test:knolling` to check renderer reuse, touch rendering limits, arrangement changes, cleanup and recovery after WebGL context loss. These tests use a simulated DOM and renderer; they do not replace testing Safari on a physical iOS device.

Run `npm run test:room` to check walking controls, collision against walls and objects, crouching clearance, jumping and landing, item selection after batching, and layout measurements. It also checks that the room box appears before assets load, furniture loads first, and the viewer can pause construction between assemblies. It walks 32 routes through the complete office geometry; texture loading and drawing are stubbed for this check.

After editing an item's geometry, run `npm run generate:previews` and commit the updated `src/office/preview-models.json`. The generator reduces the authored geometry to coarse coloured meshes; it uses no capture photographs or private source assets. Preview geometry loads in a separate chunk after the room box is visible and needs no textures. Tests check that every assembly has a preview, replacements never overlap, filters are respected and discarded preview resources are released.

## Project structure

| Path | Purpose |
| --- | --- |
| `src/main.ts` | Viewer, navigation and interactions |
| `src/walk.ts` | Walking controls, gravity and mesh-bound collision |
| `src/layout.ts` | Measured SVG floor plan and furniture legend |
| `src/office/` | This office’s measured shell and individual modeled objects |
| `src/runtime/` | Three.js geometry, lighting and rendering helpers |
| `src/knolling.ts` | All-items and grouped arrangements |
| `src/gear.ts` | Curated gear information |
| `src/gear-preview.ts` | Shared-renderer, rotatable product previews |
| `src/item-lights.ts` | Nanoleaf and lava lamp controls |
| `src/catalog.ts` | Shared display names, detail links, label visibility and collectible sets |
| `src/book-catalog.ts` | Book editions, verified ISBNs and detail links |
| `src/environment.ts` | Sun and window controls |
| `public/` | Selected runtime textures, scenery and site metadata |
| `tools/audit-public.mjs` | Checks the explicit public asset list and deployment output |
| `tools/render-og.ts` | Generates OG, Story and square social images from the actual knolling model |
| `.github/workflows/pages.yml` | Build and GitHub Pages deployment |

The model uses metres, +Y up and a floor at Y=0. The room identifier is `office`.

## Private source files

Original capture photographs and LiDAR are not required to build or view this project. They remain locally under the ignored `data/` directory. The earlier modeling application, comparison tools and reconstruction notes remain in ignored `local-source/`. Neither directory is copied into the production build or committed to this repository.

Only the prepared textures required by the modeled scene are included in `public/`. `tools/public-assets.json` lists every intentional public asset. `npm run build` audits that list; `npm run audit -- --dist` also checks the deployment output. Keep original photos, camera manifests, depth data, scan exports and personal reference files out of `public/`.

Runtime artwork and colour textures use WebP at their original dimensions, encoded with `cwebp` at quality 90 (85 where quality 90 exceeded the original file size). Transparent logos and guitar inlays use lossless WebP. The two normal maps remain JPEG because lossless WebP increased their size; the social preview remains PNG. Texture downloads total 3.52 MB, down from 5.35 MB.

Reality uses four prepared, perspective-corrected crops showing only the exterior through the glass. These small runtime textures are intentionally public; the original full room photographs stay private. The social preview is a render of the model, with no source photograph embedded.

The 110 physical assemblies appear as 104 logical items after combining the Ghostbusters figures and car, and the Luxo Jr. lamp and ball. Small fixtures and supports remain modeled but omit labels. Sunlight passes through the measured window opening; the architectural shadow shell remains active when camera cutaways hide walls.

Social images share the same branding and use the actual knolling model:

- `public/og-image.png`: 1200 × 630.
- `public/story-image.png`: 1080 × 1920, with the arrangement turned to fill the portrait panel.
- `public/square-image.png`: 1200 × 1200.

To regenerate an image, start the dev viewer, then run this in its browser console, setting `format` to `'og'`, `'story'` or `'square'`:

```js
const { renderSocialImage } = await import('/tools/render-og.ts');
const format = 'og';
const blob = await renderSocialImage(window.__office.room, format);
const link = document.createElement('a');
link.href = URL.createObjectURL(blob);
link.download = `${format}-image.png`;
link.click();
```

Save the downloaded image in `public/`.

## GitHub Pages

This is a fresh repository for [trovster/office](https://github.com/trovster/office), with no inherited Git history from the original project.

After reviewing the local demo:

1. Push `main` to `https://github.com/trovster/office.git`.
2. In the repository’s Settings → Pages, choose **GitHub Actions** as the publishing source.
3. Set the custom domain to **office.trovster.com** and enable HTTPS when the certificate is ready.
4. Point the DNS CNAME for `office` at **trovster.github.io**.
5. Once Pages is configured, run **Deploy My Office** from the Actions tab if the first push happened before setup was complete.

The workflow runs `npm ci`, the public-asset audit, TypeScript checking and the Vite build, then publishes only `dist/` using the `github-pages` environment. It runs on pushes to `main` and can also be started manually. Pull requests run the same build checks without deploying.

Both the repository’s `CNAME` and the file copied into `dist/` specify `office.trovster.com`. Vite uses `/` as its base for the custom domain. A CNAME file does not configure the repository’s Pages settings or DNS by itself.

## Credits

This project started from [Wes Bos’s 3D Model Anything](https://github.com/wesbos/3d-model-anything). His article, [I Turned My Office into an Interactive 3D Model with AI](https://wesbos.com/3d-model-anything), explains the capture and reconstruction approach. The original code’s MIT attribution is retained.

The interface takes design cues from my [Floorplan](https://floorplan.trovster.com) project and its ISO-GLOW-inspired dark panels and amber controls. Item labels and the gear view were also inspired by [Christoph Rumpel’s office](https://office.christoph-rumpel.com).

Rendering uses [Three.js](https://threejs.org). See [LICENSE](LICENSE) for the source license and [ASSETS-LICENSE.md](ASSETS-LICENSE.md) for the prepared asset notes.
