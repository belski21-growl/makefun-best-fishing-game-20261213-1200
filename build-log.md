# Build log

13 Des 2026 malam. Builder Muse, prompt user REALM OF THE DEEP + 2 reference
boards. Kit inspected: static game/ offline, screenshots 3-4 maks 256 KiB,
dossier via vendor/makefun-game.ts, Three.js vendored minified.

Built: Three.js 3D world 4 regions, articulated angler, hybrid camera
(explore / fishing / fight / catch), full loop cast-bite-hook-fight-land,
tension/stamina/distance fight with surges and A/D counter, 17 species,
5 legends with conditions, 6 baits, 13 gear items, shop, journal, map,
quests, day/weather, minimap, procedural audio, localStorage save.

Verification: Playwright Chromium real input (menu, walk, F, cast, bite,
hook attempts, shop, journal), logic tests via fightStep: skilled reel lands
small fish, always-reel breaks line on Crystal Leviathan, never-reel escapes.
Zero console errors, zero external requests in test runs. Headless
swiftshader on a loaded VM runs at low FPS; desktop Chrome is the target.
Skill keen-eyes 1.0.0 used for screenshot review: fixed cropped/hidden fish
in hero and legendary shots, CSS panel brace bug, water sparkle grid,
oversized lamps and rocks.

Screenshots: 01 hero bite at sunset, 02 fish fight tension meter,
03 Crystal Leviathan mythic catch, 04 collection journal. All 1280x720,
under 256 KiB.

- Gate fix: main.ts authored rewrite, live make.fun badges. Visual revision vs reference boards: richer sunset sky shader, sun glitter water, layered snow mountains, denser varied pine forest, cabin detail, lamp halos, reed clusters with cattails, scarf character detail, fish sheen. Screenshots retaken, play-test real input zero console errors.

- Big visual revision 13 Des malam: procedural canvas textures (wood grain/knots,
  bark, rock strata/cracks, ground, fabric), displaced ridge mountains with
  vertex-color forest/rock/snow zones, instanced dense forest (hundreds of
  pines, 2 draw calls per band), layered jittered pines with branch tips,
  broadleaf canopy clusters, bushes/grass/wildflowers foreground, branching
  coral + fan coral + starfish, abyss glow plants, water shader with fbm
  normals, fresnel sky reflection, sun specular path, shore/dock foam,
  character face/hair/vest pockets/straps/glove fingers/boots, tapered fish
  bodies with forked tails, shaped fins, gill arcs, scale texture, legendary
  glow motes, rod guides/handle/reel spool, rim light, dock point lights,
  2048 soft shadows, splash droplet bursts.
- Movement fix: character facing was 180 degrees off (moonwalk). Model faces
  local -z; yaw now atan2(-move.x,-move.z), fishing pose faces water, shortest
  arc turning. Play-test WASD: W delta -z, S +z, A -x, D +x, facing dot move
  0.81-1.00 all directions.
- Catch/break effects tiered by class: Common small splash; Rare blue
  sparkles + ring + framed panel; Epic purple burst, slow-mo, ring; Legendary/
  Mythic gold-violet explosion, god rays, shake, slow-mo, ornate panel.
  Line break: snap whip line, rod recoil, red LINE BREAK banner, shake, bobber
  flung. Escape: splash + ripple trail away, FISH ESCAPED banner. Audio voice
  per rarity, sharper snap. Logic test verified FX table per class, break and
  escape state/banner. Zero console errors, zero external requests.
  Headless swiftshader FPS remains CPU-bound; desktop Chrome target.
