# Living Village livestock — v0.98

Generated with the built-in `image_gen.imagegen` tool using the imagegen skill. Four transparent PNG sheets were selected, then encoded as WebP at quality 90 without resizing or changing the artwork. The runtime registers each cell by its opaque silhouette and foot baseline, caches scaled frames and shares them across campaign herds, arriving animals and the built ranch. Animal ownership, coat identifiers, headcounts and production remain in the existing livestock simulation.

## Saved runtime artwork

- `assets/song/livestock-v098/cow.webp`
- `assets/song/livestock-v098/sheep.webp`
- `assets/song/livestock-v098/horse.webp`
- `assets/song/livestock-v098/chicken.webp`

`livestock-art.js` consumes the nine-cell sheets. Columns are right/toward viewer/away; rows are standing/walk A/walk B. Left-facing animals mirror the right view. Patient and porter animations are separate.

## Exact final prompts

Each subject below was appended to this common prompt. The newly generated Song supply granary image was supplied only as a reference for material/rendering style.

> Create ONE production sprite sheet of ONE farm animal for a Song dynasty 1120 historical strategy game. Exactly 3 equal columns by 3 equal rows, 9 equally spaced cells, invisible grid, truly transparent background. Same animal identity and size in every cell, full body in each cell, no cropping, generous clear margin around each silhouette. Columns: left column facing screen RIGHT, middle column facing TOWARD viewer (south), right column facing AWAY from viewer (north). Rows: top row relaxed standing idle; middle row walking gait A; bottom row walking gait B with opposite legs forward. Draw the SAME view and body proportions within each column; only legs, head and tail naturally change for the gait. Register hooves/feet on the same baseline in each row's cell and keep exact consistent scale. Camera elevated orthographic 38 degrees, 2.5D miniature model. Match the reference's refined textured rendered game-art look, weathered natural colors, warm upper-left sunlight, delicate material detail, soft compact ground contact shadows only. Anatomically convincing, calm working farm animal, readable even when reduced to 30 pixels tall. Avoid cartoon, toy, low-poly geometry, exaggerated eyes or heads, photographic backgrounds, people, writing, labels, UI, panels, visible grid, grass, props, reins or saddles. Reference is style only, generate a new animal sheet.

Cattle:

> Subject: sturdy northern Chinese yellow-brown domestic cattle/ox, short naturally curved horns, cloven hooves, dark muzzle, believable shoulder and rib structure, slim tail ending in tuft. No black-and-white Holstein pattern, no giant hump.

Sheep:

> Subject: compact off-white cream domestic sheep, thick textured wool fleece, dark grey muzzle and hooves, small ears, anatomically slender legs visible beneath wool. Modest natural proportions; no exaggerated cotton-ball sphere.

Horse:

> Subject: handsome unmounted bay-brown Song-era farm horse, black mane and tail, dark lower legs, natural muscular equine anatomy, medium sturdy build. No tack, saddle, armour or rider.

Chicken:

> Subject: small rustic brown domestic hen, reddish brown feathers with subtle golden neck highlights, modest red comb, natural slender legs and three-toed feet, small beak, alert farm bird. No oversized round cartoon body.
