# KINETIC: Black Signal (0.20.0)

A single-player browser FPS with four distinct maps, eight missions per map, and four weapons. Each map has its own routes, geometry, field objectives, extraction points, tactical overview, supplies, patrols and campaign progress. All maps are available from the menu.

## Play

https://kinetic-motion.chitichitirobot018.chatgpt.site

Desktop keyboard and mouse, WebGL 2. The Site preserves its private audience. This is solo PvE against bots; there is no online multiplayer. Mission unlocks and best scores are stored in the current browser, separately for each map and for Recruit, Standard, and Veteran. Existing District 09 progress keeps its original storage key. Clearing browser data removes that progress.

## Black Signal: Chapter 01 — Dead Air

A standalone, original story chapter in District 09. Enter the relay, recover the foundry recorder, defend its uplink against a finite counter-attack, then escape via the raised north dock. The ambush adds a heavy gunner and rushers; normal cover, smoke, perception, firing slots and difficulty rules apply. The uplink needs 12 cumulative uncontested seconds and every attacker cleared. Extraction needs three continuous seconds at the correct height. There is no global campaign kill target in Story.

Story has four authored checkpoints. Completing a beat saves the next checkpoint and adds limited reserve ammo/equipment; loaded magazines and health do not refill during the fight. Retry or Continue reconstructs that stage at a safe position with full health, magazines and equipment, using the chosen loadout. Checkpoints and chapter completion are stored per difficulty under `kinetic-black-signal-v1`, separately from campaign and Frontline records. If browser storage is unavailable, checkpoints remain usable for that page session. T / Esc pauses; the pause panel offers a radio transcript, retry, settings and return to lobby. Death and completion freeze the world. The ending teases Dry Dock, explicitly marked as a future chapter, not a playable second chapter.

The transmission opening runs for eleven visible seconds, only automatically on the first non-training visit. Skip / Esc / Space exits immediately; Replay opening is always available in the lobby. Audio starts only after user interaction. Original procedural music and radio cues respect the music/effects settings; dialogue is readable radio subtitles, not recorded voice acting. Reduced motion disables the opening's expanding signal sweep. The opening uses authored map layouts on a single canvas rather than loading four 3D worlds. Enemy gait now follows actual movement distance and direction, with smoother reload poses.

The lobby separates Story, endless Frontline and the 32 Operations. Loadout and magazine controls expand on demand. Selecting Story from another map opens District 09. Existing maps, operations, safe range and endless Combat Academy remain available.

Verification: `node --test tests/story.test.mjs` checks interactions, cover/elevation, the complete ambush gate, uninterrupted extraction, checkpoint serialization, death/frozen results and progress isolation. `node scripts/verify-story.mjs recruit|standard|veteran` walks, aims, fires, heals and extracts through the actual simulation without damage cheats or teleporting the player. Browser QA checks the rendered lobby, opening, mode switching, chapter launch and checkpoint controls.

## Maps

| Map | Playable area | Setting and routes |
| --- | --- | --- |
| District 09 | 96 × 112 m | Dense industrial breaches: furnace hall, relay sabotage, pump yard crossfire, service decks and a two-ramp cargo overlook |
| Dry Dock | 120 × 64 m | West-to-east waterfront: blind cargo cuts, a deep south warehouse, a long raised dry dock with a sideways west ramp and south gangway, east control office, pier and staggered crossing cover |
| Redstone | 124 × 112 m | Winding desert canyon: an asymmetric butte, a stone arch, cave station, 2.4 m crusher lookout and 5.4 m western mesa with opposite-facing ramps, survey outpost and canyon cover pockets |
| Citadel | 120 × 104 m | Highland garrison: split barracks, motor pool, three ramps onto a 3 m central fort, outer perimeter loop and a separate relay deck |

Choose a map using its layout card. Switching maps navigates to a fresh page so rendering, collision, navigation and audio reset together. The `map` URL parameter is validated against known IDs. Training is available on every map. **Explore the new foundry** is specific to District 09.

Dry Dock missions: Port entry, Quay control, Customs sweep, Gantry lockdown, Harbour secured. Redstone missions: Sandline breach, Into the cut, Crusher sweep, Deep extraction, Redstone secured. Every campaign now has eight operations, with kill targets 10, 15, 20, 25, 30, 20, 24 and 30 (174 total), and up to 4–10 active enemies. Original five-operation records remain valid and unlock operation six. The original District 09 campaign is below.

## Frontline: repeatable combat

Choose **Frontline** beside Story and Operations. District 09 defaults to Story on a fresh URL; existing explicit mode links are preserved. All four maps are available immediately. Fresh runs shuffle six authored control zones and squad mixes; Daily Challenge uses a stable UTC-date/map/difficulty seed. Daily records are personal browser records, not online leaderboards. Replays use the same initial zone order and squads; combat still responds to player choices.

One life, no final mission or kill target. Zones rotate every 75 seconds. Each uncontested second in the zone awards 10 points; holding for a cumulative 15 seconds earns a one-time 250-point reward plus two magazines of reserve ammunition per gun, one medkit, one frag and one smoke, within existing inventory limits. Range, floor height, walls and contesting enemies are checked. Bonuses do not heal or bypass reloads. Supplies at field caches replenish 30 seconds after use.

Pressure rises every 90 active simulation seconds. Initial caps are 4 / 5 / 6 for Recruit / Standard / Veteran, increasing to at most 10. Rifle, assault and long-range squad mixes vary per zone. They patrol the active objective using normal perception, sight, sound and radio logic. Firing cadence, incoming bullet damage, healing and cover rules remain unchanged. Pause, tactical map, settings and loss of focus freeze the run.

Chain eliminations within 10 seconds for ×1.5 at 3 kills, ×2 at 6 and ×3 at 10. Death ends and records the run. **T → Bank score & end run** saves a live run; a result offers a fresh run, daily retry, or map/loadout change. Scores, longest survival, kills and zones are stored separately for each map/difficulty/run type, with at most 14 daily dates. Campaign keys and scores are untouched. Drops expire after 45 seconds and are capped at 24; dead agents disappear after 3 seconds. There is no remote refill key in this mode.

## Campaign

| Mission | Area | Kill target | Maximum active enemies |
| --- | --- | ---: | ---: |
| First breach | Deployment / Cargo maze | 10 | 4 |
| Ironworks | West passage / Foundry | 15 | 5 |
| Relay blackout | Relay / Pump yard | 20 | 6 |
| Freight lockdown | East warehouse / Service deck | 25 | 7 |
| Last stand | North dock / Entire district | 30 | 8 |
| Second shift | Cargo overlook / Relay | 20 | 8 |
| Counterpush | Warehouse / Foundry | 24 | 9 |
| Last signal | Entire district | 30 | 10 |

The HUD shows the exact kill target, active enemies, field-objective progress and the current assignment. An amber world marker and distance label guide the player to the next task; the tactical map shows numbered tasks and extraction. Reinforcements enter at distant spawn points, preferring positions outside the player's sight. They have an arrival delay before moving or attacking. There is no automatic wave break after a few kills.

Move 1.5 metres from insertion to start the three-second deployment countdown. Reach the full kill target **and complete every field objective**, then stay at the green extraction point for three continuous seconds to complete the mission. The game freezes on a completion screen until **Next mission** or **Mission select / change loadout** is chosen. Each new mission begins with fresh health, ammo, two medkits, two smokes, and two frag grenades. Failure retries the current mission; earlier unlocks remain. Cleared missions can be replayed.

Later missions increase the active squad size, reaction speed, accuracy, and pressure. Rushers close quickly; marksmen join from mission three; armoured gunners from mission four. Heavy armour survives a K-30 or M-14 headshot. Overhead amber warning rings indicate an incoming attack. Each specialist has an original human model, distinct clothing and a recognisable held weapon.

Standard close-range damage is 4 HP per rifle hit, 3 for rushers, 5 for heavy gunners and 10 for marksmen. Damage no longer increases with mission number, and rifle damage falls at long range. Riflemen fire four-round bursts at 0.12-second intervals, rushers six-round SMG bursts at 0.085 seconds, heavies six rounds at 0.14 seconds, and marksmen one deliberate shot. Base burst recovery is 0.85 / 0.7 / 1.0 / 1.45 seconds for rifle / SMG / heavy / marksman, adjusted by difficulty. Magazines hold 24 / 24 / 30 / 6 rounds respectively and retain real reload breaks. Each burst is followed by a recovery window. Recovering behind cover restores 8 HP/s up to 70 after five seconds without damage; medkits still restore up to 100.

Recruit allows two simultaneous attackers, Standard three and Veteran four. New aim sequences are staggered by 0.38, 0.24 and 0.14 seconds respectively. Firing slots rotate toward agents that attacked least recently, preventing an early array entry from monopolizing a slot. The next burst is limited to the rounds actually left in the magazine. Other enemies continue moving and flanking. Aiming warnings precede attacks. Nearby squadmates share observed positions, gunfire attracts an investigation, rushers flank and wounded riflemen seek cover. Opponents remember a contact for ten seconds and cannot acquire or shoot through walls or smoke. Veteran retains higher damage, accuracy and faster reactions.

## Field objectives and extraction

All thirty-two missions have authored field tasks and a specific exit. The new final operations combine longer holds, sabotage and multi-area recoveries. Stable mission IDs and storage keys preserve existing unlocks and scores. Missions cleared on an older version remain unlocked; replaying them uses the new objectives.

- **Intel:** hold F within 2.5 m of the marked device for three seconds.
- **Sabotage:** hold F at the target for three seconds to disable it. Leaving, releasing F, firing, sprinting, jumping, reloading, healing or taking a hit interrupts progress. Walls and incorrect elevation prevent remote interaction.
- **Hold zones:** stay within a five-metre zone for 10–18 seconds. A living enemy within six metres on the same level and with a clear sightline contests the zone. Progress pauses outside the zone or while contested; accumulated hold time is retained.
- **Extraction:** available only after every field task and the full kill target. Leaving the pickup circle resets its three-second timer. Mission advancement still requires the player's explicit Next mission action.

Field tasks can be completed during combat. Finishing them alone does not bypass the kill target. Each task awards 250 points. Training does not advance objectives or write campaign progress. F prioritizes a nearby task over a nearby supply cache.

District tasks use the relay, furnace and freight interiors. Dry Dock missions collect shipping manifests, transmit from the raised dock, disable crane control and cross the port. Redstone missions follow canyon bends, recover cave archives, hold the mesa and return to base camp. The quarry's layered rock volumes share their solid bounds with navigation and bullet collision. Ramp data now supports both axes and either uphill direction; pathfinding respects the player's actual step height.

## Enemy firing pressure (0.18.0)

Enemy cadence is faster across campaigns and Combat Academy. Shorter wind-ups and recovery, longer automatic bursts, larger finite magazines, shorter initial hesitation and fair firing-slot rotation remove the long idle gaps. Damage per bullet and health recovery remain as described above; the increased pressure comes from more frequent fire and overlapping shooters. Cover, smoke, stagger and reloading still interrupt an attack.

In a deterministic 30-second, six-rifleman clear-lane test, Recruit's longest individual gap fell from 9.26 to 3.35 seconds and squad shots rose from 54 to 207. Standard and Veteran also give every exposed agent repeated firing turns. These are controlled simulation measurements, not promises for obstructed combat. Tests enforce short gaps, fair participation, the difficulty firing limits, exact remaining ammunition and genuine reload pauses.

## Endless Combat Academy (0.17.1)

**Combat Academy** is available from the training title screen and the **T** practice panel. It opens `?map=combat`, a separate 64 × 72 metre training arena called **The Yard**. Its breach house, courtyard, container flank route and reachable observation deck share authored geometry with collision and navigation.

Combat practice is now endless: there is no kill target, round break or time limit. Distant reinforcements keep replacing eliminated opponents. A count-up clock shows active session time, including preparation and respawns; it pauses with menus, the tactical map and backgrounding. It supports sessions longer than an hour and uses actual elapsed frame time, even when simulation steps are capped.

| Difficulty | Maximum active enemies | Simultaneous attackers |
| --- | ---: | ---: |
| Recruit | 6 | 2 |
| Standard | 8 | 3 |
| Veteran | 10 | 4 |

The larger squads mix riflemen, rushers, marksmen and armoured gunners. They use the campaign's damage, reaction, cover, flank, reload and grenade-response behavior. Spawn points are more than 18 metres away, prefer blocked sightlines and include an arrival delay. If no fair position is available, reinforcement waits. Enemy damage does not scale with session length.

After the opening four-second preparation, the fight continues until the player leaves. A knockout triggers a three-second respawn at staging with full health, magazines and equipment, followed by three seconds of protection. Old opponents and ordnance clear on knockout, while elapsed time, eliminations, accuracy and best streak remain. Current streak resets. All four guns, extended magazines, peeking, medkits, smoke and frags remain usable.

- **B:** refill all reserve ammunition, three medkits, two smokes and two frags; 30-second cooldown after use. Refilling does not heal the player or load a magazine. Use **R** to reload and **H** to heal.
- **F at a supply cache:** collect ammunition and equipment. Used caches become available again after 20 seconds.
- **T / Esc:** pause, resume, restart with another difficulty, or **Leave training** to see session time, eliminations, respawns, accuracy, headshots and best streak.
- **F at the marked EXIT behind the staging line:** finish the session and show the same results. Walking near it alone never ends a fight.

Exiting is the only normal session completion. Restarting or navigating away starts over; live session stats are not persisted across reloads. Campaign progress stays separate and safe target-range drills retain their existing rules.

Tests include five minutes of simulated gunfights beyond the former 15-kill cutoff, automatic replacement enemies, respawn/protection, explicit exit and frozen results, refill/cache cooldowns, expired pickups, hour-spanning clocks and every spawn/cache/ramp route. Dead agents are removed after three seconds; dropped supplies expire after 45 seconds and are capped at 24. Static arena geometry remains batched; prepared agent, weapon, smoke and explosion resources are reused. These bounds prevent unbounded session accumulation, but actual FPS depends on the device.

## Dedicated training ground (0.15.1)

**Training Ground** opens a separate 76 × 80 metre facility from any campaign menu. The four campaign maps and their free-roam modes remain available. The range has its own collision geometry, covered firing line, weapon bench, station terminals, recoil wall and grenade yard. It does not unlock missions, award campaign points or modify campaign records.

- **Precision lanes:** choose 10, 25 or 50 metres. Targets have 100 HP and use the actual campaign weapon damage, headshot rules, recoil, spread and falloff. Eliminated targets reset after 1.2 seconds. The HUD reports damage, range, target count and shot accuracy. A gridded recoil wall sits to the west of the lanes.
- **Moving targets:** three mannequins strafe within their own tracks. Steady, Regular and Quick paces change their speed.
- **Reflex drill:** a three-second countdown starts a 30-second session. One target appears at a time and stays up for 3, 2 or 1.25 seconds, according to pace. Destroy it before it drops. Each elimination gives 100 points and a headshot elimination adds 50. The result reports targets, headshots, accuracy and escaped targets. Best scores are saved per weapon and pace in the current browser, under a separate training key. Weapons cannot be switched and equipment cannot be used during the timed drill. Pausing stops the simulation timer; these are personal practice records, not online competitive scores.
- **Grenade yard:** three rings sit 15, 25 and 35 metres from the centre of the orange throw line. Actual frag explosions report distance from the closest ring centre: 100 points within 1.5 m, 60 within 3 m, 25 within 5 m. Smoke uses its normal deployment and lifetime. This is safe practice; incoming and self-blast damage are disabled only in the dedicated range.

**T** opens practice settings and **B** refills all magazines, reserves, health and equipment instantly. **F** opens a nearby station terminal. Starting a session moves the player to that station, clears old effects and ordnance, and resets its counters. Unlimited ammunition is on by default and can be turned off to practise normal magazine and shell reloads. All four weapons and the selected magazine attachment are available. The practice panel can clear bullet marks without restarting a session. Closing the panel resumes the current session; starting a different one abandons an unfinished drill without recording it.

The range reuses five target mannequins and prepares their materials before play. Target resets do not create new meshes or materials. Static range geometry is batched; ballistic and blast pools, adaptive resolution and shadow budgets are retained. Eleven new tests cover target hits and resets, finite/unlimited ammo, moving targets, countdown and scoring, safe blasts and accurate rings, station access, record validation, session cleanup and bounded render resources.

## Performance, firepower and routes (0.14.0)

Static weapon parts are merged without changing their triangles, textures or moving components. With extended magazines, the K-30 drops from 146 mesh draws to 20, the V-9 from 130 to 19, the B-8 from 123 to 22 and the M-14 from 160 to 20. The four weapons share one permanent muzzle light. Map details are batched, and two nearby light slots replace the full set of simultaneously active local lamps. Emissive lamp surfaces remain visible throughout the map.

Bullet feedback now uses six reusable render batches: two impact-mark pools, two casing pools, sparks and tracers. Shooting does not create new meshes, geometry or materials. Pools hold up to 80 marks, 36 casings, 160 sparks and 48 tracer lines. Effects expire and recycle; explosions retain their own prepared pool. Balanced shadows use a 1024 map refreshed at up to 10 Hz; High uses 2048 at 24 Hz; Performance disables shadows. Combat simulation still runs at 120 Hz independently of shadow refresh.

Adaptive resolution is enabled by default and can be disabled in Settings. It targets smoother combat by lowering only the 3D render scale after sustained slow frames, then restoring it gradually when headroom returns. The HTML HUD stays sharp. The FPS meter includes RES; background or inactive samples do not lower the scale. Rendering reductions are measured by deterministic resource tests, not a guaranteed FPS increase on every device.

Player body damage is now 36 for the K-30, 26 for the V-9, 20 per B-8 pellet (160 for eight close body hits) and 78 for the M-14. The shotgun keeps its ten-metre full-power range and strong falloff. The M-14 deals 8% extra damage against heavy armour, which still survives one headshot. Hit interruptions now vary by weapon, with a shared two-second cooldown preventing permanent stun. Enemy damage, simultaneous attackers, health recovery and medkits retain the existing balance.

District 09 adds a 2.2 m Cargo Overlook with south and east ramps, guardrails and a reachable field cache. Dry Dock adds cargo, machinery and barriers around the pier and port crossings. Redstone adds a survey outpost and staggered cover through exposed canyon approaches. Both new ramps, all caches and the three full campaigns are covered by navigation and movement checks.

## Human agents and blast performance (0.13.0)

Four original human agents replace the box-shaped opponents: terracotta Vanguard riflemen, teal Flanker SMG agents, grey Overwatch marksmen, and olive Bulwark gunners. Rounded faces, visible skin and hair, articulated arms and knees, two-handed weapon poses, distinct outfits and animated magazine handling give each role a readable silhouette. Bodies and guns share template resources across reinforcements.

Each gun has a distinct burst rhythm, accuracy, useful range and finite magazine. Riflemen and flankers can strafe while firing; marksmen and gunners plant their feet. Empty agents lower their weapon and seek reachable nearby cover, or crouch while reloading in place. Standard damage remains 4 / 3 / 10 / 5 HP for rifle / SMG / marksman / heavy, with existing difficulty multipliers, attack limits, health recovery and medkits.

Grenade blasts use a fixed pool of instanced particles, reusable flash/ring effects, and one permanent light whose intensity fades to zero. Explosions no longer change the number of scene lights, which previously could trigger material shader recompilation. Effects and agent material variants are prepared on the title screen. Local grenade escape planning uses one bounded search per reacting enemy instead of twelve separate path searches. Frag trajectory, fuse, damage and smoke controls are unchanged.

An optional FPS / frame-time display is available in Settings or with F3. Its BLAST value reports the longest rendered frame overlapping the one-second window after a detonation, including any multi-second stall; it is diagnostic feedback, not a guaranteed performance target.

## Smoke refinement (0.12.3)

G still deploys smoke immediately, with two charges and a ten-second lifetime. Aiming down now places a short drop; a nearby wall can no longer force the deployment point past its face. Downward surface checks land the smoke on actual ramps, decks and cover tops.

The cloud uses a softly feathered, animated volume with a dense centre instead of overlapping low-poly balls. A shared ellipsoid profile controls its rapid buildup, final 1.6-second fade, enemy sight, radar contacts, target feedback and inside-cloud haze. Bullets still pass through. The G equipment slot shows the newest cloud's remaining time and fading state. Reduced motion freezes internal drift; pausing freezes cloud lifetime. Frag and shotgun behaviour are unchanged.

## Equipment restoration (0.12.2)

The original equipment behaviour and appearance are restored: V throws a frag immediately with the earlier trajectory and 2.4-second fuse; G deploys smoke ahead immediately for ten seconds. Both use their original effects. The equipment selection panel, held grenade, aiming arc and extra release/toggle steps have been removed.

The B-8 pump cycle is now 0.50 seconds (previously 0.80), with a tighter aimed pattern, evenly distributed eight-pellet buckshot, less kick and faster recovery. It has an iron sight, side-shell carrier, separate pump sound and visible pump action. Shell-by-shell reloads retain completed insertions; firing interrupts a loaded reload with a 0.08-second ready delay. Standard and extended capacities remain eight and ten shells. Enemy damage, health recovery, mission progression and saved settings are unchanged.

## Tactical polish (0.11)

Redstone cover now uses deterministic faceted sandstone prisms, with the same polygon outlines in the renderer, navigation, movement and bullet impacts. World-scale UVs reduce stretched rock bands; small ground rubble and distant spires add depth. Dry Dock adds overhead warehouse framing, rack details, loading-bay hardware and worn ground patches without blocking routes.

Each gun has its own aiming speed, recoverable recoil, bloom, sprint-to-fire delay and view weight. Recoil belongs to the simulation and is displayed by the camera; mouse aim is not permanently displaced. Switching weapons clears the previous kick. The SMG raises in 0.10 s, rifle in 0.16 s, marksman in 0.22 s and shotgun in 0.18 s after sprinting. Armour hits get a blue marker. Existing reload mechanics, magazines, damage and health recovery remain intact.

Enemy grenade perception checks nearby visible frags, waits for a reaction, then seeks an escape route. It remembers the last observed position and does not see grenades through solid cover. Enemies below 45% health prioritize a short retreat over aiming/firing, with a nine-second cooldown; rushers can advance while an ally aims. Neither change increases enemy bullet damage or simultaneous firing limits.

Gun sounds have separate generated attack/body/action profiles, precomputed variants and different reflections beneath roofs. Existing directional attenuation and wall muffling remain. Sand, concrete and elevated metal surfaces use different player footstep timbres. These are synthesized sounds, not recordings.

## Combat changes

- **V throws a frag:** two per deployment, a 2.4-second fuse and a 0.75-second throw cooldown. Projectiles have visible fuse lights, gravity, wall/floor bounces and spatial bounce sounds. Blasts deal 260 damage within 2.75 metres, then fall to 12 at the 10-metre edge (zero outside) and respect solid cover. Nearby fuel barrels can chain-react. A point-blank self-blast deals 100 damage; caches replenish one frag, up to two. Grenade kills do not inflate bullet accuracy.
- **Hit response:** a hit can interrupt an enemy's aim/burst briefly (0.28–0.55 s normally, 0.10–0.25 s for a heavy, depending on weapon), with a two-second cooldown preventing continuous stagger. Armour hits have a separate sound; confirmed damage is summed per trigger pull, including shotgun pellets.
- **Target feedback:** looking directly at an unobstructed enemy shows its role and remaining health. No enemy outlines are drawn through walls. The weapon lowers while sprinting.
- **Patrol routes:** unalerted enemies move between local patrol points rather than all converging on one mission focus. Existing contact sharing, search memory, flanks, retreat, reload windows and staggered attack limits remain.
- The gentler damage and recovery from the Expeditions update are preserved. Additional difficulty comes from positioning and tasks rather than another damage increase.

## Foundry combat area

Ironworks now centres on a solid furnace that splits the hall into two lanes. South, east and north entrances connect to the surrounding district; the west ramp reaches an elevated service position and supply cache. Open roof sections, overhead beams and a hoist, furnace doors, warm furnace light, cooler service lighting and floor markings distinguish the area. The furnace and balcony share collision/navigation data with their rendered bodies. **Explore the new foundry** opens enemy-free training at its entrance without changing campaign progress.

## Weapons

All four weapons are available from the start. Pick the starting weapon in the menu or switch with 1–4 while playing. Magazines and reserve ammunition are separate; switching cancels an unfinished reload without transferring ammunition. Caches refill all reserve pools; ammo drops add one magazine's worth to each pool, within capacity.

| Key | Weapon | Standard / extended | Fire behaviour | Role |
| --- | --- | ---: | --- | --- |
| 1 | K-30 assault rifle | 30 / 40 | Automatic | Balanced medium range |
| 2 | V-9 SMG | 40 / 50 | Automatic, faster cadence | Close range, faster reload |
| 3 | B-8 pump shotgun | 8 / 10 | 0.50 s pump cycle; eight pellets | Close-range burst damage |
| 4 | M-14 marksman rifle | 12 / 20 | Semi-automatic; click each shot | Heavy precision fire, magnified ADS |

The menu offers Standard or Extended magazines for all four guns, with Extended enabled by default. The choice persists between missions and browser visits. Extended reloads take an extra 0.20s for the K-30, 0.18s for the V-9, 0.25s for the M-14. The B-8 loads shells individually: 0.30s to open, 0.45s per shell, and 0.25s to close. An empty standard tube takes 4.15s; an empty extended tube takes 5.05s. Reserve limits are unchanged; resupply uses the fitted magazine size.

All four models use beveled receivers, separate metal and polymer finishes, stocks, rails, ejection ports, moving bolts, sights, grips, and rounded gloves. Extended magazines visibly lengthen the rifle, SMG and marksman magazines; the shotgun uses a tube extension.

Weapons have distinct models, recoil, shot voices, reload timing, damage, spread and range falloff. Short repeatable recoil patterns reset between bursts; aiming and crouching reduce the kick. Impact marks use collision normals and distinguish metal from concrete; sparks and ejected brass/shells give each shot visible feedback. Fixed pools retain at most 80 marks and 36 casings, which expire automatically. Support-hand animations follow magazine removal/insertion and individual shotgun shells. Completed shells remain loaded when switching or interrupting a reload; fire interrupts the B-8 reload when a shell is available. The shotgun records one shell as one shot for accuracy; its pellets do not inflate the percentage. The M-14 does not automatically fire while the trigger is held.

## Equipment and cover

- Q/E peeking moves the camera and firing origin, exposes your head, and respects walls. Toggle is the default; hold mode is in Settings.
- Applying a medkit takes 2.6 seconds and restores up to 65 HP. Carry up to three. Firing, sprinting, jumping, switching weapons, or taking damage interrupts healing without consuming the kit.
- Five to seven marked field caches supply a medkit, two magazines' worth of reserve ammunition for every weapon, one smoke and one frag, within inventory limits. Each cache is usable once per mission. Defeated enemies alternate carried medkits and ammo packs.
- Smoke obscures a five-metre radius for ten seconds. It blocks enemy visual acquisition, while bullets still pass through.
- Orange fuel barrels explode when destroyed. Nearby players and bots take distance-based damage; solid cover blocks blasts.
- After five seconds without damage, automatic recovery restores 8 HP/s up to 70. Damage resets the timer. The health panel shows the countdown and recovery state; medkits can restore the remaining health to 100.
- The tactical map pauses combat and shows districts, enemies, supplies, decks, and ramps.
- Training / free roam includes the whole map and all four weapons without enemies.

## Controls

| Input | Action |
| --- | --- |
| WASD or arrows | Move |
| Mouse | Look |
| Left mouse | Fire; hold for rifle, SMG or pump fire, click each M-14 shot |
| Right mouse, hold | Aim down sights / magnified marksman optic |
| 1 / 2 / 3 / 4 | Switch weapon |
| R | Reload |
| Q / E | Peek left / right; press again to centre in toggle mode |
| H | Apply / cancel a medkit |
| G | Throw smoke |
| V | Throw a frag grenade; 2.4-second fuse |
| F, hold | Interact with the current intel or sabotage device |
| F, press | Resupply at a nearby field cache |
| X | Directional dash; six-second cooldown |
| Shift, hold | Sprint and centre your stance |
| Space | Jump |
| C or left Ctrl, hold | Crouch |
| M | Open / close tactical map |
| Escape | Pause / resume |
| F3 | Toggle FPS / frame time and the latest blast peak |
| T, in Training Ground | Open / close practice settings |
| B, in Training Ground | Refill ammunition and equipment instantly |
| IJKL | Alternative camera controls |

Movement works independently of pointer lock. If pointer lock is unavailable, canvas dragging and IJKL still aim. Physical codes and key values are supported; taps completed between slow frames are retained until sampled. Losing focus or hiding the tab pauses play.

## Audio and rendering

Weapon audio is generated locally from PCM: broadband impulse, low-frequency body, mechanical action, and short reflections. Weapon voices use different pitch and gain. Enemy shots, movement footsteps and reloads are panned and attenuated by position. Solid cover muffles them through a low-pass filter and reduces their volume. Enemies reload finite magazines and cannot shoot during that window; their weapon lowers during reload. Footsteps are driven by actual movement, with a metal variant on raised surfaces. Gunfire ducks the original 126 BPM instrumental. Music and effects have independent controls; audio starts on a user gesture.

The visuals use stylized procedural geometry. A cloudy evening sky, warm directional light, weathered concrete, cracked asphalt, corroded cargo, stained loading lanes and scattered rubble give the district a worn industrial setting. Wrecked trucks add solid cover. Pipe bridges, cables, rooftop machinery, a relay radio mast, refinery silhouettes and chimney smoke add depth; warm foundry lights and cold relay lights distinguish the sectors. Ambient smoke remains above combat sightlines. Reduced-motion mode freezes its movement.

Static boxes are instanced by material. Agent models share geometry and materials across reinforcements; removing a defeated agent preserves the shared resources. Three.js 0.185.1 is vendored with its MIT license. There are no runtime external assets, API keys, or CDN dependencies.

## Source and checks

Buildless HTML/CSS/ES modules in `dist/`. Serve over HTTP; file URLs cannot load the modules.

- `operations.js`: mission definitions, weapon tuning, difficulty, saved-progress validation.
- `world.js`, `world-district.js`, `world-expeditions.js`: map selection and shared geometry, zones, ramps, supplies, spawn points and expedition missions.
- `map-catalog.js`: map metadata, validated URL selection and independent save keys.
- `expedition-view.js`: port and canyon materials, structures, scenery and instancing.
- `terrain.js`, `terrain-view.js`: shared layered rock bounds and ramps in either direction/axis.
- `objectives.js`, `objective-view.js`, `objective-ui.js`: task rules, markers, grenades, assignment panel and extraction guidance.
- `engine.js`: fixed-step simulation, collision, navigation, missions, weapons, enemies, and equipment.
- `level.js`: environment rendering and batching.
- `render-budget.js`: adaptive resolution, bounded shadow refresh, opaque mesh merging and fixed local light slots.
- `world-training.js`, `training.js`, `training-view.js`, `training-ui.js`: dedicated range geometry, drills, score rules, reusable targets and practice interface.
- `environment.js`: procedural materials, sky, industrial dressing and ambient smoke.
- `weapons-view.js`: first-person models, attachment variants and reload hand animation.
- `combat-feel.js`, `ballistics-view.js`: weapon handling, recoil recovery, spatial sound rules, impact marks and casings.
- `rock-shape.js`, `rock-view.js`: shared faceted sandstone collision and merged geometry.
- `foundry.js`: furnace hall, service balcony dressing, lighting and route signs.
- `enemy-profiles.js`, `agents-view.js`: shared combat roles, human models and agent animation.
- `explosion-view.js`, `frame-meter.js`: fixed-resource blast effects and optional frame-time feedback.
- `game.js`: interface, visual effects, controls, and local progress persistence.
- `input.js`, `audio.js`: keyboard buffering and procedural sound.

```sh
npm run check
npm test
```

The automated suite covers shotgun cadence, aimed pellet patterns and reload interruption, plus input, navigation, physical cache access, all ramp directions, peeking, healing, smoke, explosions, weapons and attachments, recoil, audio signal rules, saved progress, enemy pacing, objective interaction/cancellation, contested zones, extraction gating, grenade inventory/fuse/bounces/cover and hit stagger limits. Full campaigns on all four maps must complete 174 kills, every field task and all eight extractions through normal movement, aiming, interaction and protected healing. Layout checks physically traverse every cache, ramp, task and extraction point. Rendering checks preserve weapon triangles and animation boundaries, bound ballistic resources under sustained shotgun fire, exercise resolution/shadow budgets and ensure map batching leaves effect pools intact. Source checks validate module syntax, local imports and DOM IDs. Browser QA checks the rendered interface and interactive controls separately; PCM checks do not replace human listening.
