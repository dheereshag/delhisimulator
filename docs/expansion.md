# How the bigger game is put together

Read this before adding or changing a feature outside the street, the office and the scooter.

## The promise to the player

An open city and an open life. Aman arrives with a tin trunk, a rented room at the end of a lane too narrow for any car, a second-hand scooter that has to be kicked awake, and a mother who thinks he eats well. What he makes of it is up to the player: a career, a business, friends, a home, love, a farmhouse, the world. It should feel as free as the big open-world crime games, with not one crime to commit in it.

What stands in his way is not a villain but the way things work: a file that does not move until somebody has had his tea, a road that has been under repair since school, a boss who counts minutes, a landlord, a flood, an app. The jokes are about that. The heart is in the people who get through it together.

Seven lives run side by side, and each opens doors in the others:

| Life | From | To |
|---|---|---|
| Work | Office assistant who must not be late | A better company, a team, a branch, or his own business |
| Home | A room in Lane No. 9 | A flat, a house, a farmhouse he built himself |
| Wheels | A second-hand scooter | An electric one, a motorcycle, a car on instalments, something absurd |
| Body | Whatever the player made of him | Whatever he eats, lifts and sleeps |
| People | Thirteen strangers | Friends, a family that visits, and, if he likes, someone to marry |
| Papers | No passport | Stamps from five countries |
| Play | One street | A city, two villages, cricket, kites, food, festivals, photographs |

- Every ten minutes of play should contain at least three different verbs: riding, playing, talking, choosing, timing.
- An activity is movement, timing or aim. "Pick an option, skip an hour" is for paperwork only, and even paperwork should make the player do something.
- Something is always about to happen: a parcel tomorrow, a festival on Sunday, a chai batch running out, an answer from the passport office.
- High meters give bonuses. Low ones are mild drag. Setbacks (a lay-off, a refused leave, a lost suitcase) cost time or money, are announced long before they land, and always open something else. None ends the run: check `affords()` before optional spending, and never take the balance below zero.
- Every activity feeds at least two of money, skills, friendships, statistics and story.
- The first two days are gentle. First offences are warnings.

### Money he does not have

Everything big can be bought on instalments: `life/loans.ts` has the rules and the Bank app shows them. Banks lend by his salary slips and credit score. A week does the work of a month, and instalments go out on payday, right after the wages. A missed one costs a penalty, a few more bring visitors and a last notice, and then the thing itself is taken away: at least a week to redeem it, then the auction yard. The yard sells vehicles every second Saturday, so a vehicle can wait up to two weeks longer (`hammerDay`). What is left over is his, and what is missing he still owes. Use `buyOnLoan`, give the thing a key such as `car:3`, and ask `holding(state, key)` before letting him use it.

### How he looks

The player chooses his looks. Some people in the game judge skin, height or weight, and it shows as their mistake, not as his worth. The game itself never does. Kindness, honesty and turning up on time always count several times more.

### Bribes

Officials with a price are part of the comedy and of the difficulty. Whenever money is asked for under the table there are at least three ways on: pay (quick, and remembered: next time costs more), do it properly (slow, needs papers, patience or a skill), or push back (a complaint, a friend, a witness, a receipt; slower still, and satisfying). Paying never earns money, praise or friendship, and honest people exist in every office. All offices and officials are invented.

## Layers

| Layer | Where | Rule |
|---|---|---|
| Rules | `src/game/*.ts`, `src/game/life/*.ts` | Pure functions, `SimState` in and out. No Phaser, no DOM. Tested with `node --test`. |
| Systems | `src/game/systems/<name>.ts` | One feature in the world. Exports `create<Name>(world: World): System`. Talks to the scene only through `World`. |
| Minigames | `src/game/minigames/<id>.ts` | A scene extending `Minigame`. Knows nothing about rewards; the system that starts it hands them out. |
| Art | `src/game/art/**` | Code-drawn with `Pix`, 13 pixels to a metre, lit from the top left. |
| Page | `src/ui/**` | DOM with Tailwind. Phone apps live in `src/ui/apps/`. |

`DelhiScene` owns the player, the map, the clock and saving. New features do not go into it. Pieces it offers are in `systems/world.ts`; if one is missing, add it there with a one-line comment and implement it in `createWorld()`.

### Things worth knowing

- One game minute is one real second. A day starts at the 7:00 alarm. `time(before)` is called after any jump, so compare `before` with `world.state` and handle several hours or a new day in one call.
- Change state with `world.apply(state => ...)`. Combine several changes into one call; each one saves. Never keep a copy of `world.state` across frames.
- The scene is destroyed and rebuilt on a new game. Anything registered outside the scene (window, scale manager, bridge) must be removed in `destroy()`.
- The city is 2208 x 2208. Everything else (terrace, day trips, villages, offices, airport, other countries, homes) is a stage below it: see `STAGES` in `places.ts`. `OVERHEAD` and `airAt` there say what falls on him and how much of the city’s smoke he breathes. Paint a stage the first time he goes there, not while the game loads. Depth is the y of the feet; overhead things use `systems/depth.ts`.
- Work must be free when it is off screen. Skip updates for things further than about 400 px from the player, and pool what appears often.
- The camera shows about 430 x 270 world pixels. Pixels must stay square: whole-number positions for still things, no rotation of large sprites, no smoothing.
- Spots offered with E go through `world.addSpot`. Return `null` from `prompt` when there is nothing to do. A sprite that wanders off should take its spot along (`at: sprite`).
- Lines are spoken with `world.speak('...')`. Double quotes around a line hang it over the other person. Do not use ink for new features.
- Register sprites with `registerSprite(scene, key, sprite)` from `textures.ts`, in `create()`, with a prefix so keys never clash. It skips keys that exist already.
- Production builds only contain the Phaser modules listed in `build/phaser.js`. `Text`, `BitmapText`, `TileSprite`, `RenderTexture`, `Container`, filters, tweens other than plain ones and so on may be missing there although they work in development. Look before using one, and add the import if it earns its size.
- Words on screen belong to the page (toast, float, menu, minigame hud), not to Phaser text. Signs are painted with `pix.text`.

- There is one bubble. `speech.ts` decides who has it: a line stays until it can be read, an answer to a key comes at once, his thoughts wait a little, and a passer-by waits less than two seconds. Nobody repeats a remark within seven minutes. Call `world.speak` or `world.shout` and leave the rest to it.
- Toasts sit bottom right, above the phone. They are held back during minigames, scenes and cards, and shown together afterwards.
- Before starting anything new (a call, an encounter, a card), ask `othersBusy(world, who)`. A feature that takes up his time says so with `declare`. House visits, moves, dates, trips and rooms that are not part of the open city are already in there through `life/attention.ts`.
- In his first week, hunger and sleep go before every other instruction. They are the `NEEDS` in `life/quests/firstDays.ts`.

- One rule for E on every menu, card, phone page and office window: a press that began before the question was on the screen does not answer it. A question listens after 0.4 seconds without E, Enter or Space (`game/patience.ts`, and `ui/press.ts` for windows in HTML). New `<dialog>` windows under the HUD get it for free. A held key answers nothing.
- The list on the right only shows what he can do from where he is. `inReach` in `life/quests/reach.ts` filters every `world.track` while he is on a plane, abroad or on a day out.
- `offer: true` on a line of `world.track` means that nobody has said yes to it: one of these is listed at a time. `standing: true` is a state of affairs, such as slips in his file, a cold or waiting for an order. The arrow follows neither. `alone: true` clears the list of everything else and puts it beside the small map. `badge` of a phone app counts only what waits for an answer or can be lost, and `news` is a quiet dot.
- A journey silences the office in Delhi: while `onTrip(state)`, `systems/office/mail.ts` rings nobody. Calls from work abroad belong to `systems/abroad/office.ts`.
- Do not `world.teleport` him to within the radius of a spot that ends the visit. People press E through whatever was said on the way in.
- `pace(run)` in `systems/missions/kit.ts` measures changes of speed for loads that can topple. Getting on or off, and jumps, do not count.
- Whoever repeats a piece of hands-on work after it went wrong gets it a little slower (`systems/gali/handwork.ts`).
- Petrol is called what `FUELS` in `simulation.ts` says. The id `XP95` never reaches the player.
- `first: true` on a spot puts it before its neighbours: the parcel before the door, Rohit’s game before his small talk.

### Eating, rent and the office

- An ordinary office day without lunch is survivable. Losing HP slows down below 60 (`HEALTH.savesBelow`), lunch with a colleague gives 14, and the stalls near home have quick food every day.
- Rent can be paid from 14 days before it is due (`RENT.earlyDays`). `paidAhead` refuses a second payment at the gate and on the phone.
- The file at work is looked at on Saturday night and gets at most one step worse a week: a word, a letter, a plan. Wages come at the same midnight.

- Order times are easier for the first ten deliveries or rides (`learning` in `life/gig/orders.ts`).
- The lockup always has a way out without money: an evening of typing. Tea and the magistrate cost something, and a friend has to exist (`WayOut` in `lockup.ts`).

### Ordinary days

What he does every day gets shorter the longer he lives here. Before adding a daily step, count its seconds and its keys, seven times over.

- A question with the same answer every day is asked until he has answered it, and after that it is an option somewhere he looks anyway. The helmet is one: `HELMET_HABIT` in `DelhiScene`, then a line in the menu for the first kick.
- A counter stays open after a sale. `openMenu(..., { sated: true })` puts the mark on the way out, so that whoever hammers E buys one thing and not the shelf.
- Every wait that he can see coming has a way past it: `waitForWork` before nine, "Look busy" after it, "The usual" in the washroom, and one key for all of that.
- A prompt always says what E does, however often he has done it. One counter has one prompt; a second offer belongs in its menu.
- Weather, notices and remarks speak up when something changes, not every morning that it is still so. An invitation is made once, and that is saved.
- The list on the right shows whole sentences that fit beside the title (`briefly` in `life/quests/lines.ts`). Put what he has to do first, and the joke after it.
- On foot the first touch of a bull is a warning.

### Land and crops

The rules are in `life/farm/`, the work in `systems/country/`.

- Two strips can be rented from Dharampal (`LEASE`). The plot and three fields (`FOR_SALE` in `acres.ts`) can be bought, for cash or on a loan. Every field has a soil, and one paper that disagrees with the others.
- `CROPS` says for each crop when it is sown, how long it takes, how many litres it drinks a day and how wet it likes to stand. `soil.ts` keeps the water in the ground, rain included, and judges every day after midnight. Too dry and too wet both cost harvest; nothing ever dies.
- Water comes from the well by rope and bucket (`water.ts`), from the canal on the days in `TURNS`, or from a pump. `gear.ts` has the pumps, and the box that waters by itself.
- The farm has a meter of its own (`power.ts`): power at night, a bill every fourteen days, and a cut line for whoever does not pay.
- A hook on the wire is free until the officer comes (`hook.ts`). The chance grows with every night, and so does the fine. He can be paid under the table, paid properly or found not at home, and a hook can burn out the transformer for the whole village.

### Keys already taken

Arrows and WASD, E and Enter (use), F (scooter), H (horn), J (jobs), Space (rear brake), Esc, M (map), P (phone, or answer a ringing call), O and X (delivery offers), R (radio), V (camera distance), 1 to 9 (menu options). Minigames may use anything except Esc.

How much of the world is on the screen depends on the window and on the chosen distance (`src/game/view.ts`). Ask `inPicture(camera.worldView, at, margin)` before something appears or leaves, and never guess a number of pixels.

### Events on `world.scene.events`

| Event | Payload | Sent by |
|---|---|---|
| `ride:jolt` | strength 0 to 1 | pothole, kerb or speed breaker while riding |
| `ride:skid` | strength 0 to 1 | the back wheel sliding |
| `ride:crash` | strength 0 to 1 | hitting something solid or a vehicle |
| `ride:near` | none | passing a moving vehicle very closely without touching it |
| `day:festival` | festival id | the festival system, in the morning |

## Money

| Earns | Amount |
|---|---|
| Shift, by rank | about ₹350, ₹670, ₹1,230, ₹1,750, ₹2,450 and ₹3,300 a day (`PAY` in `careerState.ts`), ₹300 for a full week. Paid on Saturday at midnight |
| Delivery | `FARE` in `life/gig/orders.ts`, ₹40 for every fourth order. An evening from 18:30 to 22:00 leaves about ₹450 at first and ₹800 to a master |
| Chai stall | ₹12,000 to open, ₹240 to ₹370 a day clear, ₹500 with a second stove (₹14,000), ₹900 to ₹1,200 with everything |
| Cricket, kites, contests | ₹40 to ₹220 a win, once a day each |

| Costs | Amount |
|---|---|
| Rent for Room 11 | ₹4,500 a month, ₹100 for each late day up to ten, ₹50 more by phone |
| Food, gas, power | about ₹100 to ₹150 a day |
| Things for the room and the scooter | `ITEMS` in `life/flat.ts` |
| Down payment | a scooter 20%, a home 20% and the papers |
| Instalments | at most 40% of an average week's pay, 50% with a home |

What a life of 120 days came to when simulated with the real rules, by day:

| | Office | Deliveries only | Office, then a stall | Spends on trips and dates |
|---|---|---|---|---|
| First own scooter | 35 to 42 | 12 | 63 to 75 | 49 to 63, on instalments |
| Car on instalments | 63 to 77 | none | 91 to 98 | 98 to 119 |
| Trip abroad | 112 to 120 | 50 | 81 to 91 | 77 to 105 |
| Own home | 98 to 112 | none | 119 at the earliest | none |

The office pays less than deliveries until the second promotion. An involuntary bill never takes more than he has. A decision that costs money, or can be lost, is saved when it is made and not when it is over.

An evening of play (about five minutes) should be worth ₹200 to ₹450. Nothing may pay better per minute than deliveries done well.

## Voice

Dry, warm, first person, short. Aman jokes about systems, apps, weather and himself. Everyone else gets a name, some wit and often the last word.

- Never punch down: no jokes about caste, religion, region, accent, gender, poverty or anyone's English. Jokes near worship are about queues and overeating only. Temples, mosques and gurudwaras give no buffs.
- Romance is between adults with lives, opinions and the right to say no. It is never a prize for gifts or for finishing a task. Affection fades out at a hug or a kiss on the cheek. No harassment as comedy, no exam despair, no animal ever hurt or worth hitting.
- Invented brands only: Zaldi (delivery), Ten Minutes, Yamuna Bank, Garuda Lite (airline). No real people, parties, cases or teams.
- Other countries are places with people in them, not a list of oddities. The joke is Aman being far from home.
- About one line in five should be sincere. Mum, Guddi and the late evenings are where that lives.
- The players are everywhere in the world, so everything they read is plain English. Use words English has taken in (chai, bazaar, jungle, guru, yoga, sari, curry, naan, samosa, monsoon, rupee), people's names, aunty and uncle, and names of real places and festivals. Translate the rest: weather, not *mausam*; lane, not *gali*; "son", a name or nothing, not *beta* or *bhaiya*. This covers signs drawn into the art, shouts, songs, shop names and place names too. A dish keeps its name only when a few plain words next to it say what it is.
- Money is written ₹150,000 with `rupees()`, never in lakhs, and `EMI` is an instalment. Explain anything only India has (a PG, a gurudwara, a ration card) by what it does.
- The jokes must work for somebody who has never been to Delhi. The place comes through in what happens, how it looks and how people talk to each other, not in vocabulary.
- `language.test.ts` catches the usual words and suggests others. Ids in code may stay as they are.
- No exclamation marks in Aman's lines unless he is shouting.
- Numbers a player needs (price, minutes, HP) stand in the option itself: `Momos · ₹80 · 5 min · +8 HP`.

## Checking your work

```bash
pnpm exec tsc --noEmit
pnpm test
node scripts/preview-art.ts src/game/art/street.ts sheet.png auto car
node scripts/play.ts scenario.js output-folder
node scripts/check-phaser.ts   # after using a new part of Phaser: is it in the production build?
```

`scripts/play.ts` plays the real game in its own headless browser with an empty save. A scenario looks like this:

```js
await go(930, 1300, 19 * 60);                                         // wake up, stand here, at 7 PM
await run(`world.apply(s => ({ ...s, day: 7, balanceInr: 9000 }))`);  // any expression; scene and world are in scope
await wait(500);
await shot('khau-gali');
await key('KeyE');
await wait(300);
log(await run('scene.state.menu'));
await key('KeyD', 800);                                               // walk right for 0.8 s
```

To play what players get, with the trimmed Phaser, build into a folder of your own. `pnpm build` would overwrite `dist`. The page is blank until the scenario calls `reload()`, and `/src/...` cannot be imported there:

```bash
pnpm exec vite build --mode playtest --outDir <folder>
BUILT=<folder> node scripts/play.ts scenario.js output-folder
```

Look at the pictures. Sprites must read at a glance at game size, feet must stand on the ground, and nothing may float, flicker, overlap a wall or cover the player.
