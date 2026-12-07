# KINETIC: Breach

A single-player tactical FPS built for the browser, with a custom combat simulation, distinct battlegrounds, objective-based missions, and endless combat.

**Version 1.0 · 4-chapter Black Signal story · 5-weapon armory · 5 enemy roles · Endless Frontline & career scoreboard · custom keybinds & touch controls · 4 combat maps · Solo PvE**

[Live game](https://rakeshkumar0804.github.io/KINETIC/) · [Hosted game](https://kinetic-motion.chitichitirobot018.chatgpt.site) · [Quick start](#quick-start) · [Game modes](#game-modes) · [Architecture](#architecture) · [Validation](#validation)

> The repository and hosted game currently have restricted access. Supports desktop keyboard & mouse as well as touchscreen controls, and requires WebGL 2.

![KINETIC lobby with Redstone selected, four visible map cards, weapon selection, and the Play button](docs/screenshots/lobby.jpg)

*The current lobby, with Redstone selected. The large map preview is captured from the actual game scene.*

## Overview

KINETIC combines first-person movement and gunplay with readable enemy behavior, cover, field objectives, and extraction. Players can complete missions, follow the Black Signal story chapter, compete against their own survival records, or practise in dedicated training facilities.

The game runs entirely in the browser using JavaScript ES modules, Three.js, and the Web Audio API. Its simulation can also run under Node.js for automated testing. No application backend, API keys, package installation, or build step is required to run the local game.

### Core features

- **Tactical movement:** faster operator movement, a higher jump, sprinting, crouching, directional dashing, and left/right peeking with collision checks.
- **Tactical operator:** uses one cohesive tactical-soldier model rather than layering a separate skin body under jacket/jeans meshes. Retargeted lower-body clips drive walking, running, sprinting, and jumping while the upper body keeps the rifle-ready aim pose; the TPP weapon stays on a stable shoulder/torso mount instead of chasing swinging hands.
- **Four-chapter Black Signal story:** District 09 (Ch. 01 Dead Air), Dry Dock (Ch. 02 Unlisted Cargo), Redstone Quarry (Ch. 03 Dustline), and The Citadel (Ch. 04 The Signal Source), with per-chapter checkpoints, radio dialogue, and end-of-campaign credits.
- **Five-weapon armory:** the K-30, V-9, B-8, M-14, and M-60 LMG are displayed in the 3D weapon details panel; tap any weapon to select it or switch with `1–5` in a match.
- **Distinct weapon handling:** recoil, aiming, range falloff, extended magazines, visible reload animations, and a shotgun that loads individual shells.
- **Combat equipment:** medkits, smoke that blocks enemy sight, bouncing frag grenades, and resupply caches.
- **Role-based opponents:** riflemen, flankers, marksmen, armoured gunners, and Sapper grenadiers with finite ammunition, reload breaks, cover seeking, and reactions to visible grenades.
- **Replayable modes & killstreaks:** 32 authored missions (8 per map), endless Frontline survival with 3×/6×/10× killstreak rewards, a daily seeded challenge, a career scoreboard with copyable summary, and safe or live-fire training.
- **Customization & audio:** custom keybindings, FOV slider (65°–100°), save export/import, per-map ambient audio, and virtual thumbstick / touch controls for touchscreens.
- **Tactical debriefs:** campaign mission results include a graded after-action report with weapon accuracy, damage dealt, objective completion, health, and field notes.
- **Clear match setup:** all four maps, game modes, starting weapons, magazine options, difficulty, and Play are available directly from the lobby.

### Character asset credits

The visible operator is "FREE [Military Soldier] RIGGED" by BAMEN, licensed CC BY 4.0. The separate tactical-suit source by DanlyVostok is retained with attribution but is not used in the current player build. Full provenance is recorded in `dist/assets/characters/SOURCES.txt`.

## Quick start

### Requirements

| Component | Requirement |
| --- | --- |
| Browser | Desktop browser with WebGL 2 and hardware acceleration available |
| Input | Keyboard and mouse |
| Local server | Python 3 for the command below, or another static HTTP server |
| Validation | Node.js with its built-in test runner; the development environment uses Node.js 24 |
| Repository access | A GitHub account with permission to clone this private repository |

Clone the repository using your existing GitHub authentication:

```sh
git clone https://github.com/rakeshkumar0804/KINETIC.git
cd KINETIC
```

Serve the game locally:

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open **http://127.0.0.1:8000**. On Windows, use `py` instead of `python` if that is your Python launcher; on systems that expose Python as `python3`, use that command instead.

Serve `dist/` over HTTP rather than opening `index.html` as a `file://` URL. It contains the complete runtime, including the bundled Three.js files. Despite its name, `dist/` is the editable application source; there is no separate build output to generate.

### First session

1. Enter the lobby. The four-second intro can be skipped or replayed.
2. Choose a map, mode, starting weapon, magazine, and difficulty.
3. Press **Play**, then click the game view to capture the mouse.
4. Use **Esc** to pause. **Controls** in the lobby opens the field guide.

New visits default to **Endless**. The **Training** navigation opens a dedicated panel for **Target range**, **Combat academy**, and enemy-free free roam.

## Game modes

| Mode | Objective | Progress and replay |
| --- | --- | --- |
| **Endless / Frontline** | Survive on one life, hold rotating zones, collect supplies, and chain eliminations as enemy pressure increases. | No final mission or kill limit. Bank a run from the session menu or play until defeated. Personal records are saved locally. |
| **Daily Challenge** | Play Endless with a shared initial seed for the current UTC date, map, and difficulty. | Same initial zone order and squad mix for that combination. Scores remain personal browser records. |
| **Missions** | Meet the kill target, complete intel/sabotage/hold objectives, and reach extraction. | Eight missions on each combat map. Unlocks and best results are separate for each map and difficulty. Cleared missions can be replayed. |
| **Story: Black Signal** | Investigate a communications blackout in District 09, recover a recorder, defend the uplink, and extract. | Chapter 01, **Dead Air**, has four checkpoints and per-difficulty saves. The teased second chapter is not playable yet. |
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

The **Training Ground** and **Combat Academy** use separate maps. Switching a map loads a fresh page so rendering, collision, navigation, and audio reset together.

## Weapons and equipment

All four weapons are available from the start. Choose the starting weapon in the lobby or switch with **1–4** during normal combat. Each weapon retains its own magazine and reserve ammunition.

| Key | Weapon | Standard / extended capacity | Handling |
| --- | --- | --- | --- |
| **1** | **K-30** assault rifle | 30 / 40 rounds | Automatic fire for controlled medium-range engagements. |
| **2** | **V-9** submachine gun | 40 / 50 rounds | Fast automatic fire and quick handling at close range. |
| **3** | **B-8** pump shotgun | 8 / 10 shells | Eight-pellet buckshot, a 0.5-second pump cycle, and interruptible shell-by-shell reloads. |
| **4** | **M-14** marksman rifle | 12 / 20 rounds | Semi-automatic precision fire and magnified aiming. |

Medkits restore health after an uninterrupted use period. Automatic recovery restores health up to a partial cap after time out of combat. Smoke obscures sight without stopping bullets; frag blasts respect solid cover and can damage the player outside the safe range. Field caches and enemy drops replenish supplies.

## Controls

| Input | Action |
| --- | --- |
| **WASD** or **Arrow keys** | Move |
| **N** | Switch FPP / TPP |
| **Z** | Swap TPP camera shoulder |
| **Mouse** | Look |
| **Left mouse** | Fire; hold for automatic/pump fire, click each M-14 shot |
| **Right mouse, hold** | Aim down sights |
| **1–4** | Switch weapons |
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

The **0.22.1 baseline had 154 passing automated tests**. Version 0.25.0 rebuilds the playable operator's body proportions and clothing while retaining the stable weapon rig and TPP firing path. Run the checks below to validate the updated source. Coverage includes:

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
- **Desktop input:** touch controls and gamepad support are not implemented.
- **Hosted access:** repository access and access to the hosted game are separate. The hosted link is currently restricted.
- **Client delivery:** private repository access restricts the source on GitHub; a browser necessarily receives the client code needed to run the game.

## Third-party notices

Three.js is bundled in [`dist/vendor/`](dist/vendor/) with its [MIT license notice](dist/vendor/THREE-LICENSE.txt). The project does not currently include an open-source license for the original game code or assets.

### Camera perspectives

Choose **FPP** or **TPP** in Settings, or press **N** during a match. Your preference is saved across maps. TPP has been returned to the earlier camera and firing path after an experimental screen-centre aiming change caused firing-rate and frame-pacing regressions. The operator helmet now remains visible from behind, with a rear band and side straps. The TPP firing/aiming path should be retested in the browser before further camera changes. Hold right-click for closer shoulder aim; the M-14 enters its first-person scope. The hip-fire reticle tracks the actual shot impact, including nearby cover.

### Grenade feedback

Fragmentation blasts now use a larger, longer-lived fireball, a stronger primary ground shockwave, a wider fading outer pressure ring, and a fuller expanding dust plume. Dust particles use their own velocity buffer instead of reusing ember trajectories; rising smoke and a fading scorch mark persist after the flash. The fireball expands sharply and then breaks apart, so the blast reads as a flame-and-pressure event rather than a brief flash surrounded by flat grey puffs. A cached blast sound layers a sharp crack with a low impact and debris tail. Nearby exposed blasts add brief camera shake; Reduce camera motion disables it. Effects reuse four pooled blast slots and one permanent light.
