# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.13.0] - 2026-12-11

### Added

- **Fleet identity is its own editable profile.** “我的设置” in the flight menu
  edits the fleet name, username and avatar together; a missing fleet name falls
  back to the username plus 舰队, and both the Node and Workers servers validate
  it. Leaderboards, nearby-ship cards and canvas labels show the fleet name first
  and the username underneath. The leaderboard adds 舰队排名 / 我的舰队 views and
  ranks by cumulative distance, speed and flight time.
- **Star close-ups render a continuous photosphere.** A star no longer pins its
  flat reference image to the sphere. Multi-scale granulation, limb darkening and
  a soft halo cover the whole globe, so the side and back views show the same
  star instead of a pasted photograph.

### Changed

- **Every diffuse structure keeps its calibrated angle.** Nebulae, regions,
  galaxies, clusters, black holes and quasars stay within ±10° of the calibrated
  view for drag, arrow keys and view presets; stars, neutron stars, planets and
  moons rotate freely. Drag distance is calibrated to the canvas width.
- **A body detail view belongs to its object.** The wheel and +/− keys zoom only
  the open body, Escape no longer exits, and the back button is the single exit;
  opening another object requires a new search.
- **Volume reconstruction is observation-registered and reproducible.** Licensed
  observations take priority over generated art and are registered to the
  inferred depth surface, a fixed seed makes repeat builds identical, and the
  waiting state no longer swaps one model for another. Solar-system globes keep
  their measured maps; moons with a resolved disc register the observed face and
  infer the far side. Without WebGL the worker renders up to 224 px instead of
  112.
- **AI refinement starts on the drawing board and replaces the sketch itself.**
  “AI 精绘” sits beside the assembly button in the footer, posts the current
  sketch, and the finished hull replaces the hand-drawn original automatically.
  “一键装配” refines and assembles in one click, waiting for an in-flight hull
  instead of blocking; a failed generation keeps the sketch and the next click
  assembles it. “改用手绘” switches back, editing strokes still detaches the old
  look, and “恢复上次草图” restores it.

### Verified

- `npm run verify` passes, including the ten-degree boundary checks, catalog and
  image provenance, 3D volumes, batch rendering, flight statistics and
  integration.

## [1.12.1] - 2026-12-11

### Changed

- **Deep-sky rotation is limited to ten degrees.** Regions, nebulae and galaxies stay within ±10° of their calibrated viewing angle for drag and arrow-key input; other bodies retain their existing rotation.

### Verified

- Rotation-boundary regression checks and `npm run verify` pass.

## [1.12.0] - 2026-12-10

### Changed

- **Deep-sky rotation stays within the observed shape.** Regions, nebulae and galaxies can be nudged in every direction while their viewing angle remains within 14 degrees of the calibrated view. Full rotation remains available for planets and other compact bodies.
- **The celestial catalog uses volumetric and mesh reconstructions.** All 239 catalog objects have 3D representations, with depth-aware volumes or solid geometry where supplied, observation based shapes for selected objects, and visible labels for inferred geometry. 4K solar surface maps, the galactic structure view and close-up probe rendering are included.

### Verified

- `npm run verify` passes, including catalog, image provenance, 3D volume, batch rendering, flight statistics and integration checks.

## [1.11.1] - 2026-12-09

### Fixed

- **An empty hangar no longer offers a phantom ship.** An account holds its
  credential before the pilot draws a first ship, so the hangar can legitimately
  be empty. It now says so, disables “Edit current ship” while no hull exists,
  and routes any edit entry to a new drawing instead of opening the practice
  default as if the account owned it. A pilot whose account has no ship is taken
  straight to the design bench on load, so the first ship is stored and listed
  as soon as it is drawn.
- **Equipping a hull that is no longer in the hangar reports the real cause**
  instead of a misleading reconnect message.

## [1.11.0] - 2026-12-08

### Added

- **Licensed observed images are the default for resolved deep-sky objects.**
  Galaxies, nebulae and clusters with a cleared NASA/ESA image now open on the
  two-dimensional observed plate; clicking the plate opens the full-resolution
  image, and a button switches back to the 3D structure reconstruction. Added
  credited maps for M81, M83, M64, the Antennae and NGC 253 (NASA/JPL, Hubble,
  ESA/Hubble and ESO/VLT MUSE); credits and source links live in
  `assets/celestial-media.json` and each object's dossier.

- **Pointer-centred zoom and a designed chart cursor.** Wheel zoom now keeps
  the point under the mouse fixed. In the expedition overview, the chart enters
  a body only when the pointer is actually over its icon or name label; empty
  space keeps zooming to the 70× limit instead of grabbing the nearest body.
  The canvas uses custom reticle, target and rotate cursors.

- **The main chart orbits in 3D.** The expedition chart now places every
  waypoint at its real sky direction times the existing compressed radius, so
  ecliptic height is preserved. The default camera is the familiar top-down
  view; dragging orbits 360° horizontally and ±87° vertically, Shift-drag pans,
  and double-click or the Top-view control returns to the top view. Distance rings stay in the ecliptic
  plane; the route follows the compressed sky sphere instead of cutting chords.

- **Expedition chart scale lenses.** A compact lens bar above the chart focuses
  one distance band — inner solar system, outer planets, nearby stars, the
  Milky Way, the Local Group or the cosmic web — and expands it linearly while
  compressing everything else. The route, sky directions and click targets are
  unchanged; bodies outside the active band are dimmed. “Full route” returns to
  the continuous logarithmic chart (the default). The lens bar is now one always-visible scale ladder: the current-leg camera
  joins the distance scales, the old solar-system camera is merged into the
  inner-solar lens, and the full-expedition entry into “Full route”. The
  redundant top-right view dropdown and the separate ship-close-up rung are
  removed; back-to-ship stays available from the ship HUD.

### Changed

- **Planet views tell the truth about distances and spin.** Planet systems now
  place moons at their real mean orbits on a face-on diagram (Earth–Moon is
  60.3 planet radii) while the planet and moons keep a labelled display floor,
  so true spacing no longer turns Earth and the Moon into dots. The second click
  opens an in-chart globe with drag rotation, top/oblique/side presets, sidereal rotation mapped to a visible display speed (retrograde
  Venus and Uranus included), and persistent landmark lists for the Great Red
  Spot, Olympus Mons, Everest and other named features. Selecting a landmark
  turns it to the centre and zooms in; a permanent list also includes landmarks
  on the far side, and an explicit return button (or empty space) restores the
  full globe.

## [1.10.0] - 2026-12-08

### Added

- **The grand tour leaves a flame trail.** The tour ship's chart badge now
  paints a warm, tapering exhaust ribbon over the part of the current leg it has
  already covered, with a small flickering head that turns static under
  reduced-motion. Regular fleet badges are unchanged.

### Changed

- **Whole-catalog visual pass.** Every solar-system body now uses directional
  per-pixel lighting, relief perturbation, limb darkening, and material-specific
  highlights instead of a flat dark overlay. Earth gains 4K day, cloud, night and
  ocean-specular layers; the Moon and Jupiter use 4K maps, Pluto uses a New
  Horizons-derived map, and the 19 map-less moons receive stronger ice, fracture,
  haze and crater relief. The perspective WebGL path now loads 4K Earth (clouds
  baked for the single-texture shader), 4K Moon, 4K Jupiter and 2K maps for every
  remaining planet, with a denser globe mesh. Focused solar planets and the Moon
  now use this perspective WebGL path instead of the flat 2.5D illustration,
  keeping the 4K materials at roughly 13–16 ms per frame on desktop and mobile.
  All 31 exoplanet entries replace hard palette steps with
  continuous atmospheric bands, clouds, rim light and soft terminators. All 70
  deep-sky targets share dust lanes, star halos, a background star field, richer
  star/cluster colours, and photon-ring/pulsar-ring treatments. The celestial
  regression now renders every solar key, including the Sun and all moons.
- **The grand tour is now a designed outward spiral.** The solar half dives
  sunward from Earth through the Moon, Venus, Parker, BepiColombo and Mercury,
  then climbs back out past Mars, the belt, the giants and the escaping probes,
  with the outer spacecraft ordered 130 → 143 → 145 → 175 AU. Halley's comet
  stays in its own 30–45 AU band instead of pulling the route roughly 200 AU back
  inward after Voyager 1. The deep sky is sorted into doubling distance rings
  (10, 20, 40 … light-years); inside a ring the ship visits the nearest
  unvisited stop instead of sweeping the sky to the far edge and back. The tour
  ends at GN-z11, the farthest catalogued object; Stephenson 2-18 returns to its
  real 18,900-light-year ring and is visited between the Milky Way nebulae and
  the galactic centre, so the route never flies back inward. `tourOrder` is now
  exactly the route the ship flies, and the full tour is about 7% shorter
  (61.0 → 57.0 billion light-years). Waypoint and tour counts are unchanged at
  101 and 100. `physicsVersion` is now 9: v8 ships map by station name and keep
  their in-flight progress; v7 ships keep migrating the same way.

## [1.9.0] - 2026-12-08

### Added

- **Star-chart design constraints.** `docs/star-chart-design.md` records the hard
  rules for star data, chart visuals, views, semantic zoom, forbidden regressions
  and the verification checklist, and is linked from both READMEs, the engineering
  manual and CONTRIBUTING.
- **Nine new frontier stops (101 waypoints, 100 tour stops).** TRAPPIST-1, 51 Pegasi,
  55 Cancri, Epsilon Eridani, Kepler-90, PDS 70, PSR B1919+21, Gaia BH1 and
  Cygnus X-1 join the deep-sky catalog. v7 saves migrate by station name and keep
  their in-flight completion ratio; `physicsVersion` is now 8.
- **Focused 3D structure views.** The chart stays flat and top-down; focusing the
  Milky Way, Andromeda, compact objects or a known exoplanet system opens a
  draggable 3D inspection with top/oblique/side views, a vertical warp for the
  Milky Way, structured Magellanic Cloud sprites and a named-arm layer (Perseus,
  Sagittarius–Carina, Norma, Scutum–Centaurus). Wheel-out returns to the previous
  camera, and the back control/Esc still work.
- **Known exoplanet systems.** `deep-system.js` renders eight host systems and
  31 catalogued confirmed/disputed planet entries, with selectable 1024px sphere
  details and climate-model habitable-zone guides. NASA Archive parameters retain
  null scientific unknowns; inferred mass/radius and equilibrium/effective
  temperatures are distinguished. Surface textures remain artist reconstructions,
  not observations or evidence of oceans/life.
- **Higher-resolution Earth and Moon focus.** Earth uses a 2K albedo map and the
  focused solar bodies request high-resolution, manually rotatable sphere plates.
  Eight planets and the Moon now have 2K sphere materials. Additional Solar
  System Scope materials are attributed processed NASA-derived reconstructions
  (including possible gap filling), not raw observing maps. Large textures load
  on demand with a 4/6-map mobile/desktop budget. The Earth system adds a
  true-distance comparison strip and the 3.67:1 diameter relation; named moons
  have independent selection and measured reference scales.
- **More room to zoom inside the solar view.** Automatic entry into a planet
  system now waits until 5.2× the solar preset zoom (previously 2.4×), and the
  planet-system framing expands with the solar fit so the transition never zooms
  backward. Direct
  body clicks and the existing wheel-out return thresholds are unchanged.
- **A more open deep-sky chart.** Deep icons are capped smaller, the solar-to-deep radial share is rebalanced, same-direction objects receive a wider angular offset, and the minimum separation rises from 2.2% to 18% of the chart radius. Andromeda/M32/M110 and Virgo/Coma no longer touch; the full view keeps clear HUD margins.
- **Complete scoped observation atlas.** All 70 deep route targets have object-specific
  source-linked dossiers, observation histories, model caveats and 12 navigable
  discovery milestones. The atlas supports name/type filters and empty results.
  Cluster members can be drilled into, including Virgo → M87 → M87*.
- **35 local observed images.** NASA's public library supplies deep-sky and
  planet/moon plates up to 2048px, with per-file source, band, credit and licence.
  A native image dialog keeps observed 2D imagery distinct from 3D schematics.
- **Morphology, safety and regressions.** Thirteen model families replace the
  one-size-fits-all spiral; Gaia BH1 remains dormant, pulsar beams are slowed
  without flashing, and the Sun is shown only inside the Milky Way. Bounded
  caches, mobile particle budgets, stale-hit clearing, real selected-planet zoom,
  small-wheel retreat and immersive overlay hiding have regression coverage.
  `npm run test:celestial` now joins the standard verification gate. A real Node
  server restart regression also verifies that the persistence loader accepts v7
  before migration, rather than archiving/resetting it before the migration runs.

## [1.8.0] - 2026-12-07

### Added

- **The expedition now reaches known space.** The catalog grows from the 11 solar
  bodies to 92 waypoints: the eight planets, the Moon, Pluto, the belts and the
  heliopause, 13 human probes, nearby stars, the Orion Nebula and the Pillars of
  Creation, the Milky Way's satellites, the Local Group, nearby groups, the Virgo
  supercluster, quasars and early galaxies. The final stop is Stephenson 2-18,
  the largest known star by radius.
- **Return from a body inspection.** A back control and Esc now restore the
  view that was active before "在星图中查看", preserving the expedition zoom and
  pan, the solar-chart selection, or the physical camera pose.
- **Planets show their rings and major moons.** Saturn keeps its bright ring
  plate; Jupiter, Uranus and Neptune get their faint ring systems. Mars,
  Jupiter, Saturn, Uranus, Neptune and Pluto now draw their major named moons,
  with slow orbital motion, orbit guides and labels when a planet is selected or
  viewed up close. The atlas facts mention the same moons and rings.
- **A full-route tour on the main screen.** A new "全程巡游" button starts a
  local cinematic at Earth and flies all 91 stops in tour order, reframing the
  camera to each leg, showing the current stop, remaining distance, overall
  progress and the stop's fact. It can be paused with P or stopped with the
  button/Escape without touching the real flight or shared-camera state.
- **Moons have real surfaces.** Every moon now renders through the same
  textured sphere pipeline as the planets: the Moon uses its photographic map,
  Io gets volcanic spots, Europa gets ice cracks, Titan gets a hazy band and the
  rocky moons get craters, instead of a flat colour gradient.
- **Guide lines are dashed and thinner.** Distance rings, the radial seam and
  the spiral track are now fine dashed guides at low opacity, rings closer than
  11px on screen are skipped, and only the current leg stays solid while the
  homecoming leg keeps its own orange dash pattern.
- **The spiral and the route line are back.** Solid route rings with a radial
  seam and direction chevrons are drawn at every distance decade, and a spiral
  track winds through the deep-sky stops along arcs plus radial steps, so the
  connecting line never cuts straight chords across the chart.
- **Spacing and sizes follow the real numbers.** The unified chart now uses a
  continuous logarithmic distance radius (with extra room for the solar
  system) instead of snapping every object onto a shell, and icon sizes follow
  the real radius on a log scale, so Jupiter reads bigger than Earth, a nebula
  bigger than a planet and a probe smaller than both. A spacing relaxation keeps
  icons from overlapping while preserving the distance order.
- **Focused views are clean and high resolution.** A planet system or body
  view hides every other object and draws the subject from a size-aware plate
  (up to 1280px for the solar renderer, 900px for deep-sky plates), so rings,
  moons and surface detail stay sharp. The solar-system level keeps every
  planet, moon and probe visible with enlarged moon markers and orbit guides.
- **Semantic zoom inside the unified chart.** Wheel-in walks the same chart
  through 远征全图 → 太阳系 → 行星系统（地球-月球、木星与伽利略卫星等）→ 天体;
  wheel-out reverses the chain automatically, so no back button is needed.
  Clicking a planet or a fleet badge uses the same smooth transitions, and
  clicking the focused planet toggles between its moon system and close-up.
- **One flat chart for every view.** The solar system now uses the same
  top-down distance-ring spiral as the deep sky, with four AU shells for the
  planets, belts, heliopause and probes. 飞船近景, 当前航段, 太阳系 and 远征全图
  are different zoom levels of that one chart, and every body inspection uses
  the same flat illustration layer. The old tilted solar chart, physical
  3D camera presets and 3D toggle are no longer exposed.
- **A dedicated expedition lens.** "远征全图" keeps each object's real sky
  direction and groups the deep sky into seven real distance shells. Each shell
  is one ring; a single radial seam joins the rings, so the route reads as a
  spiral outward instead of a web of crossing chords. Objects on a ring are
  visited in true sky-angle order. Clicking an object opens its physical body
  view; clicking the solar-system badge opens the solar chart.
- **Human exploration is part of the solar system.** Parker Solar Probe, BepiColombo,
  Chang'e 5, Tianwen-1, Juno, Cassini, Rosetta, Hayabusa2, New Horizons, the two
  Voyagers and the two Pioneers are real waypoints. Their positions use measured
  heliocentric ranges and escape directions. The star-position chart also plots
  them, and the atlas lists crewed and robotic missions for every solar body
  (Soviet, American, Chinese, European, Japanese, Indian and Emirati).

### Changed

- **Deep-sky art is procedural.** Nebulae, clusters, spirals, ellipticals, irregular
  dwarfs, starbursts, interacting pairs, ring galaxies, quasars, black holes and
  probes each have their own plate style instead of reusing one galaxy texture.
- **The tour has two phases.** Inside the Sun's neighbourhood the ship still flies
  to the nearest unvisited body or probe. After the probes it follows the deep-sky
  expedition in catalog order, ending at Stephenson 2-18 instead of stopping at
  the Virgo Cluster.
- **Physics version 7.** Existing saves reset to a fresh Earth departure because
  the waypoint list, shell order and tour rules changed.
- Full-map distances use Gly/Mly/kly units; very long ETAs use scientific notation.

### Fixed

- The solar star chart now ends at the Oort cloud instead of trying to project the
  whole deep-sky catalog; probes are plotted separately in the star-position lens.
- The expedition chart no longer assigns a would-be label priority to every deep
  object, and label placement avoids overlaps at the default zoom. Major stops
  that share a ring sector are nudged apart instead of overlapping.
- The final leg is a dashed "返航" line to Stephenson 2-18, separate from the
  solid shell spiral.

## [1.7.2] - 2026-12-07

### Added

- **A ship can be retired from the hangar.** Every vessel in 我的机库 has a delete
  action with a confirmation. Owners can remove it from the shared airspace
  (`deleteShip`) or from the local practice fleet, and it leaves the leaderboard,
  the chart and the fleet list immediately. The last remaining vessel stays, so
  there is always a hull to fly.

### Fixed

- **A focused fleet now appears on the chart.** Ships were drawn from the absolute
  `positionKm` telemetry, which the host integrates against the ephemeris epoch it loaded, while
  the route came from the browser's own; on the hosted Worker the two frames differ by millions of
  kilometres, so clicking a fleet in the leaderboard framed the leg but left the ship tens of
  thousands of pixels off-screen. Positions are rebuilt from the route offsets in the chart's own
  frame, which are identical across processes.
- **Restarting a server with a saved fleet no longer fails.** The load check still required an
  identity ship per owner after accounts and ships were split apart, so the Node server threw
  "舰队缺少飞行员身份" on boot and both backends dropped every pilot profile, re-opening onboarding.

## [1.7.1] - 2026-12-07

### Fixed

- **AI refinements ignored the drawing.** Workers AI only reads reference images from
  `input_image_0`…`input_image_3` and requires each below 512×512; the Worker posted the sketch
  as `image` at 1024², so the model ran as pure text-to-image. The bench now crops the reference
  to the hull, caps the long edge at 504px, redraws it in dark ink (near-white pen on white was
  invisible), and asks for an output whose aspect ratio matches the sketch instead of a square.
  The Worker sends it as `input_image_0`. The chroma background is keyed out and the sprite is
  trimmed to the hull as transparent WebP so the painting lines up with the mesh.
- **Refinement no longer equips or launches by itself.** The result stays in the bench until the
  player presses "装配并发射" or "装配飞船"; a new "重新精绘" button regenerates a look that does
  not match.

## [1.7.0] - 2026-12-07

### Added

- **A fleet leaderboard on the main screen.** A panel beside the chart lists pilots with their
  avatar, name and ship, ranked live, and can be expanded to the full ranking.
- **Hull checks in CI.** The rasterised "closed hull" rule moved into `hull.js` and runs the
  same way in the browser, the Node server and the Worker, with `npm run test:hull` covering
  wide hulls, open arcs and 120 randomly wobbled closed shapes.

### Changed

- **Route stops sit at their live positions.** The tour uses JPL Horizons positions at the fixed
  epoch instead of hand-placed points, so the Moon's distance and the opening chart match the
  real solar system.
- **The camera presets are distinct again.** "Solar system" frames the inner planets through
  Mars, "full expedition" frames the whole route, and the chart opens on the full overview.
  Bodies now use true relative radii (the Sun capped at twice Jupiter) instead of one size.
- **The hosted Worker refines hulls with Workers AI.** FLUX.2 [klein] returns the edited hull as
  a data URL, so no bucket is needed; the free tier applies and the game falls back to the
  sketch when the token is absent.

### Fixed

- **Closed hulls near the drawing bounds were rejected.** Rounding pushed the extreme points one
  cell outside the 64-cell raster, so the flood fill leaked and wide or flat ships failed with
  "—" and could not be saved. Coordinates are now clamped into the grid.
- **Storing a ship no longer needs a refinement and no longer launches it.** "Store in hangar"
  saves the sketch immediately, cancels the pending auto-equip, and leaves the ship standing
  by; the explicit "hand-drawn" choice is honoured instead of being blocked.
- **A failed refinement no longer locks the bench.** A drawing can always be stored, and a
  failed or unavailable refinement falls back to the hand-drawn hull instead of blocking the
  launch.
- **Language switching no longer reverts live labels.** The translator tracks its own output,
  so programmatic updates survive (the sound button's `aria-label`/title now match its action),
  and "观察 <ship>" is translated.


## [1.6.0] - 2026-12-07

### Changed

- **A ship must be a closed hull.** Strokes are rasterised and flooded from the border; if no
  inside area is enclosed, the sketch is rejected. A single line or an open arc no longer counts.
- **Hull shape matters far more.** Cruise settings now spread from 32% to 132% of the standard
  ship instead of 48% to 124%, so a blunt hull and a long pointed one fly visibly different
  races. The standard ship's measured 17 km/s baseline is unchanged.
- **A flying ship can be re-hulled in place.** Swapping the design used to send the ship back to
  the start; it now keeps its position, elapsed time and permanent boost and only changes the
  design-derived performance. Works on both backends and in practice mode.
- **Refinement is started by a button, runs in the background, and equips itself.** The sketch
  and the refined look sit side by side; when refinement finishes the hull is equipped after a
  brief pause (or immediately if the bench was closed while it ran).
- **Equipping requires a refined look when a refinement service is available.** With the service
  off — the default, and the Worker — the hand-drawn hull is used instead, so the game stays
  playable.


## [1.5.0] - 2026-12-07

### Changed

- **A new pilot starts with no ship.** Accounts and ships are separate now: joining creates an
  account that carries the credential, and the first ship appears when the pilot draws one. The
  pre-made template ship is gone, so the hangar holds only what you drew.
  - Older saves are migrated: the credential that used to ride on the primary ship moves to an
    account, and every existing ship — the template included — stays as that pilot's ship.
  - Both backends implement the same model: `server.mjs` and the Durable Object.
- **GitHub Pages forwards to the live build.** A page served by a backend carries the network
  marker and stays where it is; a page on `github.io` without one redirects to
  https://orbit-ink.6z4dhmjsby.workers.dev/. `?practice=1` keeps the local practice hangar.


## [1.4.0] - 2026-12-07

### Added

- **The shared airspace runs on Cloudflare Workers.** One Worker serves the game and one
  Durable Object holds the world; `logic.js` is imported directly instead of loaded through
  `node:vm`, saves live in Durable Object storage, and the clock runs on an alarm. Physics,
  ranking, pulses, identity, profiles and the client contract are unchanged.
  - Verified against the Node server: 10 s of thrust gives 0.4903325 km and 98.07 m/s in both,
    a replayed pulse id is counted once, invalid input is rejected with 400, a token-less action
    with 401, and a live page saw its speed climb from 36.04 to 97.84 m/s on the event stream
    alone.
  - `npm run worker:dev` runs it locally with no account; `npm run worker:deploy` publishes it.
  - AI refinement is off there (no Codex CLI, no image storage yet), and `workers.dev` is
    blocked in mainland China, so the Pages copy stays the reachable entry point.


## [1.3.3] - 2026-12-07

### Fixed

- **The AI refinement hint no longer points at something unreachable.** A statically hosted copy
  used to say "join the shared airspace to use refinement" once a sketch was valid, but such a
  copy has no shared airspace and no way to reach one. It now says refinement needs the Node
  service and how to start it. When a real connection merely drops, the hint says so instead.


## [1.3.2] - 2026-12-07

### Changed

- **A new ship opens on a blank board.** The design bench no longer pre-fills the default
  template ship when you create one, including the first ship of a first visit. The board shows
  its "start drawing" hint, and clear, undo, 3D preview and AI refinement stay unavailable until
  the sketch is valid. Drawing is the point of the game, so a new ship starts with nothing on it.


## [1.3.1] - 2026-12-07

### Fixed

- **Ship labels no longer flicker in the solar-system view.** A label's slot is chosen by
  searching positions around the ship and keeping the cheapest. Candidates on opposite sides
  were often near-tied, so a ship drifting by a pixel flipped the winner every few frames —
  the label jumped about 150 px roughly seven times a second. A slot now costs extra to move
  to, so a label stays put until a genuinely better slot exists. Measured before: 22 jumps in
  215 frames, up to 153 px. After: 0 jumps, 0 px.
- Two ships created from the default design no longer end up with the same name.


## [1.3.0] - 2026-12-07

### Added

- **Demo GIF in both READMEs.** A 9.7-second capture of the real game: draw a ship on the
  design bench, it equips and launches by itself, the star field streams past, then the flight
  instruments open.
- **Social preview image** (`docs/social-preview.png`, 1280×640) and Open Graph / Twitter card
  tags on the page, so a shared link shows a card instead of a blank preview.
- A one-line star invitation under the demo link in both READMEs.


## [1.2.1] - 2026-12-07

### Fixed

- **A statically hosted page no longer shows a broken "Join shared airspace" link.** The entry
  pointed at the page's own origin on port 4173, which is not a real address, so clicking it
  failed to connect. A static copy has no shared airspace to join, so the entry is now hidden
  there. It remains on a `file://` copy, where it usefully points at a local dev server, and a
  page served by `server.mjs` reaches the airspace on its own origin.
- The port-4173 fallback probe is removed. A page served by the service reaches it on the same
  origin, and a static copy never attempts a connection at all.


## [1.2.0] - 2026-12-07

### Changed

- **English is now the default README.** `README.md` is English and `README.zh.md` is Chinese,
  both rewritten as a short landing page: live demo first, screenshots, features, quick start.
- **The repository is trimmed to what a visitor needs.** Internal process documents (handoff,
  verification records, product decisions, research, gameplay plan, visual design notes) are
  removed; `design/` becomes `docs/` and keeps the physics model, the engineering handbook, the
  AI refinement reference, the asset manifest and the screenshots.
- Repository description, homepage and topics are set so the project can be found.


## [1.1.0] - 2026-12-07

### Added

- **Bilingual interface.** Chinese and English, resolved from `?lang=`, the saved choice, then
  `navigator.language`, with a switch in the flight menu. Source strings are Chinese and double as
  lookup keys, so a missing translation falls back to Chinese instead of showing a raw key.
- **Living bodies.** Planets rotate and the Sun's photosphere flows, with a two-layer
  counter-rotating corona. Active in every 2.5D view; still when the system asks for reduced
  motion. Animated plates are capped at 168 px and re-rendered at a fixed rate, which keeps the
  main chart at native resolution and the frame rate high.
- English README, contributing guide, code of conduct, changelog, issue and pull request
  templates, and a CI workflow that runs `npm run verify`.

### Changed

- **The shared airspace is now opt-in.** `server.mjs` injects a marker into the `index.html` it
  serves, and the client only looks for a service when that marker is present. A statically hosted
  copy never probes for a service and stays in its own local practice hangar. Deployments that
  serve the static page separately from `/api/fleet/` must proxy the Node service's `index.html`
  as well.
- In the leg and close-up views, planets are drawn by the solar-chart renderer, so they get true
  sphere mapping and the shared rotation instead of a flat cached plate.

## [1.0.0] - 2026-12-07

First open-source release.

### Added

- **Pilot profile and onboarding.** A first visit requires a username and an avatar — 100
  deterministic SVG avatars, both fields randomisable — and then a first ship, before the game
  opens. Returning pilots get one skippable profile prompt. Profiles live on the server in shared
  mode and in `localStorage` in practice mode; the save format is unchanged.
- **Flight background.** While a ship flies, the star field streams opposite its heading and stars
  stretch into short streaks. Still when standing by or paused, and under reduced motion.
- **Automatic refinement and equipping.** A new ship submits one AI refinement once its sketch is
  valid and the pen rests, then equips and launches. Falls back to the hand-drawn original when
  the refinement service is off or unreachable.
- Verification scripts extracted from the engineering handbook into `scripts/`, wired to
  `npm run check`, `npm test` and `npm run verify`.

### Changed

- AI refinement is **off by default** (`ORBIT_ART_PROVIDER=off`), so a deployment never spends a
  model quota by accident. `codex` and `openai` remain available.
- `rules.js` is now generated from `logic.js` and checked byte-for-byte by `npm run check`.

[Unreleased]: https://github.com/FreemonkeyQ/orbit-ink/compare/v1.6.0...HEAD
[1.6.0]: https://github.com/FreemonkeyQ/orbit-ink/compare/v1.5.0...v1.6.0
[1.5.0]: https://github.com/FreemonkeyQ/orbit-ink/compare/v1.4.0...v1.5.0
[1.4.0]: https://github.com/FreemonkeyQ/orbit-ink/compare/v1.3.3...v1.4.0
[1.3.3]: https://github.com/FreemonkeyQ/orbit-ink/compare/v1.3.2...v1.3.3
[1.3.2]: https://github.com/FreemonkeyQ/orbit-ink/compare/v1.3.1...v1.3.2
[1.3.1]: https://github.com/FreemonkeyQ/orbit-ink/compare/v1.3.0...v1.3.1
[1.3.0]: https://github.com/FreemonkeyQ/orbit-ink/compare/v1.2.1...v1.3.0
[1.2.1]: https://github.com/FreemonkeyQ/orbit-ink/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/FreemonkeyQ/orbit-ink/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/FreemonkeyQ/orbit-ink/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/FreemonkeyQ/orbit-ink/releases/tag/v1.0.0
