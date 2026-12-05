# Armed into the Song Dynasty (持械入宋)

A browser strategy game.

### v1.09 — The Iron Workshop

The modular smithy receives its first visual polish pass: textured timber and plaster, braced joinery, dressed foundation stones, worn paving and forge scale, red-brick furnace masonry with a soot-darkened mouth, polished anvil steel, hanging tongs and punches, pleated leather bellows and smiths wearing leather aprons. Worker frames now bake at the same resolution as the building components. All artwork is generated from the existing offline scene and packed into the same layered sprite atlas.

The floor plan, collision fixtures, work stations, hands, hammer contact, resident identities and real production remain unchanged. Furnace flames and current resource models continue to use the existing runtime renderer.

### v1.08 — At the Anvil

Shared raw-material drawing now uses the current warehouse models for workshop buffers, carried loads, harvests and construction materials, including coal and stone. Equipment racks retain their dedicated models. The smith's visible metal is centred under the hammer's exported strike point; tongs, hammer head and impact sparks draw with the smith so the worker cannot obscure the contact.

Checks: `smithy-fire-steel.cjs` additionally covers every supported shared raw material, hammer lift/contact and actual metal visibility in the assembled scene. Existing fire, production, recruitment and save checks remain in place.

### v1.07 — Fire & Steel

The working smithy now has visible animated furnace flames that stay lit while the smith moves between stations. Incoming materials use the current warehouse resource models and are lowered onto the intake pallet surface. Outgoing loads are picked up from the output bench.

The selected spear or sabre appears as its own heated workpiece, finished weapon and carried equipment. A batch retains its original weapon when orders change; the following batch adopts the new order. Campaign manufacture and soldier recruitment use the same equipment keys. Obsolete painted smithy layers are no longer requested. This remains the functional draft; further graphics polish is deferred.

Checks: `smithy-fire-steel.cjs` covers visible animated flames, pallet placement, current resource models, order changes, real equipment production and recruitment, save persistence and conserved campaign state. Nearby coverage: `smithy-workplace.cjs`, `town-economy.cjs` and `warehouse-pallet-delivery.cjs`.

### v1.06 — The Working Smithy (functional draft)

The smithy is the first modular workplace prototype. Its floor, timber frame, roof, foreground pillars, masonry furnace, anvil, bellows, tool rack, intake pallet, output bench and stool are separate baked components. The same offline scene exports their physical locations, furniture obstacles and animated smith poses. A named resident collects real recipe inputs, tends the furnace, pumps the moving bellows, heats the metal, walks to the anvil, forges, and places finished gear for collection. Heat and sparks follow valid work; missing inputs stop the sequence. Men, women and elderly residents retain corresponding work appearances. Existing campaign production, recipes, inventory, soldier counts and time are unchanged by rendering.

This is a functional 2.5D draft for testing equipment contact, routes, depth and economic interactions. Graphics polish follows in a separate pass. The original building footprint is retained; other village buildings keep their current artwork. Saves retain resident identities, tools and campaign progress; a saved smith visually embedded in the new furniture is placed at the entrance when the scene is constructed.

Rebuild with Blender in background using `art/smithy/build_smithy.py`, then `python art/smithy/pack_smithy.py`. Geometry reuses the existing civilian rig; no live 3D engine is added. Baked components and exported coordinates are in `assets/song/smithy/`.

Checks: `smithy-workplace.cjs` tests the assembled objects' actual visibility, exact routes around equipment, hammer/anvil contact, the complete work sequence, shortages, resident identity and conserved campaign state. Nearby checks cover town production, work actions, developed-town activity and warehouse pallet deliveries.

### v1.05 — To the Pallet

Village deliveries now target the actual resource pallet and stack slot, rather than the separate receiving prop at the warehouse front. The same resident walks through the front aisle, places the load at the pile and exits along the aisle. Upper-floor loads use the real stair path and draw on the correct floor. Cart unloading and captured-stock loading use these pallet targets too. Storage handoffs draw the same blocks as the pile; the extra front receiving pallet is removed. Initial approach paths also retain the resident's exact starting position, avoiding a snap onto the navigation grid.

When no pallet can represent a resource in an overfilled warehouse, its visual delivery waits for a slot instead of dumping on the ground. This does not alter campaign inventory or production. The fully supplied activity fixture now uses level-two warehouses to fit its 2,000 units of every resource.

Checks: `warehouse-pallet-delivery.cjs` covers ground-floor and upper-floor stack coordinates, physical placement and pickup, stairs, exit paths, full-pallet waiting and resource conservation. Nearby coverage: `storage-handoffs-stage.cjs`, `building-activity.cjs`, `town-economy.cjs`, `warehouse-visibility.cjs` and `spoils-scene.cjs` (desktop and phone).

### v1.04 — A Town of Your Own

Commerce → Businesses now offers voluntary local patronage: village feasts (real grain and wine, a square celebration, +4 prosperity and +10 stationary troop morale; six-month cooldown), funded garrison drills (+1 experience and +5 morale next month for participants still stationed locally, capped at Veteran; three-month cooldown), and two permanent streetscape commissions (stone paving, then lantern avenues, each completing next month with +3 prosperity). Silver costs scale with the local force for feasts and drills; local gold covers silver shortfalls through the existing exchange. No people, troops or equipment are created. Lost towns cancel unfinished commissions. Paid projects and cooldowns survive saves.

The frontier loading screen now uses a single language-specific loading phrase. Existing artwork readiness and Retry behavior remain intact.

Checks: `town-patronage.cjs` covers actual desktop/phone purchases, gold and local supply charges, cooldowns, monthly completion, departed units, veteran caps, permanent rendering and save compatibility. Nearby checks: `advisers.cjs`, `campaign-ready.cjs`.

### v1.03 — Working Village

Named artisans now fetch their own recipe inputs and carry completed goods as well as using dedicated porters. Busy porters can take another job from their delivery point; indoor warehouse exits remain physical. Supplied businesses no longer spend their early cycles waiting behind the entire village's porter queue. Work phases stay visible longer, while staff awaiting deliveries inspect tools and racks, walk around their facility or sit down. Campaign production, materials and turns remain authoritative.

The hall, barracks and watchtower gain resident duty routines. The lumber camp now selects its own registered model and stations instead of the saddlery. Active cutaway buildings expose their working residents even at the wider village scale. Carrier sprites retain the artisan's existing civilian appearance.

Checks: `building-activity.cjs` tests all supplied businesses and workshops in a developed town, moving civic staff, self-hauling, actual rendered worker visibility, idle routines and unchanged campaign resources. `town-economy.cjs`, `village-work-actions.cjs` and `storage-handoffs-stage.cjs` cover production dependencies, tool use, crop work and indoor loading.

Known check limitation: `cutaway-village.cjs` still expects 30 homes in the fully built five-warehouse layout; both the prior renderer and this release fit 28. The remaining cutaway, routing, save and phone assertions pass when that pre-existing capacity mismatch is isolated. The 30-home assertion remains unchanged.

### v1.02 — Advance & Reform

Qinghe crossbows now shoot at 300 tactical distance normally and 350 with formation enabled. Targeting, formation volley scheduling, the volley command and siege orders use the same range. Other ranged units retain their existing ranges.

Ordered melee companies now engage enemies along their march, spread around occupied contact positions and resume their march before reforming at their assigned destination. An attack order retains its rally position for regrouping. Formation movement no longer abandons a long march after an arbitrary timeout.

Campaign entry waits for current Song settlement and landscape artwork to load and decode. The old vector/icon substitution paths and obsolete old-art preference are removed. The map cache rebuilds before the loading cover fades. Failed core artwork stays covered with a Retry action.

Right-click an enemy to attack with all selected troops and officers. Left-click an enemy fires only the five selected core officers; ordinary selection and movement remain on their usual buttons. Help, tutorial and target hints reflect the controls.

Empty plains and steppe tiles expose Farms & pastures. A horse run costs 60 silver, 60 timber and five local horses; a sheepfold costs 50 silver, 45 timber and eight sheep from an owned flock near Qinghe or the site. Both require military presence and clear land. Grain cultivation retains its research requirement. Breeding stock is transferred once, output stays at the node for cart collection, and existing natural pastures still use Build work camp.

Checks: `controls-pastures.cjs` clicks desktop combat commands and desktop/phone pasture buttons, checks exact costs, finite breeding animals, duplicate prevention, output storage and saved stock. `xbow-combat.cjs` exercises exact firing boundaries, screened volleys, advancing fire and melee vulnerability. `formation-advance.cjs` covers marching, melee contact, surrounding, regrouping and continuous movement. `campaign-ready.cjs` covers slow and failed artwork, unchanged campaign state and phone retry. Nearby checks passed: `formations.cjs`, `siege-walls.cjs`, `tile-nodes.cjs`, `map-tiers.cjs` and `scene-veil.cjs`.

### v1.01 — Longcheng Victory

Winning a tactical campaign mission no longer depends on paying an administration fee to register the result. Previously, Longcheng could show Victory but leave its chapter active when fewer than 30 silver remained. Administrative chapter fees still apply. Continue an existing campaign or open Campaign orders to settle an already-recorded victory; the battle, casualties and captured equipment are not replayed.

Checks: `longcheng-return.cjs` verifies zero-silver completion with Lin fit or wounded, banner survival, saved-victory recovery and repeated-load protection. `story-battles.cjs` and `calendar-campaign.cjs` verify rescue objectives, permanent character outcomes, finite forces and scheduled orders.

### v1.00 — Village Storehouses

A dedicated wide, single-storey granary holds 8,000 grain at level 1, 12,000 at level 2 and 16,000 at level 3. Each settlement can build up to five separate warehouses through one compact Storehouses card. Construction uses local materials and the existing completion schedule. Storage models display their assigned local stock without duplicating inventory.

Porters walk through loading bays, lift goods from indoor pallets and place incoming loads onto receiving pallets. The lower Qinghe compound building list is merged into the main Production & buildings menu; paid legacy upgrades and their existing benefits are preserved. Its duplicate buildings use the matching existing models.

The village square sits farther south, clear of the road. A new rendered Song timber stage replaces the primitive stage. Edict envoys dismount, climb the steps and present the proclamation on its deck; text acknowledgement remains available on desktop and phone. The artwork and exact prompt are recorded in [stage artwork](art/stage-v100.md).

Checks: `storage-buildings.cjs` covers paid construction, capacity, five-warehouse limit, save/load and legacy migration; `storage-handoffs-stage.cjs` covers indoor placement, continuous worker movement, unchanged resource ledgers, road clearance, stage presentation and phone acknowledgement. Nearby regressions passed: `warehouse.cjs`, `warehouse-visibility.cjs`, `spoils-scene.cjs`, `food.cjs`, `village-work-actions.cjs`, `edict-text.cjs`, `compact-village.cjs`, `town-square.cjs` and `governor-proposals.cjs`.

### v0.99 — Open Warehouse

Warehouse deliveries, collection, tool use, work and resting now use the visible loading apron instead of old painted-building coordinates. Ordinary walkers route around the warehouse footprint. Open front bays retain structural posts and rails while exposing porters and goods on each floor; warehouse stock, loading and casualties remain unchanged.

Checks: `warehouse-visibility.cjs` verifies walkable exterior handoff points and actual rendered porter visibility on every floor of levels 1–3, with desktop/phone captures; `warehouse.cjs` and `village-work-actions.cjs` verify inventory and worker cycles.

### v0.98 — Living Village

The actual legacy paddy-field drawing pass has been removed from the campaign map; productive grain nodes remain. Supply posts, fortified supply camps and trade waystations use distinct rendered Song buildings. Warehouse porters bend and keep their hands on goods while lifting and placing them, with no airborne cargo arc. Other delivery porters use timed pickup and set-down phases. Wounded lie head-to-pillow along the hospital beds. Cattle, sheep, unmounted horses and chickens now share textured 2.5D artwork with standing and opposing walking poses, correctly grounded feet and species-appropriate scale. The same cattle/sheep art is used in campaign herds, town arrivals and the ranch.

A reserved square fronts the active warehouse, connected to the existing street. Deliveries stop there, the text-only edict procession assembles there and festivals use its timber stage. The square gains stone paving and a roofed stage as the town prospers. Its footprint stays clear of homes and workshops, and the stage participates in collision routing. The Stores camera includes both the warehouse and square.

Arriving livestock wait in the square while an actual village resident comes to collect them, then follow navigable paths to a built ranch. Without a ranch they remain in the holding area. Arrival completion waits for herding, counts goods and animals once, and releases the resident back to village life. Owned local cattle/sheep are also visible in the built ranch; arriving horses are withheld from the normal ranch display until handed over. The choreography changes no campaign stocks, casualties or turns.

Checks: `town-square.cjs`, `warehouse.cjs`, `compact-village.cjs`, `edict-text.cjs`, `spoils-scene.cjs`, `garrison-duty.cjs`, `village-work-actions.cjs`, `livestock-art.cjs`. Generated artwork and exact prompts are recorded in [map support artwork](art/map-support-v098.md) and [livestock artwork](art/livestock-v098.md).

### v0.97 — Bandit Pursuit

Roaming raiders remain selectable over resource nodes; stronghold hit areas cover their stockade and flag. Click a band and choose a banner to intercept, or select banners and right-click a band or camp. Camp cards also offer banner Attack orders. Orders use real tile paths and monthly movement, track visible moving targets, survive saves and can be cancelled or replaced. Targets lost to fog, defeated or returned home end pursuit. Camp assaults resolve only after physical arrival with a supplied attacking banner, using that banner's soldiers. Camps sharing hostile settlement tiles use nearby passable approaches rather than accidentally ordering a city assault. Existing interception, casualties and one-time loot resolution remain authoritative.

Checks: `bandit-orders.cjs`, `raid-tiles.cjs`, `realm-strategy.cjs` and `tile-nodes.cjs`; actual desktop selection/right-click/buttons, phone controls, save/load, monthly movement, cancellation, supply and duplicate-reward checks.

### v0.96 — Work Camps & Collection

Resource-node cards distinguish production, control and collection. Unworked nodes explicitly require a work camp; the preview reflects current forest availability and Ma's local bonus. Collection shows whether a connected supply route, better roads or a free carriage is missing, with a direct carriage-management control when needed. Gold nodes now check their displayed higher construction cost before allowing payment.

Checks: `tile-nodes.cjs`, plus desktop/phone work-camp and carriage-control clicks.

### v0.95 — Roadside Provisions

The Trade screen has Buy beside Sell. Basic provisions, including timber, can be ordered before a local market is built, even with zero local stock. Roadside imports cost 35% more than established-market imports. The quote includes delivery time; goods are withdrawn from a reachable friendly Song supplier and arrive through the existing cart system. Empty suppliers cannot create stock, and the chosen quantity survives refresh. Roadside selling retains its lower prices.

Checks: `roadside-buy.cjs`, `roadside-sales.cjs` and `advisers.cjs`, including actual purchase controls on desktop and phone, exact inventory/payment changes, travelling delivery and duplicate-arrival protection.

### v0.94 — Village Duties

Fit companions physically present in an owned settlement provide local benefits. Stationed Sister Su adds 15 percentage points to wounded recovery and 15% to local defensive strength and defending troop endurance. Big Ma adds 25% to staffed production, workshop capacity and nearby worked resource nodes; extra manufactured output still consumes its recipe inputs. The field medic continues to help her own banner rather than an absent town's hospital. Injured companions cannot provide village bonuses.

Garrisoned military opens compact officer rows with Station here / Rejoin banner actions. Posted officers stay when the army leaves; rejoining requires a banner physically at the village. In the village, companions use built facilities and collision-checked routes. Su is no longer an always-present hospital NPC. Actual garrison troops and banners at the town stand in ordered ranks on clear ground inside the walls; the roaming veteran figures join these formations instead.

Trade now offers roadside sales before a market is built, at 20% below the established market's spot price. Choose the resource and quantity; only that village's stock is debited. An established market immediately gives better quotes. The form is available in the current adviser-led Trade screen and manual markets.

Checks include `garrison-duty.cjs`, `roadside-sales.cjs`, `supply-companions.cjs`, `medical.cjs`, `production.cjs`, `village-war.cjs`, `dynasty.cjs` and `opening-woods.cjs`, with desktop/phone controls and village screenshots.

### v0.93 — Homeward March

Selecting a settlement opens a compact menu: Enter village, Production and Garrisoned military. Production uses the existing management screen for the selected owned settlement; other known settlements expose local stocks. Garrison details open on request and list local companies and banners physically at that town. The map selection no longer repeats store inventories, political panels, trade notes or management links. Resource nodes retain their own controls.

Friendly marches finish on the actual destination tile, including returns to Qinghe when the banner's nearest-town reference already says Qinghe. Older mismatched field flags are reconciled with the real tile. Orders keep their monthly movement budget and survive save/load; arrival preserves soldiers, wounded and banner identity. Checks include `return-march.cjs`, `map-tiles.cjs`, `frontier-fairness.cjs`, `banner-continuity.cjs`, `top-commands.cjs` and desktop/phone village-menu clicks.

### v0.92 — Woodland of Qinghe

Three woodland tracts sit within Qinghe's opening patrol area. The former fourteen-tile forest exclusion around Qinghe is reduced to its immediate precinct, and other settlements keep a smaller clearing, restoring continuous woodland belts. The existing starting timber camp now has trees to cut at its normal 20 timber per month, with more productive camps nearby for paid expansion and cart collection.

Trees retain finite stocks, depletion and regrowth. Existing roads, town centres, developed resource sites, camp ownership and stores are preserved. Loading an older campaign adds the new woodland without refilling exhausted or partly logged stands; restarting creates fresh woods. Checks: `opening-woods.cjs`, `forest.cjs`, `tile-nodes.cjs` and `roads.cjs`.

### v0.91 — Service at the Gate

The edict procession enters through the village's current south gate and receives the commission on its central street. Its camera fits the ceremony on desktop and phone, restores the previous view afterward, and waits for village artwork before advancing. The full proclamation remains readable in a scrollable text panel until acknowledgement; there is no automatic narration or read-aloud control.

Gate watch is earned by a surviving named participant in an actual battle. His company must be physically present; marching away removes that soldier from watch duty. Clicking him opens his own service record. Existing historical records are preserved without inventing participation for a permanent guard.

Hostile settlement tiles open an assault rather than a peaceful move, including banners stranded on them in an older save. Huangtu can be occupied after winning; a real connected supply approach is still required. The attack dialog makes that blocker visible. Nearby supplied field banners can also suppress bandit strongholds, using their actual troops.

Raids take only local inventory. Travelling loot remains with the raiders until delivered home or recovered once through interception. Empty posts and virtual trade markers cannot create money. Raider travel costs at most 12 movement points and six tiles per month; laden returns use eight points and four tiles. Checks include `frontier-fairness.cjs`, `raid-tiles.cjs`, `map-tiles.cjs`, `village-gate.cjs`, `realm-strategy.cjs` and the edict text/resource checks.

### v0.90 — Roads of the Frontier

Campaign roads use slimmer earth tracks and pale stone paving, with rounded corners and shared junction surfaces. Redundant diagonal drawing shortcuts no longer form triangles at bends. Approaches meet beneath settlement icons, and connected bridge decks follow their actual constructed tiles. Surveys show the same curved route, including upgrades snapping to the existing road, with small endpoint markers instead of a chain of large dots.

This changes presentation: the tile grid, construction payments, maintenance, road tiers, movement costs, damage and supply remain under their existing owners. Geometry is cached until roads change. Checks: `tests/roads.cjs` and `tests/road-art.cjs`.

### v0.70 — Song Market Streets

The village has a compact square enclosure, a south-facing gate centred in the entry view, paired market-street frontages and residential side lanes. Existing and future building plots share the same plan so new development preserves earned homes. Prosperous towns gain stone flag paving. Only developed frontage creates visible streets; future sites retain open ground.

Workers follow doorways and interior routes, borrow tools, fetch inputs, work at calibrated stations and leave finished goods for porters. Furniture blocks movement and covers people passing behind it. Idle staff use genuine seated poses rendered from the existing civilian Blender models; shortages stop the artisan's work and restocking lets the same named worker resume. Clerks walk between shelves, counters and resting places. Porter inputs and outputs share queue priority so busy commerce cannot endlessly postpone workshop inputs. Seasonal fields use corrected crop-only paintings.

The layout takes its street rhythm from Song-period shopfronts in the Palace Museum's Qingming scroll, adapted to readable game districts rather than a reconstruction of a particular town. Rebuild seated poses with `art/build_song_rest.py`; behavioural checks are in `tests/compact-village.cjs`.

### v0.69 — A Village to Call Home

Song villages use the building handover's 49 distinct 2.5D variants: cutaway workplaces, matching removable roofs, six home designs, separate stores and armouries, working interiors and four seasonal fields. Roofs appear at overview zoom and fade away as you move closer. The treasury's six trays show actual gold and silver; the squarish hospital uses its real eight beds and four additional care mats at level two. The campaign map and existing building thumbnails use the same painting set.

Click a villager to meet them, see their home and workplace, or follow them. Visible villagers have persistent names and portraits from the existing people artwork. Named porters take one delivery at a time, walk to collect it, carry it along the navigable streets and return empty. Their completed building deliveries are remembered. Workers borrow tools, move inputs to benches, place finished goods on racks and return their tools. Farmers plant and tend rows, cut autumn crops and leave bundles for porters; harvested rows remain cut after saving. New residents introduced by population growth enter at the gate; established workers begin on duty. Population, soldiers, money and manufactured goods remain owned by the existing campaign simulation.

Homes keep their plots as workshops are built. Earned homes and tile improvements remain after a population decline; unused homes become visibly vacant. Village chronicle collects actual population changes and completed developments. Qinghe's civic hall appears with its earned market-town development; its memorial records actual fallen officers and companies. The larger expansion ward supports developed settlements, and the management sidebar collapses on phones. Existing saves gain resident records as villages are visited. No WebGL renderer is used.

Implementation, artwork sources and the handover adaptations are documented in `art/CUTAWAY_BUILDINGS.md`. Checks: `tests/cutaway-village.cjs`, `tests/village-work-actions.cjs`, the existing town scene/economy/street checks and hospital/edict checks.

### v0.65.1 — Return to 2.5D

The village uses the established 2.5D artwork again. The experimental WebGL renderer and its controls are removed from the active game. Named gates, connected walls and roads, moving stable horses, resource carriers and construction activity remain as in v0.64. Existing campaign saves and settlement state are retained.

### v0.64 — Within the Town Walls

Shared avenues, connected junctions and short paved building approaches replace the separate roads that ran back to one strip. Porters prefer the streets while retaining their existing material and construction jobs. A continuous perimeter joins the named gate, encloses the occupied town and leaves an open expansion ward. Service entrances keep caravan routes usable. Basic enclosures and upgraded masonry follow the existing settlement and wall levels; this presentation change grants no additional combat statistics.

Stable horses now walk, turn and pause inside a fenced paddock, using their directional gait frames. The number of visible horses continues to follow actual local stock. The resource recipes, inventory payments and monthly settlement rules are retained.

The current enclosure, road and horse checks are in `tests/town-streets.cjs`; the construction and production checks remain in `tests/town-scene.cjs` and `tests/town-economy.cjs`.

### v0.63 — Villages With a Life

The village opens with its named gate in view on desktop and phone. A Gate focus control joins the existing district controls. Population creates inhabited housing clusters; settlements have different district arrangements, approaches, woodland and river frontage. The larger world remains pannable as development spreads.

The scene now reads actual development levels, commerce buildings and construction orders. Unbuilt facilities have no model, sign, workers or dark hospital placeholder. Stored resources remain visible as goods; warehouse shells appear only for built storage. New construction shows a scaffold, porters collecting its already-paid materials, deliveries and material piles at the site. Completed models appear when the normal monthly construction owner finishes the order. Animations never charge the cost again or delay campaign completion.

Workshop inputs reach the worker before its visible work phase; finished goods then travel to storage and carriers return empty. Raw extraction, harvest, commerce, tax, actual convoy loading and hospital transport use the scene's entrances and collision grid. Paused businesses, missing materials and unavailable wages stop new production jobs. Gold can still fund wages through the existing conversion rules.

Chickens, horses, mounted troops and ox carts now share an eight-direction Blender pipeline with the newer civilians. Cavalry scale is measured against the rider's body rather than the tip of a lance. Song, Xia and Jin retain separate mounted colour/kit variants. Existing armies, inventories, saves and battle rules are preserved.

Source and renderer notes: [art/village-scene.md](art/village-scene.md). The current geometry and production checks are `tests/town-scene.cjs` and `tests/town-economy.cjs`; they replace the older fixed-template layout checks in the default runner.

### v0.62 — A Living Frontier

Village civilians now use actual articulated Blender models rendered in eight directions, with six roles, walking frames and six work actions. Shaded figures, contact shadows, exposed workshop interiors and directional cargo occlusion preserve the established 2.5D view. Resource piles, weapon racks and tiered Song-inspired gatehouses share the architectural palette. The gate carries the settlement's actual Chinese name.

Villages open at a readable neighbourhood scale and can be panned and zoomed across a larger world. Population and prosperity unlock persistent outward expansion. Individual settlements have seeded gardens, residential layouts and regional ground treatments. Actual food, cloth, metal, merchant and powder stocks occupy additional storage bays. Production, commerce, harvest and treasury carriers follow walkable lanes and entrances; animations remain presentations of real output, without creating stock.

Tactical deployment and move orders use separated standing positions. Song settlements gain destructible walls and gates: attackers can breach the gate or take a longer flank through side entrances. Friendly soldiers and civilians can use their own gates; enemy forces cannot walk through them. Steppe encampments retain their separate appearance. Existing troop budgets, injuries and story objectives remain in force.

**Missions → Frontier opportunities** adds optional local stories: road patrols, grain relief, well repairs, resource surveys, existing stockade suppression, medical care and merchant commissions. These use actual troops, local materials, existing contracts and road-travelling carts. Accepted requests have no deadline; up to three can be active. Completion improves local influence and reputation. This complements the dated historical campaign.

Editable 3D source, regeneration instructions and generated-asset briefs are in [art/living-frontier.md](art/living-frontier.md). Older saves need no restart.

### v0.61 — A Song Landscape

The campaign map and village now share a Song-inspired architectural set: thatched cottages, timber courtyard homes, two-storey wine houses, granaries, military halls and a modest county yamen. Settlement icons use different compositions as villages grow into walled villages, towns and cities; ownership flags, labels, supply and influence overlays remain functional. Xia and Jin retain their separate art. Ink-painted rocky, loess and blue-green ranges replace the angular terrain, with feathered edges and softer pine clusters on warm silk.

Six workshop models distinguish bowyers, tanners, armourers, saddlers, powder workers and weavers; smithies have their own forge. Commerce and production cards use matching models. Village roads gain stone edging while keeping existing paths, yards, workers and cart animations. The official treasury has an exposed roof and empty trays in its base art; actual gold and silver are drawn dynamically, so an empty treasury contains no fictional bullion. Roofless resource stores remain visible. This is a visual adaptation, not a claim of exact architectural reconstruction.

Three generated atlases are stored locally, with independent cell/scale caches, deferred workshop loading and existing-renderer fallbacks. No save migration, balancing change or new menu is required. Art provenance, historical references and generation prompts are in [art/song-visuals.md](art/song-visuals.md).

### v0.60 — Call the Reserves

Each selected banner in Muster now has an exact soldier-count field and Assign nearest soldiers. One order gathers existing unassigned healthy troops from the nearest reachable owned towns, with a short source/count/travel preview. Whole companies keep their IDs; partial detachments retain their experience, armour, weapon quality and history. Wounded stay at their source. Civilians, other banners, convoy escorts, reserved recruits and units with medical transfers are not drawn into the order. No manpower, equipment or money is created or charged again.

Orders reserve real command slots and use the existing monthly road movement, rerouting to meet a moving banner or waiting when roads are cut. Local troops can join immediately; distant troops march on the map and survive save/load. Exact counts are validated before any split, including cases where small nearby companies would consume the capacity needed for the full request. The count clears after dispatch to prevent accidental repeat orders. Battle and recovery cleanup now retains living formations below ten soldiers and formations with patients still receiving care.

### v0.59 — A Realm With a Story

Ten dated chapters now include original council scenes and explicit policy decisions: the Longcheng quarter, veteran curriculum, capital concern, frontier reports, Deshun appointment, rearmament programme, mineral procurement, new commanders, northern preparations and the post-Jingkang legacy. Five additional interludes cover the royal rescue, casualties after victory, the court settlement, southern accounts and the capital hospital. Later scenes recall earlier settlement/training choices; the final scene reflects Kaifeng's actual outcome. Dialogue adapts the existing reading ledger through IV:165; it does not claim new source chapters or a canonical novel ending.

Choices affect real systems: a finite-market export charter or housing prosperity; recruit experience or company movement; export pricing or capital intelligence; convoy risk or frontier reports; command capacity or local welfare; refit costs or paid cannon trials; mineral purchase prices or convoy security; local garrison space or a trained cadre; actual war-stock targets or current morale; reconstruction or service honours. Decisions normally commit on chapter completion; the six-month rearmament priority takes effect when selected so it benefits the programme itself. Decisions persist in saves and cannot be changed for repeated rewards. Existing branch decisions are also recorded. Earlier completed chapters retain their results without retroactive awards. No manufacturing checklist is reintroduced.

The Longcheng stronghold now requires freeing its imprisoned chief and physically escorting him out after taking both wards. If he is killed, that death remains through retries; subsequent assaults secure remaining testimony instead. The frontier-reports chapter gains a courier-and-relay battle: actual troops leave an adjacent Xia garrison, the courier travels through captured posts, and the far post must remain secure for ten seconds. Surviving attackers return to the same finite source. Earlier conquests can avert this ambush. This brings continuing Chronicle tactical scenarios to nine, with the Longcheng encounter substantially reworked.

The current-order board presents short dialogue, two choices and concise consequences. People, decisions and battle outcomes stay in a collapsed chronicle. Local outcomes appear in town summaries and as a small commemorative tablet in the village; no buildings, cargo or soldiers are fabricated by those decorations. The five companions' recovery, demotions and banner identity remain intact.

### v0.58 — The Banner Endures

The main formation now keeps Lin Feng's banner identity when a wound replaces him with an acting commander. The same army ID, soldiers, location and custom livery remain; no casualties or medical penalties are undone. Existing renamed opening-banner saves are identified on load. A depleted main formation retains an empty headquarters rather than becoming impossible to rebuild. After genuine recovery, Lin rejoins his original banner when it is at Qinghe, even if another companion is commanding it.

Muster includes Locate banner and compact acting-command/recovery status. Opening expedition blockers show the actual medical condition instead of incorrectly saying no field army exists. This preserves the distinction between the formation and its currently available commander.

### v0.57 — The Edict Is Heard

The edict scroll's character counter and column coordinates had been swallowed by an inline comment. Opening the scroll then threw a reference error and stopped the game's animation loop. These declarations are restored, with a regression exercising the actual reading stage and checking that frames continue.

The envoy now reads the proclamation through browser speech synthesis at the reading stage, in the selected language (bilingual mode prefers an available Chinese voice, otherwise English). Short utterances cover the full text. Read aloud/Stop reading/Retry controls are independent of acknowledgement; unsupported or stalled speech never prevents Continue. Acknowledgement consumes only the presented record and never pays gifts twice. Leaving, loading or changing campaigns cancels narration and clears pending callbacks. Controls remain visible on phones above village navigation. Speech availability depends on the browser's voices; the ceremony remains usable without it.

### v0.56 — A Council That Governs

Commerce & Council now opens four compact adviser desks: economy, trade, politics and military. Long introductions and repeated accounting notes are removed from the main council, barracks, settlement resource panel and supply screen. Adviser reasoning, ranked alternatives and execution logs stay collapsed. Manual trade is available through an optional button; the default Trade screen covers the whole realm.

Governors rank at most three actual needs across the realm rather than proposing every missing business in every town. Food deficits, patients without beds, tax income, constrained recruitment and real production bottlenecks drive the ranking. Businesses need existing inputs and customers. Approve a six-month construction mandate focused on food, income or both, with a total silver cap of 150/300/600. Governors start at most one project per month using local materials and real construction slots, retain 150 treasury silver, respect local governance settings/manual locks, and wait when a higher-priority emergency cannot be funded. Pause stops future work without undoing construction. Legacy petitions are rescored; existing approved projects remain.

The trade adviser offers Sell surplus, Supply workshops & sell surplus, or Stockpile. Managed purchases first request internal carts, then buy actual connected Song-market stocks, at most two batches per month, within a realm-wide 40/80/160 silver cap and a 150-silver treasury floor. Existing and incoming cargo reduce demand. Profitable premium export contracts are selected across settlements, retaining food, industrial inputs and recruitment reserves. Exports still reserve finite customer budgets and pay on arrival; roads, losses and local export pauses remain meaningful. Supply policy requires an explicit policy decision; the default sells surplus without automatic external purchases.

Political advice selects a presently eligible commission and spends actual merit/resources only on approval. Military advice prioritises reachable wounded, then affordable veteran crossbow refits and exposed frontier recruitment; it uses the existing patient, rank-preserving equipment and monthly training systems. Defer suppresses the specific recommendation for six months. Policies, mandates, spent budgets and decisions survive save/load without triggering free work or repeated orders.

### v0.55 — Orders, Recruits and Counsel

Campaign orders now trigger by monthly turn, in source chapter order. Qinzhou is due on turn 2, Qinghe defence on turn 6, and the continuing chronicle begins on turn 8, with the historical crisis still scheduled independently. Delayed orders wait; neither time nor a menu opening can win a battle. A short current-order board replaces mandatory preparation lists. Former construction, manufacturing and stock targets are optional development goals; administrative chapters use a short elapsed period and at most 30 silver. Consequential branches still need an explicit choice, and the alternate medical rescue retains its real care requirements. Appointments conserve actual allied garrisons. Optional cargo, real construction and armament research continue to consume resources and travel normally.

The Qinzhou staff plan performs the existing expedition choices in one paid action (40 grain, 20 timber, 120 silver); manual choices remain available. Existing five tactical scenarios are joined by a supply-depot defence, signal-tower/citadel assault and timed Youzhou breakout. These additional opponents come from actual occupied garrisons; earlier conquests can avert them. Missions still require a real staged banner, and staging orders use the campaign roads.

Recruitment checks now use the same default armour, phase, supply reservations and destination rules as training. Approved remote-equipment orders can start during end-of-month processing, fixing the old phase lock. Training advances monthly, once per elapsed month, with no second seasonal graduation. Busy barracks accept a bounded waiting list; people, kit and silver are charged when training actually begins. Barracks show active lanes, waiting reasons and cancellation. Recruit-and-send uses the destination banner’s room instead of incorrectly blocking on the source garrison.

Governors and unappointed town stewards suggest two priorities with reasons and current budgets. Approve starts the real build; Reject costs nothing and suppresses that proposal for six months. Urgent medical needs can replace a lower-priority suggestion. Automatic governor construction, buying/selling and recruitment are suspended in favour of approval; existing worker allocation can remain enabled. The numbered badge beside Commerce & Council opens the proposals, also found under Court & government → Governors. Proposals and decisions persist in saves; they do not create resources or buildings.

### v0.54 — Room to Build

The standard 550-man opening now forecasts **+43 silver per season**, up from **−20**, through population taxes and local commerce. A level-one market adds roughly 38 net silver per season after its upkeep. These are recurring settlement yields, not a starting cash grant; conquest settlement penalties, supply, prosperity, governors and actual army costs still apply. Businesses retain their material and customer limits.

Political pressure is protected for the first 18 monthly turns and remains protected until Qinghe has at least three settlements, 1,200 soldiers or 300 silver in delivered exports. Factions share a three-month pressure cooldown; each bloc waits six months after a hostile act. Demands are capped at 10% of current silver and 8% of local grain, with absolute caps of 80 silver/120 grain, and are withheld when basic reserves are low. Expired demands no longer count as refusals. Accusations, gentry pressure and blockade duration are reduced. Invisible monthly treasury confiscation is removed.

Opening protection also covers Xia extortion, ignored petitions and annual tribute penalties. Voluntary fulfilled petitions and paid tribute still earn their rewards. Low court/gentry support recovers by up to 2/1 points each actual month toward 50 while protected and holding Qinghe; loading a save grants no money or instant recovery. Explicitly refused Xia extortion uses a real, adjacent, funded expedition, not an invented force. Ordinary raids and dated Jin campaigns continue.

Existing early saves clear pending extortion, direct anti-Qinghe blockades and retaliation. The council and faction panel explain the protection conditions and current ordinary balance. Later campaign politics remain active once the realm can support them.

### v0.53 — Roads and a Clear Horizon

All raids are restricted to one direct connection. Xia uses existing road neighbours; off-road Qiang and bandit camps have one explicit approach to their nearest settlement. Camp approaches are drawn on the map. The same connections determine raid targets, threat warnings and bandit interference with trade. Calling a distant raid directly cannot spend troops or damage a town. Old invalid ordinary Xia raids are cancelled on load and paid troops returned once. Travelling invasions still move along their actual roads.

Campaign navigation is consolidated into one top command bar: Missions, Towns, Armies, Commerce & Council, Logistics, Map and System. The old left menu and bottom layer/mobile bars are removed. Production remains in the shared council. Officers has promotion and recruitment tabs. Layers, factions, the overview and dispatches open from Map; settlement and army details appear only when selected. Menus support keyboard controls, Escape and outside-click dismissal; the top row scrolls on narrow screens. Existing saves retain their campaign progress.

### v0.52 — People, Power and Peril

Defeat now leaves a lasting absence. The five companions travel by stretcher to Qinghe and rest for ten monthly turns after arrival following a defeat, or five if still down at the end of a victory. Each loses one grade, with a floor at zero. Blocked roads and an occupied Qinghe delay care. Recruited officers die permanently when their battlefield figure is killed, or in a defeated formation losing at least 35% of its soldiers. Living recruited officers can command while companions recover. Named companies retain battle histories and absorbed lineages; fallen officers and destroyed companies have memorial records.

Two more authored Chronicle encounters bring the total to five: defend two grain depots while raising a relief beacon, and withdraw a vulnerable ox cart across a bridge. The latter reserves actual grain before battle and dispatches that same cargo onto the campaign road after extraction. These encounters use troops withdrawn from real hostile settlements; earlier conquests can avert the threat.

The expanded 128-settlement world includes six persistent Jin forward camps with finite garrisons, local production, paid recruitment, actual historical mobilisation, frontier clashes with Xia and treaty-based imports. These camps and border rivalries are schematic gameplay, not a reconstruction of 1120 borders. Jin soldiers, riders and camps use original Blender models, distinct from Xia: [source](assets/jin/jin-source.blend), [rebuild script](art/build_jin.py). Run Blender in background mode with `--python art/build_jin.py` to rebuild the sprite atlas.

Restaurants now depend on finite local spending; regional merchant contracts reserve buyer funds and pay on delivery. Song arsenals require material inputs rather than receiving free monthly equipment. Xia raids and frontier columns withdraw real garrison troops; surviving expedition troops return along roads. Prosperity thresholds at 45, 65 and 80, supplied enterprises and grain reserves bring richer stalls, an academy, lanterns and market crowds; shortages reverse the display.

Existing campaigns migrate on load. Opening crossbow support and the paid 200-militia conquest grant remain. Prospecting, salvage workshops, merchant loans and refugee recruitment are future economy suggestions, not implemented features of this release.

### v0.51 — Orders and Consequences

The 27 continuing Chronicle chapters now have detailed execution orders, named stages, contextual action shortcuts and one optional feat each. Missions preview the next two chapters’ actual requirements and cargo routes so ordinary transfers, construction and manufacturing can be prepared early. A live historical countdown keeps Jingkang visible. Chapter choices present their consequences before the next-chapter shortcut can lock a branch.

Newly completed chapters earn five base court merit; an optional feat adds eight base merit and two Qinghe prosperity. Feats measure actual new training/manufacture, delivered sales, battlefield preservation, full rescue extraction or the stated reserves after fees. Rewards and baselines survive saves and cannot pay twice. The capital concern now grants six months of export privileges; the stronghold, royal rescue and signal station have real support/readiness effects. Later audit, occupation, compensation and medical choices produce explicit outcomes. Existing progress and opening support remain intact; old completions are not retroactively paid.

See [campaign implementation](CAMPAIGN_DESIGN.md) and [development/balance audit and priorities](CAMPAIGN_REVIEW.md). There are now five specifically authored continuing Chronicle battle scenarios; other conquest chapters use the regular campaign battle system.

### v0.25 — Smooth Haulage (in progress)

- Village loot and unload scenes draw carriers, carts and cargo from screen-scaled sprite rows (about 14 ms → 1 ms per frame); rows are prepared before the scene starts.
- Carriers accelerate, ease into stops, turn smoothly and lift loads that arc into the cart; carts roll in and out with momentum; idle porters wait beside their cart. All motion is time-based.
- The campaign camera glides per second rather than per frame, and any drag or wheel takes control back at once.
- Chapter 1 lesson rebalanced: forty raiders in all (was 87). Skill hints come one at a time, at least 10 s apart, and Deadeye won't fire out of range during the lesson. Following the lesson wins; standing idle still loses the granary (tests/lesson.cjs).
- Difficulty (Easy/Normal/Hard Xia aggression) is chosen at New campaign; Court & government shows it read-only.
- Xia pressure grows with the realm: raids scale their decisions with realm size and target defence, but v0.52 caps actual soldiers to withdrawals from occupied source garrisons; larger realms can draw extra raids.
- Conquests settle slowly (50% of their yield, rising to 85% over about six months); their 200 local levies draw pay; capture loot is halved. Resource sites (×1.75) and trade roads (×1.6) pay more.
- Coach: the bubble docks clear of its target and any open dialog, lessons wait 45 s between each other, steps complete on the actual purchase or march order, a step whose panel was closed returns to “open the panel”, and the trade lesson matches the Buy-only Trade tab.
- One ledger: the top bar, realm panel and village panel quote the same season figures (output − troop pay − village upkeep = net); the village box says it is one village and gives the realm total.
- Attack confirmations quote the same odds as the battle card and auto-resolve. Chapter 1 counts figures and men the same way in the briefing, scout report and HUD.
- Controls and other pop-ups fit the window, scroll and close with Esc. Haulage cutscenes from earlier months are dropped (two queued at most) and the bar has Skip all. The edict scroll fills three times faster and the reward banner no longer covers the village title.
- The map's parchment, painted ground and vignette are baked once into cached tiles (same picture, roughly 7 ms less per frame).

### v0.24 — Power and Patronage

Court favour now funds six visible commissions in **Commerce & Council → Court & government**. Available merit is earned favour minus committed merit; spending it never reduces lifetime rank. Successful petitions earn 8 additional base favour, subject to the existing court-support multiplier.

- County charters transfer connected allied villages or towns and their actual garrisons after two months.
- Arsenal warrants withdraw up to 100 crossbows from finite allied stocks, wait one month for authorisation, then travel by cart. Captured destinations and broken roads block delivery.
- Public works permanently add the existing +15% irrigation bonus, then +10% for the second improvement.
- A command seal grants one banner and four main-command company slots; court support below 30 suspends expansion rights without removing troops.
- Local market charters improve export prices by 20% for twelve months, subject to finite customer budgets. Money and the bonus ledger update only on arrival. Court or gentry support below 40 suspends new premium contracts.
- Frontier compacts unlock calls on an ally's real garrison and halve nearby convoy raid risk for twelve months. Qiang support below 35 suspends road protection.

Every commission displays its merit/material costs, support requirements, authorisation time, progress and payoff. Existing petitions, decrees, ranks, dues and governors remain in the shared council. Political projects and rights persist in existing campaigns; opening the panel grants no resources.

### v0.23 — Take Command

Manual field battles now start with deployment: choose **Shield and bolt**, **Left hook** or **Right hook**, then **Execute orders**. Press **P** to pause and plan at any point. Select infantry, missiles, cavalry or officers from the command panel, then send them to a post; these advance orders engage enemies along the route. Skills can be queued during the pause and spend their actual ammunition or supplies when execution resumes. **2×** speed shortens quiet stretches.

Terrain now offers different opportunities: save a harvest before the deadline, escort townspeople, cut a reserve’s signal at a fort/city/crossing, hold a quarry ridge, or intercept a moving baggage wagon intact. Enemy officers are members of their actual force; reserves commit once and come from the existing battle budget. Enemies counterattack and can retake abandoned posts. Directional frontal cover and rear-attack bonuses apply to both sides. Break command and cohesion to force a retreat without hunting every survivor; raids still require getting the actual carriers home. Regular holdouts are shorter.

A successful opportunity, breaking enemy command and retaining at least 80% of your troops each add five percentage points to equipment recovery, up to fifteen extra. Recovery comes from the same finite modeled inventory and follows the existing local-stock or loot-convoy rules. The debrief shows the manoeuvres, cover contribution, flanking damage and soldiers preserved. Killed defenders remain lost even if a manual attack fails. Auto-resolve remains available. Authored opening, escort and Chronicle encounters retain their special win conditions and gain the pause/order controls.

### v0.22 — The Qinghe Chronicle

The preserved three-chapter opening now leads into a 30-chapter, six-act campaign: county reform and Longcheng, the western siege and its losses, Deshun and regional command, Roulang/Linhe and the river crossing, northern rearmament, and the game's visible Jingkang crisis. Use **Missions → Start / continue next chapter**. Existing campaigns continue into Chapter IV without restarting.

Chapters require actual town improvements, manufactured arms, completed training, export receipts, safe roads and delivered cargo. Appointments transfer surviving allied garrisons and increase command capacity. Rescue, stronghold and bridgehead encounters have distinct objectives, real casualties and persistent enemy survivors. The Xia river force is paid from an adjacent occupied garrison. Earlier conquests can avert story threats rather than respawn them. Choices and progress survive saves; chapter completion is manual and cannot duplicate rewards.

Deshun, Roulang and Linhe are three new connected schematic locations. The campaign follows documented novel events through IV:165, uses newly written dialogue and the existing altered names, and marks its final historical act and alternate choices explicitly. If Kaifeng falls before you reach the later chapters, refuge logistics and post-siege recovery keep the campaign playable. See [campaign design](CAMPAIGN_DESIGN.md).

### v0.21 — The Painted Frontier

The main campaign map now uses shaded mountain relief, geographic woodland and farmland washes, layered riverbanks, finer roads and tiled-roof settlement models. Cities, forts, camps and hamlets have distinct silhouettes. Settlement labels avoid each other and stay clickable when displaced; the overview prioritises major towns while resource icons and garrison details expand as you zoom or hover. Landscape artwork is cached, and map rendering does not change campaign simulation.

### v0.20 — Settlement-funded frontier armies

Song garrisons start substantially smaller (about 45 in a village, 117 in a town and 292 in a city). Song and Xia replacements now cost local civilians, weapons, grain and silver, and take one month to train. Settlement workers farm, gather timber and forge spears from local ore; iron-producing settlements replenish ore. Grain upkeep and shortages constrain garrisons. Inspect a settlement for its recruitment and supply figures.

Xia campaign raids withdraw their entire force from an adjacent occupied settlement. Free settlements are taken by visible marching troops, without a free occupation garrison. Automatic soldier growth, turn-based army inflation and separate free weapon restocking are removed. Existing saves receive the smaller garrison limits once; legacy regular raiders are checked and funded from valid origins. Authored chapter encounters and the historical Jin invasion remain scripted scenarios.

### v0.15.1 — Chapter II escort repair

Chapter II now explains missing stores, campaign phase and army requirements, lets you cancel Lin Feng’s pending march order, and recovers old escort locks and stale army IDs. Mission dialogs no longer pass Enter/Space through to campaign orders. Escort pause, restart and return-to-mission use the current campaign snapshot. Completed escorts offer an optional route-selectable practice replay without changing campaign troops, ammunition or rewards.

**Play:** [https://vandaliquidity.github.io/armed-into-the-song-dynasty/](https://vandaliquidity.github.io/armed-into-the-song-dynasty/)

## Frontier update

- 95 connected settlements and 145 resource sites, with cities, market towns, forts and regional districts. District boundaries and satellite settlements are schematic gameplay geography.
- Song garrisons and Xia forces appear on the map. Song garrisons remain allied troops, separate from your recruitable roster.
- More starting supplies, local settlement stocks, richer enemy spoils and larger storage capacity. Existing campaigns receive one relief shipment; migration is repeatable without duplicating supplies or resetting progress.
- A single **Planning** stage covers construction, recruitment, trade and movement orders. **Resolve orders** executes movement and creates battles; **End month** advances one month. Three monthly order rounds make one season. Production, construction, training, research and upkeep settle once at season end, preserving the economy and historical calendar. Existing saves retain their seasonal date and start at the first month of that season.
- No turn limit, including after the Jingkang story chapter. Capturing Xingqing presents a victory milestone with **Continue campaign**. Losing your home still ends the campaign normally.
- A redesigned campaign HUD groups resources, navigation and dispatches, with a clickable realm overview, clearer monthly dates and a matching settlement-panel theme.
- Seven battlefield identities: farming hamlets, market towns, frontier forts, prefectural cities, pasture camps, river crossings and mining settlements. Terrain is seeded by settlement identity and persists on repeat visits. Each settlement has reachable key districts; enemy composition and reserve columns depend on its type.
- Assaults can win by securing districts; raids require capturing supplies and returning their actual carriers to the withdrawal point; defence can win by holding the granary through timed assault columns. Campaign battle outcomes still use the existing casualty, capture and loot systems.
- Warehouse piles fill from the top left. Each pile represents 50 units; hover for exact quantities. Gold and silver are kept in the official treasury. Qinghe shows the realm's shared silver reserve.
- Eight-step walking animations where supported, time-based convoy movement, loading pauses, and no second camera jump during logistics scenes. Small village figures retain their medium-resolution atlases to avoid large image swaps during loading.

### v0.9.1

Edict acknowledgement accepts mouse and keyboard input and closes with one action; the ceremony waits for acknowledgement. Leaving the village preserves the pending edict. The treasury uses an open-roof cutaway with visible reserve trays. **Bianliang at Dusk** is a new original qin- and flute-inspired score, with music controls in the campaign navigation. Settlement overviews now explain resource-site development, costs, supply requirements, seasonal delivery and workshop consumption.

### v0.9.2

**Send wounded** in the campaign navigation and battle result popup consolidates wounded soldiers toward their nearest reachable owned hospital, measured by distance along friendly roads. Healthy troops, unit assignments and movement orders stay in place. Patients move one road segment each month, receive the existing seasonal treatment rates, and rejoin their original unit where possible; overflow or orphaned patients recover into the hospital garrison. Missing or captured routes pause or reroute patients without losing them. Evacuations persist in saves. Wounded already at a hospital are admitted there, so they remain when the healthy army marches away.

### v0.10 — The Qinzhou Journey

Open **Missions → Qinzhou Journey** in campaign navigation. Bring the lead army and companions to Qinghe during Planning to start. Existing saves, including those that already completed the old Qinzhou chapter, can play the expedition once.

Prepare either the community or reinforced wagons, choose between a paid post road, an archer-filled gorge and a cavalry-threatened pasture route, then decide whether to promise a rescue. The promise makes the convoy wait at the hamlet and adds a rescue requirement to victory. All surviving wagons must reach the eastern marker; at least one must survive. Route geometry, enemies, costs and wagon speed differ. Casualties become actual campaign dead and wounded, and spent modern supplies persist. Unfinished tactical battles restart on reload; preparation and completed results are saved.

At Qinzhou, choose fair trade or higher cash returns. Lu Wan, a fictional merchant factor, joins the existing officer/governor system with two trust points, earned through helping Qinghe, rescuing villagers and fair dealing. On returning, expand Qinghe's actual market or hospital, receive the surviving cargo, open trade, and see the changes in the village. Failed expeditions grant no trade or chapter rewards; retries require fresh supplies. Completed choices cannot be replayed for rewards. The original chapter-two reward package is not awarded again.

The setting draws on Song frontier horse trade and established local craftsmanship; this expedition, its characters and its schematic routes are fictional. This is one connected narrative arc, rather than a rewrite of every campaign encounter.

### v0.11 — Roads and Companions

**Supply network** automatically requests workshop inputs and basic reserves from connected owned settlements. Carts use owned or allied Song roads, load visibly at the origin, travel one road link per month and unload at the destination. Materials and equipment are local: remote stocks cannot be spent instantly. Recruitment can order available remote equipment and waits for delivery before consuming manpower, silver and kit. Orders and shipments persist; incoming goods prevent duplicate requests. Closed roads reroute or pause cargo, and existing convoy raid/escort rules apply. Donors retain workshop inputs and baseline stocks (150 grain, 60 timber, 40 stone). The panel also supports manual stock targets and cancellation of waiting recruitment; dispatched cargo still belongs to its destination.

The five companions have larger base health pools (600/380/480/400/420), 20% additional damage reduction and one emergency survival window per battle. Numeric health bars and an E/R skill card make their condition and abilities clearer. Existing E skills remain; R provides Captain's Whirlwind, Marksman's Pinning Shot, Engineer's Field Repairs, Medic's Emergency Cover and Comms' Regroup. Select the relevant companion and press R; cooldowns and ammunition costs apply.

While their army is at an owned village, companions grant local passives: Captain shortens recruitment by one season (minimum one) and improves seasonal morale; Marksman reveals an additional road link; Engineer raises workshop capacity by 25% with full material costs; Medic supplies the existing +15 percentage-point recovery bonus; Comms doubles departing internal carts' monthly travel distance. Settlement panels show the effects and let non-commanding companions stay behind and rejoin a physically present army. Posted companions can defend that village. Passive effects follow actual location and do not stack with the same existing bonus.

### v0.12 — Veterans and Missions

Every campaign unit card has **Re-equip / upgrade**. During Planning, at an owned settlement, convert militia or lower-tier troops to supported stronger troop types, or upgrade their armour. The same unit retains its ID, experience, rank chevrons, weapon quality, morale, manpower, local wounded, home and army assignment. Type changes require local barracks; cavalry conversions outside Qinghe also require stables. Shared kit is reused; replaced kit returns to local stores. Only additional kit and the displayed conversion fee are charged, with per-soldier quantities including local wounded. Remote equipment must arrive before the upgrade can be applied; the panel can request missing kit through supply carts. Evacuated patients must rejoin before a whole-unit refit, preventing remote equipment changes at hospitals.

**Missions** replaces the separate Qinzhou navigation shortcut. It lists the three current story chapters, their status, requirements and a **Start / continue next mission** button. The scripted Battle of Qinghe waits until you choose **I am ready** during Planning with Captain Lin's army at Qinghe; old saves with that scripted march are migrated to this held state. Ordinary enemy attacks still advance normally. Completed main chapters cannot be replayed for rewards. The board also lists repeatable frontier raid/claim opportunities adjacent to your armies; planning one creates normal march orders, executed through **Resolve orders**. These operations use the existing map and battle systems, rather than adding new authored story chapters.

### v0.13 — A Living Frontier

Song and Xia field independent columns, reinforce frontier garrisons, fight at enemy settlements, retreat after defeats and capture territory after victories. Troops are deducted from their actual source garrison and survivors arrive at their destination; garrisons replenish gradually each month. Marches take one road link per month, with a visible battle phase before results settle. Animated columns show faction, headcount and their current task. The **Missions** board lists current movements and recent battle reports, with the latest relevant result also shown in settlement inspection. Armies, cooldowns, progress and bounded report history persist in saves. This is a fictional gameplay simulation, not a replay of historical campaign outcomes. NPC war changes only Song/Xia territory and garrisons; player troops and settlements remain in the normal campaign battle system.

### v0.13.1 — Production Recovery

Repairs older all-zero staffing states, normalises invalid and percentage-form staffing values, and distributes scarce labour proportionally across active raw-resource improvements. Explicit manual pauses set in the repaired interface persist in saves. **Auto-assign workers / resume production** restores full staffing requests in either the settlement breakdown or production overview. Both displays explain population versus available labour, assigned workers, manual pauses, shortages, workshop material requirements and the next seasonal delivery. Staffing edits immediately refresh summary totals and save their settings. Production continues to settle once per season (every third month); regression checks verify both raw materials and workshop outputs reach actual local inventories.

### v0.13.2 — Mission Records

The Missions board recognises the original escort's saved chapter-completion flag independently of the expanded Qinzhou expedition. Completed escorts remain completed, Chapter III stays unlocked, and the expanded return expedition is explicitly optional. The next-mission button no longer sends a completed original campaign into that optional expedition. A new journey that has won its escort battle but still needs trade/homecoming shows that specific progress. Recognition grants no duplicate rewards and preserves optional expedition choices and saves.

### v0.14 — Victory Spoils

Successful attacks, defences, claims and raids recover at least 30% of each equipment type in the opposing force's modeled loadout, rounded up. Loot perks can improve the rate. Enemy infantry, archers, light/heavy cavalry and commanders carry different weapons, shields, armour, saddles and horses; the model represents approximate equipment distribution within those troop types. Counts use the full opposing headcount rather than only kills or visible figures. Tactical ledgers retain enemies removed by dead-unit pruning. Auto-resolve uses the same minimum, and the scripted Qinghe defence uses its full 3,000-man strength. Captured local gear enters the settlement armoury with an unloading scene; remote raid gear returns by convoy and becomes usable after delivery. Existing silver, ore and captured stockpile rewards remain additional. Battle reports list exact recovered quantities and destination. Losses grant no equipment, and the same battle cannot pay the new reward twice.

### v0.15 — Change the Course of History

New campaigns start in **1120**, giving **84 monthly turns** before the early-1127 crisis. Existing campaigns retain their original start date. Historical milestones keep their calendar years; the crisis date is corrected to early 1127. Chapter I starts with **50 crossbowmen** (five battle figures); survivors enter the strategic army. New strategic campaigns receive **1,000 extra crossbows, 1,000 leather armour, a level-two bowyer and barracks access**, once only.

The map now includes Taiyuan, Zhending, Xiangzhou, Daming and Longde, bringing the connected settlement count to 100. Jin columns under Zongwang and Zonghan advance in 1125, besiege Taiyuan and Kaifeng, retreat after the first capital siege and return in 1126. They capture settlements and can block relief roads. Player armies within one road link can launch tactical interceptions through **Missions**; victories route the corresponding map column and recover equipment. Jin occupation is hostile territory, with its own faction banner and map colour. Siege outcomes change Kaifeng's ownership: an inadequate defence falls to Jin occupation, while reinforced defenders can repel the second invasion. The event text reports the map result rather than independently deciding it.

**Missions** also tracks actual deliveries to Kaifeng: troop units, crossbows and grain travel as convoys, may be intercepted or blocked, and affect capital defence only on arrival. A practical preparation target is 500 relief troops, 300 crossbows, 1,000 grain and 70 readiness, alongside the capital's surviving garrison. Nearby field armies and successful interceptions can also change the military balance. Reinforcement choices in the historical events dispatch real columns too. Preventing the catastrophe is an explicitly alternate-history branch. Commander identities and broad chronology follow historical accounts; road geometry, troop strengths and combat values are gameplay abstractions. Sources: [History of Jin, biographies of Zonghan and Zongwang](https://ctext.org/wiki.pl?chapter=885584&if=en), [Metropolitan Museum Journal, the fall of Bianjing in January 1127](https://resources.metmuseum.org/resources/metpublications/pdf/epitome_of_national_disgrace_the_metropolitan_museum_journal_v_45_2010.pdf).

Lin Feng gains regular formations and command capacity through campaign victories: Qinghe command grants 200 men and +2 company slots; Qinzhou grants 500 and +5; the great Qinghe victory grants 1,000 and +10. After those victories, an imperial relief command becomes available from 1124, granting 1,500 and +15. Later formations travel to Qinghe and join Lin Feng if he is present with room, otherwise remain in the expanded local reserve. Commissions and arrivals cannot duplicate troops or their carried equipment.

Each conquered settlement receives **200 free militia**, stationed there without charging population, equipment or silver. The grant includes two garrison slots and applies once per settlement per campaign; losing and recapturing the same place cannot farm another grant. Existing owned conquests receive a one-time migration grant when loading.

### v0.16 — A Flourishing Realm

**Economy & influence** opens a local business council, finite Song markets, settlement influence and the economy ledger. Breweries make wine, beauty workshops make scented goods, restaurants consume grain/salt/wine and earn silver, charcoal kilns supply powder works, and ordnance foundries manufacture firebombs, cannon stores and researched prototype cannon. Construction and production settle monthly, with local inputs and wages; existing farms, ordinary workshops and military upkeep retain their seasonal schedule. Business jobs reserve at most a quarter of local population, and the remaining farming/mining workforce is reduced accordingly. Shops show staffing, inputs, output and shortages. Businesses and customers appear in the village, with jars, bottles, diners, workers, smoke and ordnance yards. Viewing or animating them does not generate resources.

Gold can fund these commissions through automatic shortfall exchange, or be exchanged explicitly for silver usable throughout the game. One gold yields ten silver; corrected five-unit gold lots and minimum purchase prices prevent currency cycling. Song markets have finite ingredient/equipment stock, household demand and customer budgets. Wine and beauty exports leave actual inventory, travel one road per month and pay only on arrival. Purchases likewise remove seller stock before transport. Hostile roads hold cargo; normal convoy interception risks apply. NPC market caravans move actual food around the nearby Song network. Trade and wage history remain bounded and save-backed.

Nearby Song settlements gain influence from prosperity, businesses, hospitals, delivered exports and paid relief gifts. At 100 influence, request actual garrison soldiers as auxiliaries for an owned settlement or Kaifeng. Source troops are deducted, a local guard remains, influence drops and a six-month cooldown applies. Soldiers arrive as real army/garrison units, or reinforce Song Kaifeng and its historical relief tally. Smaller towns/villages can accept a paid stewardship charter; their existing soldiers become player garrison units alongside the once-only conquest militia. Story cities and prefectural cities remain protected from that charter.

The map has **118 settlements**, including sixteen new unadministered refugee hamlets/post towns, Jinzhou's mining district near Linfen, and the Jiezhou collection depot. The Hedong circuit is marked. Sulphur supplies are associated with Jinzhou; saltpetre collection depots serve Jiezhou and Guanzhong; upland aromatics serve Qinzhou/Gongchang. Resource sites use existing outpost and transport rules when held. Song districts supply goods through finite markets; eligible mining towns can also accept stewardship. Collection depots and roads are schematic gameplay logistics, not claims about the precise locations of historical mines.

Powder and foundry resource quantities are abstract game tokens, not chemical formulas. Six months of funded foundry research unlock Lin Feng's explicitly alternate-history early cannon programme; barracks then train artillery crews using manufactured cannon and stores. Song firebombs can be loaded into the Q bomb supply, while modern rifle rounds and fuel remain finite. Business construction, inventories, research, influence, cargo, allied troops and reports migrate into existing saves without resetting their campaign dates or duplicating grants.

Historical context: [Columbia University, Song commercial expansion](https://afe.easia.columbia.edu/songdynasty-module/econ-rev-commercial.html), [Columbia University, Song gunpowder technology](https://afe.easia.columbia.edu/songdynasty-module/tech-gunpowder.html), [Metropolitan Museum, Song–Yuan restaurant silverware](https://www.metmuseum.org/art/collection/search/44302). The Jinzhou association follows references to Jinzhou sulphur in the *Wujing Zongyao*; merchant ventures, influence rules, army strengths and the accelerated technology path are fictional gameplay.

### v0.17 — Commerce & Council

One **Commerce & Council** hub replaces the separate commerce/politics and economy entries. Its tabs cover businesses, trade, influence, government, production and the cargo ledger. Trade brings finite local markets and national/guild/Xia contracts into one screen. Government retains court favour, decrees, dues, tribes, petitions and governor automation. Older commerce/production/governor shortcuts redirect into the shared hub; the settlement Market tab opens the same trade page. Actions preserve their selected tab and share the existing treasury, shipments and saved state. Exchange purchases now travel by caravan instead of appearing instantly; unsupported commodities no longer clutter contract tables with empty controls.

Twelve new resources—**fish, vegetables, fruit, beans, hemp, cloth, paper, clay, ceramics, copper, coal and refined steel**—support market gardens, orchards, weaving houses, paper mills, pottery kilns and steel works. Fish comes from fishing sites; new hemp, clay, coal and copper supply points connect to existing settlements without increasing the settlement count. Copper sources retain their older silver yield. Regional depot placement is schematic. Context for the historical industrial theme: [Columbia University, Song iron, steel and coal](https://afe.easia.columbia.edu/songdynasty-module/econ-rev-iron-steel.html).

Banquet menus use varied foods for higher receipts; packaged beauty goods use cloth and ceramic containers; researched refined cannon batches use steel and copper. Merchant accounting consumes two paper per month for a 15% export-price premium. Level-two business upgrades use cloth, ceramics and paper; level-three upgrades also use steel and copper. Automatic exports retain inputs and a construction-material buffer, with at most eight active export convoys per settlement. All new goods, wages and outputs use the existing local inventory and real-worker systems.

Town shops now use the detailed building atlases instead of flat placeholder façades. Tiled shops, annexes, a courtyard restaurant, kiln fittings, paper-drying frames, textile rolls, fruit trees, crop beds and metalworking equipment distinguish industries. Models and activity follow actual buildings, upgrade levels, pauses and stock; UI cards use the same building models. Existing saves migrate without restarting or duplicating resource grants.

### v0.18 — Works & Banners

The Production tab uses the same model-backed card layout as commerce: **Resources**, **Workshops**, and **Civic & military**. Cards show the respective building model, level, state, output, local stock, staffing or workshop order, and build/upgrade cost. Construction queues, seasonal delivery timing and worker allocation are shown once above the grid. Realm production comparison is collapsed below it. Seasonal production and construction rules are unchanged.

The UI audit removes repeated production/build editors from settlement summaries and routes Workshops and Production chain links to the shared card editor. Settlement actions use one footer; cards align their actions and costs. The council has one consistent title, while its compact production header leaves room for the cards. Village stock displays hide empty entries and show resource names on hover; garrison cards use an aligned grid. Redundant quick-armour buttons are removed where the full refit control already provides that action. New management actions use native buttons; focused controls accept normal keyboard navigation without triggering campaign shortcuts.

The **Muster roll & banners** panel displays banner commanders and companion officers, location, healthy soldiers, wounded and company capacity. Filters show banners, garrisons or a selected location. Select compatible companies to merge, split companies in half, fill individual companies or an entire formation, assign companies between co-located banners/garrisons, recruit through one training form per settlement, and return from refitting to the muster roll. Qualified companions can detach banners within existing command-slot rules; eligible banners can merge into Lin Feng. Hired commanders from merged banners return to the officer roster.

Company merges require the same formation, troop type, armour, weapon quality and rank. They conserve healthy and wounded soldiers. Splits retain experience/quality, conserve wounded and require another company slot. Filling consumes local equipment, silver and manpower, preserves the unit's rank and reserves recovering soldiers' places; 300 civilians remain at the settlement. March orders, battle phases and hospital transfers block reorganisation. Recruitment uses the existing training queue and supply delivery rules rather than creating troops immediately. The settlement's refill shortcut uses the same replacement rules as Muster.

### v0.19 — Banners on the March

The muster roll opens a banner-first screen: choose a banner, then **Add soldiers**, **Recruit & send**, **Officers**, or **Merge banner**. Soldiers can come from any connected friendly city or another banner. Select a destination city to remove a company; it marches there automatically. Split a company in half, combine matching partial companies, or fill ranks from local manpower and equipment directly in the Soldiers view. Rank, equipment and recovering soldiers are retained. Detailed company tools remain available separately.

**New banner / split** lets an available officer establish a banner at their actual location, then call troops to it. Distant officers travel too. Merging banners transfers both troops and officers; multiple hired officers can remain attached to one banner, with existing primary-officer bonuses unchanged. Available officers can lead within the eight-banner ceiling; ordinary company capacities still apply.

Transfers follow friendly roads at one road link per month and follow a banner that changes location. They leave their former formation immediately, reserve space at the destination, and join only on arrival. Blocked routes or full destinations hold the detachment safely. Return orders require travel as well. The map shows marching columns, and the panel lists progress and arrival estimates. Recruiting for a banner uses real equipment deliveries and training before automatic departure. Orders and progress persist in existing saves.

## Local preview

Serve this folder with `python -m http.server 8766 --bind 127.0.0.1`, then open [the campaign preview](http://127.0.0.1:8766/?preview=frontier). The preview starts directly on the campaign map and uses a separate save slot. The normal URL keeps the story campaign and its existing saves.

GitHub Pages serves the root files directly; no build step is required. Upload the root HTML, JavaScript and CSS files together with the existing `assets` folder, including `banner-orders.js`, `banner-ui.js` and `banners.css`.

## Verification

Run `npm ci` and `npm test`. On Windows, tests use installed Microsoft Edge; elsewhere, run `npx playwright install chromium` first, or set `GAME_BROWSER` to a Chromium executable. Tests start their own local servers and cover map connectivity, old-save migration, monthly planning and seasonal settlement, play beyond the historical crisis, inventory, warehouse placement, logistics completion, all seven battlefield identities, route access at all 118 settlements, objective capture, raid withdrawal, timed defence, business production/wages, currency lots, real cargo, influence, auxiliary troop conservation and artillery manufacture/training. Screenshots are written to `test-results/`.
