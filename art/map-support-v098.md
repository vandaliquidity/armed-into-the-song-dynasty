# Song map support buildings — v0.98

Generated with the built-in `image_gen.imagegen` tool using the imagegen skill. Each selected image is encoded as transparent WebP for the game repository; this only changes its file encoding. The generated PNG originals remain in the Codex generation folder. Runtime sprite caching trims transparent margins and fits the drawing to the existing tile anchor; cut posts use a dimmed version with the existing damage mark.

## Saved assets

- `assets/song/map-post-v098.webp` — supply post / granary.
- `assets/song/map-camp-v098.webp` — fortified supply camp.
- `assets/song/map-way-v098.webp` — trade waystation.

The runtime owner is `supply-net.js` (`SN_ART`, `snArtLoad`, `snSprite`). No generated image is referenced from the private generation folder.

## Final prompts

Each subject below was appended to this exact common prompt. The reference image was a contact sheet of the existing `assets/hi/mapicons.webp` village icons, used for style rather than as an edit target.

> Create ONE transparent-background game building sprite. Song dynasty China 1120, historically grounded northern frontier architecture. Match the reference image's miniature 2.5D rendered architectural model style: warm weathered timber, off-white plaster, grey ceramic tile roofs, subtle ambient occlusion, orthographic elevated camera approximately 38 degrees, FRONT centered facing screen bottom, very slight right-side depth, warm light upper left, crisp readable small-scale silhouette. All parts of building in frame, isolated on true transparent background with only a soft short contact shadow. No landscape, grass, paddy fields, backdrop, text labels, captions, UI, people or modern objects. Not flat vector art, not cartoon clip art, not photoreal photograph. Ground footprint compact, asset occupies center 80% with empty transparent margin. This is new artwork; the reference is style only.

Post subject:

> Subject: small Song military supply depot, a raised plank granary with one blue-grey tiled roof, timber pillars, plaster walls, open loading doorway, neatly stacked grain sacks and log bundles at the front under the eaves, a short hitching rail, small muted red pennant on a pole.

Camp subject:

> Subject: fortified Song supply camp, compact timber palisade yard around two small grey-tiled granary halls, a modest square watch platform with tiled cap, clear open south entrance, sacks inside yard and restrained muted red army pennants. Not nomadic tents.

Waystation subject:

> Subject: Song trade waystation, a small timber roadside inn with grey tiled roof, open front tea veranda, ochre cloth shade awning on the side, parked wooden two-wheeled handcart and tied grain sacks or closed chests, hitching rail, one ochre pennant. No livestock or people.
