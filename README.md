# NBS: Nine Blocks Silent

<p align="center"><img src="dist/site/media/logo.png.png" alt="NBS: Nine Blocks Silent logo" width="360"></p>

A single-player tactical FPS built for the browser, with a custom combat simulation, distinct battlegrounds, objective-based missions, and endless combat.

**Version 0.28.1 · 4-chapter Black Signal story · 6-weapon armory · 6 enemy roles · Endless Frontline & Wave Defense · custom keybinds & touch controls · 5 combat maps · Solo PvE**

**Play live:** https://rakeshkumar0804.github.io/NBS/

> ### 🆕 New: the official NBS website is live
>
> NBS now has its own website — **[rakeshkumar0804.github.io/NBS/site](https://rakeshkumar0804.github.io/NBS/site/)**. Watch real combat clips from all five battlefields, meet the six weapons, read the Black Signal story chapters, and jump straight into the game from any Play button. No download, no sign-up — the site and the game both run in your browser.

[Live game](https://rakeshkumar0804.github.io/NBS/) · [Quick start](#quick-start) · [Game modes](#game-modes) · [Architecture](#architecture) · [Validation](#validation)

> Public browser release — play directly via the live link or run locally with no build step. Best with desktop keyboard & mouse; basic touchscreen controls are included (crouch and peek are keyboard-only for now). Requires WebGL 2.

![NBS: Nine Blocks Silent lobby — Story mode, Chapter 01 on District 09](docs/screenshots/lobby.jpg)

*The NBS lobby — Story mode selected, Chapter 01 on District 09, later chapters locked until cleared.*

## Overview

NBS combines first-person movement and gunplay with readable enemy behavior, cover, field objectives, and extraction. Players can complete missions, follow the Black Signal story chapter, compete against their own survival records, or practise in dedicated training facilities.

The game runs entirely in the browser using JavaScript ES modules, Three.js, and the Web Audio API. Its simulation can also run under Node.js for automated testing. No application backend, API keys, package installation, or build step is required to run the local game.

### Core features

- **Tactical movement:** faster operator movement, a higher jump, sprinting, crouching, directional dashing, and left/right peeking with collision checks.
- **Tactical operator:** uses one cohesive tactical-soldier model rather than layering a separate skin body under jacket/jeans meshes. Retargeted lower-body clips drive walking, running, sprinting, and jumping while the upper body keeps the rifle-ready aim pose; the TPP weapon stays on a stable shoulder/torso mount instead of chasing swinging hands.
- **Four-chapter Black Signal story:** District 09 (Ch. 01 Dead Air), Dry Dock (Ch. 02 Unlisted Cargo), Redstone Quarry (Ch. 03 Dustline), and The Citadel (Ch. 04 The Signal Source), with per-chapter checkpoints, radio dialogue, a reserve wave guarding each extraction, and end-of-campaign credits. A short story-caption intro (“Nine blocks went silent… Shoot loud.”) sets up Chapter 01.
- **Six-weapon armory:** the K-30, V-9, B-8, M-14, M-60 LMG, and P-9 suppressed sidearm are displayed in the 3D weapon details panel; tap any weapon to select it or switch with `1–6` in a match.
- **Distinct weapon handling:** each weapon has its own silhouette, scale, and accent identity, plus recoil, aiming, and range falloff. Only the M-14 has a true variable scope (`1.5×–8×` zoom + `Y` clear/full optic view); the K-30, V-9, and M-60 get reflex zoom levels (`1× / 1.5× / 2×`, mouse wheel while aiming). Extended magazines, visible reload animations, a shotgun that loads individual shells, and a viewmodel that never clips into walls.
- **Combat equipment:** medkits, smoke that blocks enemy sight, bouncing frag grenades, and resupply caches.
- **Role-based opponents:** riflemen, flankers, marksmen, armoured gunners, Sapper grenadiers, and close-quarters Breachers with finite ammunition, reload breaks, cover seeking, vision cones (flanking and a suppressed P-9 genuinely help), and reactions to visible grenades.
- **Replayable modes & killstreaks:** 40 authored missions (8 per map), endless Frontline survival with 3×/6×/10× killstreak rewards, Wave Defense, a daily seeded challenge, a career scoreboard with copyable summary, and safe or live-fire training. Active zones and objectives are marked by a bright light beam and ground ring with a large on-screen prompt, so the next objective is always findable.
- **Customization & audio:** custom keybindings, FOV slider (65°–100°), save export/import, per-map ambient audio, and virtual thumbstick / touch controls for touchscreens (move, look, fire, aim, jump, sprint, dash, and equipment; crouch and peek are not on touch yet).
- **Tactical debriefs:** campaign mission results include a graded after-action report with weapon accuracy, damage dealt, objective completion, health, and field notes.
- **Clear match setup:** all five maps, game modes, starting weapons, magazine options, difficulty, and Play are available directly from the lobby.

### Character asset credits

The visible operator is "FREE [Military Soldier] RIGGED" by BAMEN, licensed CC BY 4.0. Full provenance is recorded in `dist/assets/characters/SOURCES.txt`.

## Quick start

### Requirements

| Component | Requirement |
| --- | --- |
| Browser | Desktop browser with WebGL 2 and hardware acceleration available |
| Input | Keyboard and mouse (recommended), or basic touchscreen controls without crouch/peek |
| Local server | Python 3 for the command below, or another static HTTP server |
| Validation | Node.js with its built-in test runner; the development environment uses Node.js 24 |
| Repository access | Public GitHub repository (`rakeshkumar0804/NBS`) |

Clone the repository:

```sh
git clone https://github.com/rakeshkumar0804/NBS.git
cd NBS
```

Serve the game locally:

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open **http://127.0.0.1:8000**. On Windows, use `py` instead of `python` if that is your Python launcher; on systems that expose Python as `python3`, use that command instead.

Serve `dist/` over HTTP rather than opening `index.html` as a `file://` URL. It contains the complete runtime, including the bundled Three.js files. Despite its name, `dist/` is the editable application source; there is no separate build output to generate.

### First session

1. Enter the lobby. The eight-second story intro can be skipped (skip shows during the intro) or replayed.
2. Choose a map, mode, starting weapon, magazine, and difficulty.
3. Press **Play**, then click the game view to capture the mouse.
4. Use **Esc** to pause. **Controls** in the lobby opens the field guide.

First visits default to **Story** (marked **START HERE**) so new players get the guided campaign first; the lobby then remembers the mode you pick or play. Map cards select in place without reloading — in Story the picked map is the chapter Play starts (District 09 = Ch. 01, Dry Dock = Ch. 02, Redstone = Ch. 03, Citadel = Ch. 04), later chapters stay locked until the previous chapter is cleared on any difficulty, and Substation (no story chapter) plays Endless. Play loads a newly chosen map straight into the run. Preview banners are real in-game captures of each map, rendered in the background while you browse the lobby. The **Training** navigation opens a dedicated panel for **Target range**, **Combat academy**, and enemy-free free roam.

## Game modes

| Mode | Objective | Progress and replay |
| --- | --- | --- |
| **Endless / Frontline** | Survive on one life, hold rotating zones, collect supplies, and chain eliminations as enemy pressure increases. | No final mission or kill limit. Bank a run from the session menu or play until defeated. Personal records are saved locally. |
| **Wave Defense** | Clear escalating squad waves (`6 + wave × 3` hostiles) with 5-second supply breaks (`+35 HP` and reserve ammo) between waves. | Available on all five combat maps under Frontline. |
| **Daily Challenge** | Play Endless with a shared initial seed for the current UTC date, map, and difficulty. | Same initial zone order and squad mix for that combination. Scores remain personal browser records. |
| **Missions** | Meet the kill target, complete intel/sabotage/hold objectives, and reach extraction. | Eight missions on each combat map. Unlocks and best results are separate for each map and difficulty. Cleared missions can be replayed. |
| **Story: Black Signal** | Follow the four-chapter Black Signal campaign across District 09, Dry Dock, Redstone Quarry, and The Citadel. | Four chapters with checkpoints, radio dialogue, per-difficulty saves, and end-of-campaign credits. Pick a chapter by its map in the lobby; each chapter unlocks when the previous one is cleared. |
| **Target range** | Practise precision shots, moving targets, a timed reflex drill, or grenade placement. | Separate training facility with configurable drills, unlimited-ammo options, and no incoming damage. |
| **Combat academy** | Fight armed opponents in **The Yard**, a dedicated training arena. | Endless reinforcements, automatic respawns, and an elapsed-time counter. The session ends when you choose to leave. |

**Recruit**, **Standard**, and **Veteran** adjust enemy damage, accuracy, reactions, and simultaneous attackers. Training and story progress are isolated from mission unlocks.

## Maps

Each combat map has its own authored layout, elevation, routes, supplies, objectives, and extraction points.

| Map | Playable area | Combat identity |
| --- | --- | --- |
| **District 09** | 96 × 112 m | Industrial streets, furnace interiors, relay breaches, service decks, and a cargo overlook. |
| **Dry Dock** | 120 × 64 m | A waterfront port with warehouse aisles, cargo cuts, a raised dock, and long crossing angles. |
| **Redstone** | 124 × 112 m | A desert canyon with layered rock cover, cave rooms, a stone arch, a crusher lookout, and a raised mesa. |
| **Citadel** | 120 × 104 m | A highland garrison with barracks, a motor pool, three fort approaches, and an isolated relay deck. |
| **Substation** | 104 × 96 m | A high-voltage power grid with a central 2.4 m transformer deck, twin ramps, conduit corridors, and turbine bays. |

The **Training Ground** and **Combat Academy** use separate maps. Switching a map loads a fresh page so rendering, collision, navigation, and audio reset together.

## Weapons and equipment

All six weapons are available from the start. Choose the starting weapon in the lobby or switch with **1–6** during normal combat. Each weapon retains its own magazine and reserve ammunition.

| Key | Weapon | Standard / extended capacity | Handling |
| --- | --- | --- | --- |
| **1** | **K-30** assault rifle | 30 / 40 rounds | Automatic fire for controlled medium-range engagements. |
| **2** | **V-9** submachine gun | 40 / 50 rounds | Fast automatic fire and quick handling at close range. |
| **3** | **B-8** pump shotgun | 8 / 10 shells | Eight-pellet buckshot, a 0.5-second pump cycle, and interruptible shell-by-shell reloads. |
| **4** | **M-14** marksman rifle | 12 / 20 rounds | Semi-automatic precision fire and magnified aiming. |
| **5** | **M-60** light machine gun | 60 / 90 rounds | 60-round belt box for sustained suppression across lanes. |
| **6** | **P-9** tactical sidearm | 15 / 22 rounds | Suppressed semi-automatic pistol with fast draw and quick reloads. |

Medkits restore health after an uninterrupted use period. Automatic recovery restores health up to a partial cap after time out of combat. Smoke obscures sight without stopping bullets; frag blasts respect solid cover and can damage the player outside the safe range. Field caches and enemy drops replenish supplies.

## Controls

| Input | Action |
| --- | --- |
| **WASD** or **Arrow keys** | Move |
| **N** | Switch FPP / TPP |
| **Z** | Swap TPP camera shoulder |
| **Mouse** | Look |
| **Left mouse** | Fire; hold for automatic/pump fire, click each M-14 or P-9 shot |
| **Right mouse, hold** | Aim down sights; the M-14 enters its magnified tactical scope |
| **Scroll / `+` / `-`** | While aiming: step M-14 scope magnification (`1.5×–8×`), or K-30 / V-9 / M-60 reflex zoom (`1× / 1.5× / 2×`) |
| **Y** | Toggle M-14 scope view between Full and Clear |
| **1–6** | Switch weapons |
| **R** | Reload |
| **Shift** | Sprint |
| **Space** | Jump |
| **C** or **Left Ctrl** | Crouch |
| **Q / E** | Peek left/right; toggle or hold behavior is configurable |
| **X** | Directional dash |
| **H** | Apply or cancel a medkit |
| **G / V** | Throw smoke / frag grenade |
| **F** | Use a supply cache or training terminal; hold for field objectives |
| **M** | Open or close the tactical map |
| **Esc** | Pause or resume |
| **T** | Open the Story, Endless, or training session menu where available |
| **B**, in training | Refill supplies; Combat Academy applies a cooldown |
| **F3** | Toggle FPS, frame time, render scale, and blast-frame diagnostics |

If mouse capture is unavailable, dragging on the game view or using **IJKL** provides alternative camera controls. Losing focus or hiding the tab pauses active play.

## Architecture

The project uses plain HTML, CSS, and JavaScript modules. Gameplay rules are separated from browser rendering so navigation, combat, objectives, and progression can be tested without a WebGL context.

| Layer | Main files | Responsibility |
| --- | --- | --- |
| Simulation | [`engine.js`](dist/engine.js), [`operations.js`](dist/operations.js), [`combat-feel.js`](dist/combat-feel.js) | Movement, collision, enemy behavior, weapon state, damage, difficulty, and mission progression. |
| World data | [`world.js`](dist/world.js), [`map-catalog.js`](dist/map-catalog.js), map-specific `world-*.js` modules | Map selection, shared geometry, spawn points, ramps, supply caches, and routes. |
| Game modes | [`objectives.js`](dist/objectives.js), [`story.js`](dist/story.js), [`frontline.js`](dist/frontline.js), [`training.js`](dist/training.js), [`combat-training.js`](dist/combat-training.js) | Objective rules, checkpoints, endless encounters, drills, and combat training. |
| Rendering | [`level.js`](dist/level.js), [`weapons-view.js`](dist/weapons-view.js), [`agents-view.js`](dist/agents-view.js), effect `*-view.js` modules | Procedural environments, animated weapons and opponents, smoke, impacts, and explosions. |
| Interface | [`game.js`](dist/game.js), [`lobby.js`](dist/lobby.js), [`opening.js`](dist/opening.js), mode-specific `*-ui.js` modules | Browser input, lifecycle, lobby setup, HUD, menus, and local persistence. |
| Audio | [`audio.js`](dist/audio.js) | Generated gun sounds, music, positional effects, attenuation, and cover muffling. |
| Performance | [`render-budget.js`](dist/render-budget.js), [`frame-meter.js`](dist/frame-meter.js) | Adaptive resolution, shadow scheduling, mesh batching, bounded lighting, and frame diagnostics. |
| Validation | [`tests/`](tests/), [`scripts/`](scripts/) | Simulation tests, source checks, and scripted map/story traversals. |

### Engineering decisions

**Shared world geometry.** Map data informs rendering, collision, navigation, and line-of-sight checks. This keeps visible cover, traversable ramps, and reachable objectives consistent.

**Bounded simulation steps.** The simulation divides elapsed time into steps no larger than 1/120 second. Rendering and shadow refresh have separate budgets; simulation behavior does not depend on the shadow quality setting.

**Reusable graphics resources.** Static geometry is batched, agent templates share resources, and impacts, casings, and explosions use bounded pools. Grenade effects reuse a permanent light instead of changing the scene's light count on every detonation.

**Lower rendering cost in menus.** The lobby captures the selected map once, then stops continuously rendering the hidden arena. During play, adaptive resolution adjusts the 3D render scale while the HTML interface stays sharp. High, Balanced, and Performance presets control rendering cost.

**Local audio generation.** Weapon voices and music are synthesized with the Web Audio API. Positional effects and cover muffling communicate nearby action without remote audio services or runtime asset downloads.

## Validation

Run from the repository root:

```sh
npm run check
npm test
```

No dependency installation is needed. The scripts use Node.js built-ins and the bundled Three.js files.

The current suite has **247 passing automated tests** (plus the source check). Run the checks below to validate the source. Coverage includes:

- Weapon cadence, ammunition conservation, reload interruption, recoil, and attachments.
- Enemy firing limits, finite magazines, perception, cover, and grenade reactions.
- Healing, peeking, smoke visibility, blast occlusion, and equipment consumption.
- Reachable spawns, supplies, ramps, objectives, extraction, and full campaign progression.
- Story checkpoints, training isolation, endless sessions, local records, and lobby map routing.
- Bounded render resources, resolution controls, and opening skip/replay behavior.

`npm run check` validates module syntax, relative imports, referenced interface IDs, and duplicate HTML IDs. Automated simulation checks are complemented by browser checks of rendering, navigation, controls, training launch, and the opening. Performance depends on the device; test results are not an FPS guarantee.

For focused traversal checks:

```sh
node scripts/verify-map.mjs quarry --layout-only
node scripts/verify-story.mjs standard
```

The map verifier accepts `district`, `harbor`, `quarry`, and `citadel`; omitting `--layout-only` also runs a simulated campaign. The story verifier accepts `recruit`, `standard`, or `veteran`.

## Progress, access, and current scope

- **Browser-local saves:** settings, mission unlocks, story checkpoints, and personal records use browser storage. They do not sync between devices or between local and hosted origins. Clearing site data removes them.
- **Session state:** an active Endless or Combat Academy run is not restored after a page reload. Story uses explicit saved checkpoints.
- **Single-player:** opponents are AI-controlled. Online multiplayer, matchmaking, and shared leaderboards are not implemented.
- **Input support:** desktop keyboard & mouse is the full experience. On-screen touchscreen controls cover movement, aiming, firing, and equipment, but crouch and peek are keyboard-only for now; hardware gamepads are not implemented.
- **Public release:** hosted live via GitHub Pages at [rakeshkumar0804.github.io/NBS](https://rakeshkumar0804.github.io/NBS/) and built directly from `dist/`.

## Third-party notices

Three.js is bundled in [`dist/vendor/`](dist/vendor/) with its [MIT license notice](dist/vendor/THREE-LICENSE.txt). The project does not currently include an open-source license for the original game code or assets.
