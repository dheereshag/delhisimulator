# Delhi Simulator · Phaser 4 audit

**Verdict — partially aligned.** The current game follows the open-source Phaser 4 workflow. Its core scene, loader, clock, tilemap and drawing patterns fit the documented APIs. The clearest issue affecting normal play is a Mac key-release handler that cannot fire through Phaser's key map. Other issues concern static-body indexing, renderer fallback, scene reuse and cleanup. None of these findings requires an engine rewrite.

This review covers the source at `1a30daa`, including traffic, payroll, audio, art and save changes. It records source inspection and automated checks. Browser scenarios below remain unverified in this audit.

**Navigation** — [Reference scope](#reference-scope) · [Findings](#findings) · [Feature map](#feature-map) · [Verification](#verification) · [Implementation index](phaser-inventory.md)

The index covers all 37 files under `src`, the Vite plugin, named functions and methods, declarations, tests, 106 Ink knots, 308 Tiled objects, 119 sprite keys, 21 choice icons and 21 WAV files. It includes generated sprite keys that have no standalone function declaration. Use it for source links and the tables here for behavior, dependencies and risk.

## Reference scope

| [Local reference](phaser.txt) | What it says | Repository assessment |
|---|---|---|
| [Lines 1–12](phaser.txt#L1) | Recommends starting with hosted Phaser AE. Describes CLI, accounts, packs and credits. | Current workflow is local Vite and open-source Phaser. Initial project setup history is unknown. No runtime dependency on the hosted service. |
| [Lines 14–34](phaser.txt#L14) | Markdown access, hosted tools, licensing and news | Navigation. No game-loop or architecture requirements. |
| [Lines 35–38](phaser.txt#L35) | Install the Phaser skills before writing Phaser 4 code | Present today. [Workspace permissions](../pnpm-workspace.yaml) list 33 Phaser topics. [Skill lock](../skills-lock.json) and installed guides support review. Installation order cannot be established. |
| [Lines 39–50](phaser.txt#L39) | Framework, releases, tutorials, editor, examples and community | [Dependencies](../package.json) and [lockfile](../pnpm-lock.yaml) resolve Phaser 4.3.0. The editor and example projects are optional resources. |
| [Lines 52–60](phaser.txt#L52) | Links to guides and API reference, with alternative ways to access them | Both [AGENTS.md](../AGENTS.md) and [CLAUDE.md](../CLAUDE.md) point to the file. The review below also uses the linked API, installed skills and version-matched source. |
| [Lines 61–65](phaser.txt#L61) | Optional examples and sitemap | No implementation requirement. |

The file does not prescribe individual game mechanics, loan rates, salary timing, function length, a renderer, a sound library or a frame-rate target. A feature can use Phaser correctly and still have an application bug. The findings distinguish those cases. Engine paths below are relative to the installed `node_modules/phaser/src/`.

## Local Guide review

The [71-page Guide](phaser/README.md) follows the complete Next sequence from Welcome through Utils. This pass covered the same 37 source files as the [implementation index](phaser-inventory.md). Five modules reference Phaser directly. The remaining files supply data, simulation, persistence, UI, content, art, tests and startup wiring. Their integration points are mapped below. The API reference and Editor manual are separate collections.

| Source | Guide checks | Result |
|---|---|---|
| [createGame.ts](../src/game/createGame.ts) | [Game](phaser/concepts/game.md), [manual canvas resizing](phaser/concepts/scale-manager.md#L120), [audio](phaser/concepts/audio.md) | Explicit dimensions, manual resize and zoom fit NONE. The game routes audio to Howler. AUTO makes renderer fallback relevant to finding 5. |
| [DelhiScene.ts](../src/game/DelhiScene.ts) | [Loader](phaser/concepts/loader.md#L47), [Tiled maps](phaser/concepts/tilemaps.md#L9), [camera rounding](phaser/concepts/cameras.md#L320), [particles](phaser/concepts/gameobjects/particles.md#L167), [time](phaser/concepts/time.md#L29), [tweens](phaser/concepts/tweens.md#L348) | Assets load before map construction. Camera follow explicitly enables rounding. Smog is an emitter Game Object capped at 70 particles. Scene timers and tweens own delayed work. Exceptions follow in the next two rows. |
| [Input and bodies](../src/game/DelhiScene.ts#L491) | [Named and generic releases](phaser/concepts/input.md#L817), [static synchronization](phaser/concepts/physics/arcade.md#L1838) | Findings 1 and 2. The guide explains the supported patterns. The installed key map and tree implementation establish the specific risks. |
| [Scene lifetime and visuals](../src/game/DelhiScene.ts#L196) | [Shutdown](phaser/concepts/scenes.md#L1050), [event removal](phaser/concepts/events.md#L221), [restart state](phaser/concepts/scenes.md#L1074), [tint](phaser/concepts/gameobjects/components.md#L863) | Findings 3–5. Scene timers and keyboard input have automatic cleanup. Custom scene and global subscriptions need explicit cleanup. |
| [textures.ts](../src/game/textures.ts) | [Key existence](phaser/concepts/textures.md#L82), [canvas creation](phaser/concepts/textures.md#L329) | Drawing and refresh are appropriate. Key reuse remains unresolved on a second create. |
| [signals.ts](../src/game/signals.ts) | [Graphics clearing](phaser/concepts/gameobjects/graphics.md#L220), [time](phaser/concepts/time.md) | Eight heads are allocated once. Color changes clear the previous commands before redrawing. Elapsed seconds come from scene delta. |
| [walkers.ts](../src/game/walkers.ts) | [Sprites](phaser/concepts/gameobjects/sprite.md), [display list](phaser/concepts/gameobjects/display-list.md), [components](phaser/concepts/gameobjects/components.md) | Sprite position, frame and depth use the component APIs. Route math and pedestrian behavior are game rules. |
| [UI bridge](../src/game/bridge.ts) and [HUD](../src/ui/hud.ts) | [Event ownership](phaser/concepts/events.md#L221), [scene communication](phaser/concepts/scenes/cross-scene-communication.md) | An external subscription connects the DOM and scene. Its unmount callback needs an owner under finding 4. |

No additional framework defect was established by this pass. Finding 6 concerns the game's save policy. The installed source remains decisive for version-specific behavior. A scan found no calls to removed pipeline, mask or tint-fill methods and no native interval or timeout scheduling in game source.

## Findings

### 1. Mac movement recovery cannot receive its event · current input defect

[setupInput](../src/game/DelhiScene.ts#L623) subscribes to `keyup-META` to reset stuck movement. The [KeyboardPlugin](https://phaser.io/oss/docs/api-documentation/class/input-keyboard-keyboardplugin) dispatches named releases only for codes with an entry in `input/keyboard/KeyboardPlugin.js` lines 856–863. A direct lookup in the installed `keys/KeyMap.js` returned undefined for 91, 92, 93 and 224. The fallback therefore cannot handle those releases. See also [core rule 4](../.agents/skills/phaser4-core/SKILL.md#L90).

Use the generic `Phaser.Input.Keyboard.Events.ANY_KEY_UP` and inspect the native key for Meta. Verify both Command keys by holding movement, pressing Command, releasing movement and then releasing Command. Check ordinary movement and settings shortcuts too. The missing mapping is confirmed. Frequency of stuck movement on actual hardware is unknown.

### 2. The parked scooter can leave stale spatial bounds · physics risk

[parkScooter](../src/game/DelhiScene.ts#L505) resizes a static body, then writes its position vector and calls `updateCenter()`. In `physics/arcade/StaticBody.js`, resizing reindexes the body at lines 695–722. Updating the center at 778 only changes its center. Direct vector writes skip the tree maintenance performed by the x and y setters at 1036–1065. A static-tree search can therefore miss a scooter moved outside its old bounds. The direct [player collider](../src/game/DelhiScene.ts#L491) may still work. See [Arcade guide](../.agents/skills/physics-arcade/SKILL.md#L66).

Use supported body positioning that maintains the tree and preserve the custom 20 × 5 footprint. Park at opposite ends of the street, query both positions with static overlap enabled, check walking collisions and repeat after reload.

### 3. Reusing the scene can fail on duplicate textures · latent restart defect

[create](../src/game/DelhiScene.ts#L196) always calls [registerGameTextures](../src/game/textures.ts#L12). The [TextureManager](https://phaser.io/oss/docs/api-documentation/class/textures-texturemanager) belongs to the game. In `textures/TextureManager.js` lines 268 and 660–672, a duplicate key fails the check and canvas creation returns null. The non-null assertion leaves the next context access unprotected. [New Game](../src/game/DelhiScene.ts#L650) currently reloads the entire page, so it normally avoids this path.

Register shared textures once per game or reuse existing keys. Before adding in-place restart, also reset retained object collections and recreate disposed audio. Restart the same scene twice and compare texture counts, active walkers, shadows, audio and console errors.

### 4. Cleanup is incomplete across stop, restart and replacement · lifecycle risk

The [render listener](../src/game/DelhiScene.ts#L218), [post-update listener](../src/game/DelhiScene.ts#L531) and anonymous [scale listener](../src/game/DelhiScene.ts#L600) have no matching removal in [onShutdown](../src/game/DelhiScene.ts#L1873). The scale manager outlives a stopped scene. In `scene/Systems.js`, shutdown and destruction differ. Destruction clears the emitter. Reusing the same scene can retain callbacks. The keyboard plugin does clean up its own listeners at shutdown. See [core rule 5](../.agents/skills/phaser4-core/SKILL.md#L96).

Separately, [main](../src/main.ts#L9) discards the unmount function returned by [Hud.mount](../src/ui/hud.ts#L429). [Window resize](../src/game/createGame.ts#L41) already has a destroy hook. Pair each listener with removal at its owner's lifetime boundary, keep the HUD disposer and check direct game destruction as well as scene shutdown. Verify a single resize callback, popup update and click action after repeated restarts or hot replacement.

### 5. Canvas fallback loses tint effects · visual compatibility gap

[Phaser.AUTO](../src/game/createGame.ts#L19) allows Canvas fallback. [Market art](../src/game/DelhiScene.ts#L408), [sign lights](../src/game/DelhiScene.ts#L565) and [sky color](../src/game/DelhiScene.ts#L760) call `setTint`. The installed `gameobjects/components/Tint.js` marks the API WebGL-only. See [core rule 3](../.agents/skills/phaser4-core/SKILL.md#L74). Expect reduced color cues in Canvas. No crash was established.

Compare forced Canvas and WebGL at noon and midnight. If those colors are important, use alternate painted frames or overlays for Canvas. Verify signals independently because they use Graphics fills.

### 6. Alarm time has a save gap · game persistence risk

[The ringing branch](../src/game/DelhiScene.ts#L685) advances time and publishes, then returns before ordinary autosave. [Publish](../src/game/DelhiScene.ts#L1864) saves on game over. Otherwise a reload before the next save can discard elapsed time and salary deductions. [Restore](../src/game/save.ts#L123) resumes awake. This is a checkpoint policy issue outside Phaser's API rules.

Check an unanswered alarm through 09:05 on a weekday, reload before responding and compare time and deductions. Decide whether to checkpoint the elapsed minutes while preserving the current awake-on-load policy.

## Feature map

Read each row as a trace from a player action or subsystem to its code. **Aligned** means the inspected Phaser calls match the reviewed patterns. **External** means the logic runs outside Phaser's API contract. **Review** points to a finding above. Test references are limited to the named layer. A passing calculation test does not establish that the corresponding action works through the UI.

### Engine and presentation

| Functionality | Implementation and result | Evidence or remaining check |
|---|---|---|
| Startup and load order | [HTML](../index.html) → [main](../src/main.ts) mounts the HUD, awaits storage, creates [one game](../src/game/createGame.ts) with Arcade physics and zero gravity. **Aligned**, with cleanup issue 4. | [Scene lifecycle](https://phaser.io/oss/docs/api-documentation/class/scene). Check fresh start and reload. |
| Resolution and camera | [viewSize](../src/game/createGame.ts#L8) uses integer zoom, explicit sizing, scale NONE and resize. [Camera](../src/game/DelhiScene.ts#L616) follows the player with [look-ahead](../src/game/DelhiScene.ts#L1071). **Aligned**. | [ScaleManager](https://phaser.io/oss/docs/api-documentation/class/scale-scalemanager). Check very narrow and ultrawide viewports, scrolling and popup positions. |
| Loading, zones and collisions | [preload/create](../src/game/DelhiScene.ts#L191) load Tiled JSON and tile image before [map construction](../src/game/DelhiScene.ts#L284). Static zones form walls and doors. [Map constants](../src/game/map.ts) cover spawn points, lighting and zone boundaries. **Aligned**. | Content tests check dimensions, static reachability and zones. Dynamic obstacles need playtesting. |
| Game loop | [update](../src/game/DelhiScene.ts#L237) caps frame delta at 100 ms and converts it to seconds. Incidents short-circuit normal activity. Regular menus can leave traffic running while the minute tick waits. **Aligned**. | Test a slow frame and open menus beside moving vehicles. |
| Time and pause | [Scene timers](../src/game/DelhiScene.ts#L639) drive minutes and alarm shake. [Commands](../src/game/DelhiScene.ts#L650) pause/resume the scene, mute external audio and reset keyboard capture. **Aligned**. | [Time.Clock](https://phaser.io/oss/docs/api-documentation/class/time-clock). Check no time passes during settings. |
| Input and actions | [Keys](../src/game/DelhiScene.ts#L623) include arrows/WASD, E, Space, H, Escape and numeric choices. [Targets](../src/game/DelhiScene.ts#L1331) select nearby prompts and track learned hints. [Menu](../src/game/DelhiScene.ts#L1529) dispatches selections. **Review 1**. | Check held keys, cancellation, disabled choices and keyboard focus after closing settings. |
| Pixel art and frames | [Pix](../src/game/art/pix.ts) draws sprites, [scale](../src/game/art/scale.ts) sets physical proportions, [textures](../src/game/textures.ts) uploads and refreshes canvas textures and registers numbered frames. Home, office, street, shops and people are separate sets. **Review 3**. | Content tests render sprites and check scale. Actual texture registration needs a game instance. |
| Streets and scenery | [Props](../src/game/DelhiScene.ts#L333), [painted surfaces](../src/game/art/surfaces.ts), [wires](../src/game/DelhiScene.ts#L450) and [litter](../src/game/DelhiScene.ts#L478) layer over the ground. Daily rollover scatters litter again. **Aligned**. | Check overlap near storefronts and midnight redraw. |
| Lighting and animation | [Shadows, string lights, beams, glow and smog](../src/game/DelhiScene.ts#L514), [daylight](../src/game/DelhiScene.ts#L728), [zone fades](../src/game/DelhiScene.ts#L1243) and animated props use scene objects, particles, frames and tweens. **Review 4–5**. | Simulation tests cover daylight values. Check draw order, tint, resize and shadow sync. |
| Audio | [Howler](../src/game/audio.ts) owns unlock, alarm, effects, footsteps by zone, engine and appliance loops, two horn levels, mute and disposal. Phaser sound is disabled in [config](../src/game/createGame.ts#L24). **External**, review 4. | Check first gesture, riding, running dry, dismount, settings, game over and teardown. |
| Dialogue and speech | [Vite](../vite.config.ts) compiles [Ink](../src/story/delhi.ink), [declaration](../src/story/ink.d.ts) types imports, [story](../src/game/story.ts) selects knots and [speech](../src/game/DelhiScene.ts#L1816) schedules removal. **External** content, **aligned** scene timers. | Content tests check referenced knots. Check speaker labels, cycling text and interruption. |
| HUD and settings | [Types](../src/game/types.ts) → [snapshot](../src/game/simulation.ts#L444) → [bridge](../src/game/bridge.ts) → [HUD](../src/ui/hud.ts). Includes clock dial, AQI, health, mood, balances, attendance, consequences, panel visibility, stats, loans and restart. [CSS](../src/style.css) sets width caps and viewport limits. **External**, review 4. | Verify hide/show, stats, input focus and new game in browser. |
| Popup placement | [Scene projection](../src/game/DelhiScene.ts#L1835) sends anchors to [DOM placement](../src/ui/hud.ts#L324). [Icons](../src/game/art/icons.ts) and [custody art](../src/game/art/lockup.ts) are drawn separately. **Review 4**. | Verify wake/snooze beside bed, edge clamping, small displays and HUD overlap. |

### Daily life and the economy

All money, health, inventory, scheduling and dialogue rules below are **external** application logic. Their scene integrations use Phaser's timers, input, camera or sprites where noted. Values are game settings from [config](../src/game/config.ts).

| Functionality | Execution path and current behavior | Test scope |
|---|---|---|
| State and clock | [Initial state](../src/game/simulation.ts#L98) → [minute step](../src/game/simulation.ts#L184) → [midnight](../src/game/simulation.ts#L215). One second per ordinary minute, accelerated work and explicit time skips. | Simulation and finance cover wraparound, time skips and settlement. |
| Alarm, sleep and collapse | [Bed and phone](../src/game/DelhiScene.ts#L773) trigger wake, 10-minute snooze, nap, overnight rest, collapse, fades and recovery. [Sleep rules](../src/game/simulation.ts#L239) include lost time and collapse fees. **Review 6**. | Simulation and finance cover health and missed work. Reload while ringing remains open. |
| Environment | [AQI, temperature and health](../src/game/simulation.ts#L162) depend on zone, room air, purifier, door and power. Sleep recovery and medication cap apply. | Simulation covers pollution, purifier, sleep, survival and power. |
| Home controls | [Interactions](../src/game/DelhiScene.ts#L1408) route room door, gate, light, fan, purifier, curtains and phone. [Devices](../src/game/DelhiScene.ts#L1465) update barriers, frames, lighting and sound. | Simulation covers loads and air. Verify visible and physical doors agree. |
| Electricity and rent | [Meter](../src/game/DelhiScene.ts#L1632) and [landlady](../src/game/DelhiScene.ts#L1654) route usage, payment, ₹4,500 rent every 30 days, late fees and cutoff. Rent becomes due for manual payment. | Simulation covers bills, arrears, payday and restored power. |
| Clothes and food | [Wardrobe and stove](../src/game/DelhiScene.ts#L1564) offer four outfits, gas refill, tea, noodles and dal rice. [Meals](../src/game/simulation.ts#L271) consume time and ingredients and restore health. | Simulation covers cooking. Check sprite changes and stove effects. |
| Trade | [Stock and purchases](../src/game/simulation.ts#L287) feed [shop menus](../src/game/DelhiScene.ts#L1674). General store, sabzi cart, chai stall and sweets sell different food. Salon changes mood, tailor provides formals, mobile shop offers delivery and screen repair, mechanic replaces mirrors, hospital handles treatment. Clinic bypasses ordinary hours. | Simulation and incidents cover availability, cost, restocking and repairs. Check disabled rows and stock display. |
| Office access and shifts | [Door](../src/game/DelhiScene.ts#L1318), [work desk and boss](../src/game/DelhiScene.ts#L1789), [work rules](../src/game/simulation.ts#L404). Office hours 08:00–20:00, paid hours 09:00–18:00, Sunday excluded. Work accrues ₹2/min in 15-minute ticks capped at closing. | Simulation covers wage accrual, end of shift and Sundays. |
| Absence and appraisal | [Minute step](../src/game/simulation.ts#L184) records ₹1/min against future wages for shift time asleep, detained or outside after arrival. Awake pre-arrival absence alone earns no pay and adds no such penalty. [Qualification](../src/game/simulation.ts#L412) needs arrival by 09:30, 480 minutes worked, no outside minutes and no current jail. Five qualifying days in seven add ₹700 to accrued pay. | Simulation includes the 53-minute case, naps, Sundays and the final review day. |
| Meetings and errands | [Jobs](../src/game/jobs.ts) gate one meeting and one street gig per day. Presentations require formal clothes and phone. Notes are a fallback. Crates cost health, calls need a working phone. [Offers](../src/game/DelhiScene.ts#L1768) route meeting bonuses to payroll and errands to cash. | Incidents tests check eligibility, payouts and zero cash. |
| Salary and lending | [Finance](../src/game/finance.ts) pays net earnings at the 30-day boundary, carries excess deductions, records three slips and then processes due EMIs. Three fictional lenders use a three-month average, treating missing slips as zero. [Bank UI](../src/ui/hud.ts#L177) shows offers for one 12-installment loan. | Finance covers missing months, eligibility, migration, renewal of due dates and default. No real-world rate assessment. |
| Game over | [Negative cash](../src/game/finance.ts#L23) stops simulated time. [Publish](../src/game/DelhiScene.ts#L1864) mutes, pauses and saves. New Game deletes storage then reloads. | Finance and incidents cover zero versus negative cash. Check actual pause and reload. |
| Persistence | [Save](../src/game/save.ts) uses Zod, IndexedDB via idb-keyval, v2 map relocation and v3 payroll migration to v4. [Autosave](../src/game/DelhiScene.ts#L723) handles riding and pushing positions. [Resume](../src/game/DelhiScene.ts#L222) restores incidents or prompts an engine restart. **Review 6**. | Content and finance cover round trips, old saves, invalid data and unavailable storage. Test a live browser database. |

### Streets, travel and consequences

| Functionality | Execution path and assessment | Test scope |
|---|---|---|
| Pedestrians and animals | [Map people](../src/game/DelhiScene.ts#L350) include seated, stationary and walking NPCs. [Street life](../src/game/DelhiScene.ts#L372) adds crowd routes, four crossing walkers, cows and bulls. [Walker](../src/game/walkers.ts) handles direction, frames, waiting and sidesteps. **Aligned** sprite and timer usage. | Traffic tests exercise a stand-in sprite. Check curb timing, staff visibility and path blocking in-game. |
| Walking, riding and pushing | [Movement](../src/game/DelhiScene.ts#L867) updates velocity, pose, fuel, engine and headlight. [Take/dismount](../src/game/DelhiScene.ts#L1130) changes footprint, sprite and parking location. **Review 2**. | Check confined alleys, empty tank, push to pump and dismount on both sides. |
| Starting and servicing | [Helmet and kicks](../src/game/DelhiScene.ts#L1076) use delays before engine start. [Pump](../src/game/DelhiScene.ts#L1709) requires riding or pushing. [Rules](../src/game/simulation.ts#L338) cover 5 L capacity, daily Regular and XP95 stock, blend-based torque and speed, wear, consumption and service. **Aligned** timers, **external** pricing. | Finance and simulation cover performance, stock, cost, wear and kick limits. Verify audible start and shutdown. |
| Traffic signals | [CrossingLights](../src/game/signals.ts) draws two heads per crossing and redraws on color change. [Phase math](../src/game/traffic.ts) uses 11 s green, 3 s amber, 6 s red and 5 s offsets. Walk starts are allowed at 14.8–16.5 s. [Scooter](../src/game/DelhiScene.ts#L948) applies stop limits within the road strip. **Aligned** Graphics and delta handling. | Traffic tests cover cycle, lanes and committed amber. Check rendered heads, crossing walkers and scooter together. |
| Cars, autos and hazards | [Creation](../src/game/DelhiScene.ts#L434) → [driver update](../src/game/DelhiScene.ts#L1280) handles lane obstacles, braking, acceleration, headlights and wraparound. [Potholes](../src/game/DelhiScene.ts#L1256) affect traffic. [Rider jolts](../src/game/DelhiScene.ts#L954) reduce speed, add wear, shake camera and play sound. **Aligned**. | Traffic covers queue math. Verify wraparound, repeated bumps and low frame rates. |
| Horns | [H](../src/game/DelhiScene.ts#L927) has a 0.7 s cooldown. Walkers may ignore it. [Drivers](../src/game/DelhiScene.ts#L1280) require a slow vehicle blocked by the player for 1.2 s, exclude waiting at a signal and share a 10 s cooldown. **Aligned** input polling, **external** audio. | Traffic tests cover obstacle selection and walker response. Actual horn gating and sound remain untested. |
| Helmet enforcement | [Distance trigger](../src/game/DelhiScene.ts#L921) and [police stop](../src/game/DelhiScene.ts#L1174) lead to a ₹200 bribe or ₹1,000 challan. **Aligned** scene animation. | Simulation covers enforcement thresholds and cost. Check stopping, payment and return to control. |
| Impact and injury | [Contact](../src/game/DelhiScene.ts#L977) checks bull proximity, movement across visible walkers and sudden speed loss. [Impact](../src/game/incidents.ts#L17) rolls fall, health, leg, phone and mirror damage. [Fall](../src/game/DelhiScene.ts#L1005) dismounts and animates the player. **Aligned** tweens, **external** contact thresholds. | Incidents tests start from a supplied impact kind. They cannot prove scene detection, especially at speed. |
| Dispute and custody | [Scene](../src/game/DelhiScene.ts#L1022) pauses Arcade physics during incident menus. [Resolution](../src/game/incidents.ts#L80) handles hospital bill, argument, police, fixed ₹900 bribe plus bill, jail and release. **Aligned** physics pause, **external** choices. | Incidents cover repeated argument, single billing, locked menus and saved custody. Check police entry and physics resume. |
| Jail work and recovery | [Jail day](../src/game/incidents.ts#L36) advances 24 h for rest, bags, kitchen or binding. Pay and strain differ. [Boss call](../src/game/DelhiScene.ts#L1060) depends on increased deductions. Ambulance moves the player to the clinic. Medicine, fracture care, screen and mirror purchases change future options. **External**. | Incidents cover wages, weekends, medicine, damage and recovery costs. Test the call, lockup illustration and transport visually. |

### Build and supporting files

- [Package scripts](../package.json), [pnpm lock](../pnpm-lock.yaml) and [Vite](../vite.config.ts) provide development, type checking, Ink compilation, Tailwind, production bundling and preview. [TypeScript](../tsconfig.json) checks application source in strict mode and excludes test files. Node executes test files directly.
- [Public assets](../public) are build inputs. The [generated distribution](../dist) contains HTML, bundled JS/CSS and copies of the map and sounds. Its minified code is derived output. Review source definitions in the index.
- [Git exclusions](../.gitignore), agent configuration in `.agent`, `.agents`, `.claude` and `.gemini`, skill references and [Zod notes](zod/notes.md) support development. They do not run in the player. This repository uses Vite, plain DOM and a custom bridge. No Next.js, shadcn or Zustand runtime appears in the package manifest.

## Verification

| Suite | Passing | What it establishes |
|---|---:|---|
| [Content](../src/game/content.test.ts) | 11 | Save compatibility, fallback, dialogue, sprite dimensions, map and zone checks |
| [Simulation](../src/game/simulation.test.ts) | 28 | Time, environment, home, economy, attendance, shops and scooter rules |
| [Finance](../src/game/finance.test.ts) | 8 | Settlement, slips, loans, default, migration, alarm and fuel blend |
| [Incidents](../src/game/incidents.test.ts) | 11 | Impact outcomes, disputes, custody, treatment, tasks and repairs |
| [Traffic](../src/game/traffic.test.ts) | 4 | Phase and queue calculations, obstacle selection and walker response |
| **Total** | **62** | Node tests. No Phaser renderer or browser instance is started. |

Type checking and a production build passed. The temporary output matched the existing working-tree distribution byte for byte. Vite warned about the 1,955 kB minified JavaScript chunk (533 kB gzip). No dependency or runtime change was made.

Repeat with `pnpm test`, `pnpm exec tsc --noEmit` and `pnpm exec vite build --outDir <empty-temporary-directory>`. The latter keeps the existing distribution untouched. Run `pnpm dev` for the browser checks listed above. Prioritize Command release, alarm reload, parking and scene reuse. No CPU, GPU, battery or target-device performance claim follows from these tests.
