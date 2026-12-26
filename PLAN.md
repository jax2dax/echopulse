# Plan: architecture draft and progress

*Working draft. Nothing here is final. Every design choice is a current leaning, to be tested and adjusted. See [VISION.md](VISION.md) for the intention behind the project.*

---

## Status

| | |
|---|---|
| **Phase** | **Building.** First working pipeline: the AI acts in its world (see [ARCHITECTURE.md](ARCHITECTURE.md)). |
| **Last updated** | 2026-12-26 |
| **Next step** | ⭐ **Direction first, motion v1** (see "Direction first" below): `move` (paths, relative targets, timing, easing, auto-facing), then turn around pivots, appear/disappear, shake/bob, camera, attach. Then the viewer plays runs over time with path trails, and evals use conversational questions (orca, forest, recipe). Done: memory, durations, language v2, entities/groups, verb table, `create`, ground + bottom placement, `on=` stacking, perception, eval harness (save + viewer + first word + reasoning effort). |

### Progress log

- **2026-12-26:** ⭐⭐⭐ **Course correction: direction, not object building.** The first evals asked for objects ("build a snowman", "a small house") and scored the final frozen scene. The creator pointed out this measures a mesh generator, which this project is not. The core is **directing a live explainer while answering fully** (see VISION.md, "Clarified 2026-12-26"). Rewrote the introduction (talker and director, full answers; waiting for review). Eval findings so far: gpt-5.5 at default reasoning waits **3.7–8.5 s before its first word** (silent thinking), but at **`effort: low` only 1.1–2.5 s** with similar build quality. gpt-5.4-mini is the fastest (0.7–1.5 s total); gpt-4o-mini invents unknown shapes. The floating/overlap scores give false positives (side-attached windows, petals, a door set into a wall).

- **2026-12-21 (later):** Playback clock built (queue + countdown player + on-screen subtitles): words and world in sync. Added **compound loops (routines)** to the plan, and a new section, **Scaling with model capability**: two command channels (anchored / background), higher-level commands (loops → routines → code) so intelligence has leverage, a director/worker hierarchy with parallel workers, the world (not the model) as memory, and a model eval before choosing models. Next: durations (mode B), then conversation memory + timestamps.

- **2026-12-21:** ⭐ **Decided the timing model for commands** (see "Timing: how sync works"): word-anchored by default (A), optional engine-timed durations (B), and timestamped timelines for silent life (C). Found the problem live: `[box1 spin 4] … [box1 spin 0]` fired about 0.2 s apart because commands fire at *generation* speed.
- **2026-12-20/21:** First build. Vite + R3F + TypeScript app; engine (registry, intentions, frame loop); command box; Node server with streaming; Vite proxy; stream parser (`feed`) that separates speech from commands; model adapters (fake, OpenAI) behind one `streamReply()` socket; first introduction (system prompt). **The AI now moves `box1` by itself.** Learned: models narrate instead of acting until told "only signals change the world" and shown GOOD/BAD examples.

- **2026-12-19 (later still):** Chose approach D for bodies (skeleton templates + generated shapes). Set the $0 asset budget: 3D matter comes from code generators first, plus free CC0 asset packs. Decided "sized" things (houses, etc.) are assembled from modular pieces by generators. Added the defaults rule: anything the AI doesn't specify is filled from a default pool.
- **2026-12-19 (later):** Decided the AI drives bodies directly at joint level instead of canned actions. Added spring-based motion, loops vs moments (loops include involuntary motion like breathing and flame flicker, declared by the AI itself), irregularity chosen by the AI with organic as default, a rolling buffer for continuous life, and draft input/output shapes. Deferred the details of moments layered on loops, and AI-defined triggers.
- **2026-12-19:** Defined the vision. Researched existing projects (below). Drafted the layered architecture, the inline-cue protocol idea, the timing model, and the builder contract. Open questions listed at the end.

---

## Settled so far

These came out of discussion and match the vision. They can still change.

- **The AI is a being in its world, not a tool.** It chooses its form, its actions, and whether to answer with a scene, with words, or both.
- **General-purpose, not only teaching.** You can ask for anything. Content limits are the equipped model's own limits.
- **Real 3D objects, not generated video.** Things are created, kept, moved and animated live.
- **Idle is almost free.** The AI can choose to rest (for example as a floating sphere) with a wake condition. While resting, the engine keeps it animated and **no model calls are made**. A message from you always wakes it.
- **Speed is the top engineering priority.** Token speed is outside our control, so every other stage must be as fast as possible.
- **The AI inhabits its bodies.** Someone else (a builder) can make the mesh, but the main AI drives it directly, down to individual joints. No canned "horse: sleep" actions.
- **Even involuntary motion is the AI's choice.** Breathing, flame flicker and swaying are loops the AI declares itself. The engine only keeps them running.
- **The AI chooses irregularity.** Organic variation is the default, but the AI can ask for something else.
- **Bodies: approach D.** A small set of standard skeletons, with body shapes generated per creature.
- **$0 asset budget.** No paid assets. 3D matter comes mainly from generators (code) and free CC0 packs.
- **Unspecified means default.** Anything the AI doesn't specify is filled from a default pool. Specific variants only appear when asked for.
- ⭐⭐⭐ **The engine decides nothing.** Full power from the start, fine control at every level, plain defaults; every creative decision is the AI's. The owner tunes spending and quality with **gears**. See "Core rule" below.
- ⭐⭐⭐ **A director, not a mesh generator (2026-12-26).** The AI answers fully, like any assistant, and directs its world like a live explainer video: camera, entrances, paths, transitions, timing. Choreography matters more than sculpting. Evals use conversational questions and are judged by watching the run play out over time.
- ⭐ **Commands are timed by meaning, not by the model's clock.** The model has no clock; it plans by order and meaning. During speech, commands fire when *playback* reaches them (A). Commands can carry an engine-run duration (B). Timestamped timelines are only for silent life (C).

---

## Architecture (current leaning)

```
 You (text / voice)
        │
        ▼
 ┌─────────────────────┐
 │ 1. DIRECTOR         │  The equipped model (Claude etc.) + its "education":
 │    (main model)     │  what it can do, the protocol, its personality.
 └─────────┬───────────┘  Writes ONE stream: words + inline cues.
           │ token stream
           ▼
 ┌─────────────────────┐
 │ 2. INTERPRETER      │  Parses the stream as tokens arrive.
 │    (handshake)      │  Words → voice/text.  Cast lines → Builder.
 └───┬────────────┬────┘  Cues → timeline, anchored to their words.
     │            │
     ▼            ▼
 ┌────────┐  ┌──────────────────────────┐
 │ 3.     │  │ 4. ENGINE                │
 │BUILDER │─▶│ Scene, objects, motion,  │◀── playback clock
 │(craft- │  │ camera, in-between       │    (voice / subtitle pace)
 │ ing AI)│  │ frames, placeholders     │
 └────────┘  └────────────┬─────────────┘
                          │ world state, manifests, screenshots
                          ▼
                back to the Director (its perception)
```

### 1. Director: the equipped model

- Gets an "education" covering what it can do, the protocol, and how to direct (scene, objects, motion, camera). The educational layer from the vision.
- **Personality lives here.** It's in the choices: what to show, when, from which angle, how things are described ("chunky cartoon cake" vs "realistic cake"), and what to leave out.
- Personality is a **swappable character layer** on top of a fixed set of abilities.

### 2. Interpreter: the handshake

**Key idea: one stream, cues woven into the words.** There's no separate side channel. Commands sit exactly where they belong in the sentence, and the interpreter splits them out as tokens arrive.

Illustrative syntax only. The real syntax is an open question:

```
<cast>
cake1: 3-tier birthday cake, white frosting, lit candles | can: splat
kid1: birthday kid, party hat | can: flinch, laugh, wipe_face
friend1: mischievous friend | can: grab, throw
</cast>
<set>backyard party, afternoon, balloons, string lights</set>

[cam wide] Cake-smashing actually started as a prank tradition—
[friend1 grab cake1] [cam close friend1] the idea is that the birthday person
is the center of attention, so [friend1 throw cake1 -> kid1.face 0.8s]
[cake1 splat] [kid1 laugh] getting messy is part of the celebration.
```

- **IDs** are assigned in the cast (the vision's `203: throw` idea).
- **Cast lines are sent to the Builder the moment each line closes**, not when the response ends.

### ⭐ Timing: how sync works (decided 2026-12-21)

**Three facts everything rests on:**
1. **The model is not time-aware; it's order-aware.** It has no clock and doesn't know how long its words take to say. It plans by **meaning and order**.
2. **It remembers what it did, within a reply.** Every token it writes, it can see everything it wrote before. It knows `[orca spin 5]` is in effect, so it can decide later, by meaning ("the swordfish enters the story"), to stop it. **Across replies** it only knows if we tell it (perception: `running: orca spin 5`).
3. **Generation finishes long before playback.** The model may be done writing before the person hears the middle. So the reference point is the **playback position**, not where generation is.

**Three timing modes:**

| Mode | Written as | Who keeps time | Duration comes from | Use for |
|---|---|---|---|---|
| **A. Word-anchored** (default) | `…like to [orca spin 5] spin… swordfish [orca spin 0]` | The **playback clock** | **The speech** between the two commands, however long it takes to say | Explanations: actions tied to what's being talked about |
| **B. Engine-timed duration** | `[orca jump 2 for 1.5s]` | The **engine** | The number the model chose | Short self-contained moves (jump, flick, head turn) with their own natural length |
| **C. Timestamped timeline** | `@0.0 orca swim slow` / `@2.3 orca turn left` | The **engine**, relative to batch start | The timestamps | **Silent life** (rolling buffer, alone), where there's no speech to anchor to |

**The worked example:**
```
"Orcas like to [orca spin 5] spin as much as they dive underwater,
 but when they meet the swordfish [orca spin 0] [swordfish forward 3]…"
```
- `[orca spin 5]` fires when **playback reaches** "to".
- `[orca spin 0]` and `[swordfish forward 3]` fire when **playback reaches** "swordfish".
- The orca spins for exactly as long as it takes to *say* the words in between. Nobody picks that number; it follows the story.

**How playback works (mode A):**
- `feed()` puts speech and commands into a **queue**, in order. The model can write as fast as it likes; the queue fills ahead.
- A **player** consumes the queue at speaking pace: it shows speech as subtitles (later, voice drives the clock using its word timings) and fires each command when it reaches it.
- **The engine fills in every frame between moments.**

**What the model can't do:** wake up mid-reply at "+2.3 s" to react. It already wrote the whole reply. Within a reply it **plans ahead by meaning (A)** or **hands timing to the engine (B)**. Reacting to new events means a **new call** (the interrupt path of the rolling buffer).

**Why the problem showed up:** right now commands fire at **generation** speed, so `[box1 spin 4] Isn't it mesmerizing? [box1 spin 0]` spun for about 0.2 s. The playback clock fixes that.

### Three levels of direction (the model picks per moment)

| Level | Example | Used for |
|---|---|---|
| **1. Intent verbs** | `friend1 throw cake1 -> kid1.face` | Most of the time. Fast and cheap. |
| **2. Spatial moves** | `orca1 moveTo 0,-40,20 4s ease-in` | A specific path or position it cares about. |
| **3. Raw code** | engine script | Something custom no verb covers. |

This answers "manual vs literal directing": both exist, and the Director decides which level to use. When a detail matters to it, it drops a level and takes control.

### Control model: how the AI moves things

**The Builder makes bodies, and the AI lives in them.** Once a body exists, its skeleton (joint names and ranges) is part of the manifest, and the Director drives those joints directly.

**Springs, not tweens.** A tween ("go from A to B in 2 s") snaps when a new command arrives mid-move. Instead, every joint is a spring: the AI sets where a joint *wants* to be and how softly it gets there (`~slow`, `~loose`). That means:
- commands can arrive at any moment and blend in without snapping
- chained parts like tail joints lag behind each other naturally, so motion ripples
- rough signals from the AI still look organic

The engine is the body's physics, not a second brain. It makes no choices.

**Two kinds of commands:**

| Kind | Behavior | Example |
|---|---|---|
| **Loop** | Runs until the AI changes or stops it | `candle.1-3.flame loop sway LR 5` |
| **Moment** | Happens once | `fan1 blow R 3` |

- **Loops cover "involuntary" motion** (breathing, blinking, flicker, idle sway), but the AI still sets them. It declares them once, and they cost nothing while running.
- **Cause and effect stays in the AI's head.** It blows on the candles, so it turns the flames off: `candle.1-3.flame off`. The engine doesn't simulate it.
- **Emotion shows through loops.** Switching `chest loop breathe slow` to `breathe fast` is the AI expressing a state.
- **Small, general vocabulary.** A handful of loop types (sway, breathe, swish, bob, pulse, flicker, spin, twitch) plus parameters (size, speed, frequency) work on any part of any object. The vocabulary and its rules are given in the first introduction and cached.
- **Compound loops (routines), decided 2026-12-21, build later.** A loop isn't always a simple back-and-forth. It can be a **sequence of steps repeated**, with **random timing**. Example: fish around the orca dive down, wiggle their tails left/right, launch back up, and repeat every **random 3–4 s**. Draft shape: `[fish1 loop every 3-4s: dive 2, tail wiggle 3 for 1s, rise 2]`. A routine = list of steps (each a moment, possibly with a `for Xs` duration) + a repeat interval (fixed, or a random range via `Math.random`). It builds on durations (mode B) and engine-side countdowns.
- **Irregularity is a parameter the AI controls.** The default is organic (slight natural variation, not metronome-regular), but the AI can choose otherwise.

Example: a horse sleeping in a meadow, with nobody prompting it.

```
chest loop breathe slow deep
tail loop swish lazy
ear.L loop twitch rare
eyes closed
...                          ← quiet; nothing sent
ear.R flick                  ← moment
head lift 10 ~slow           ← moment
chest loop breathe fast      ← startled; its state changes
```

### 3D matter: where things come from

**Budget: $0.** Nothing is bought. That's workable because **generators are just code**: a wall is a box with a window cut out, and a house is walls, corners, a roof and a door arranged by rules. Code costs development time, not money.

**Three sources:**

| Source | Speed | Limits | Role |
|---|---|---|---|
| **Generators (code)** | Fast | Stylized look | **Primary.** Unlimited variety, no cost. |
| **Free CC0 asset packs** | Instant | Only what exists | Polished common props; modular pieces for kits |
| **Text-to-3D** | Slow | Static, hard to rig; usually paid | Not planned for now |

**Free sources to evaluate** (stylized/low-poly, mostly CC0, which means free even commercially; check each pack's license): Kenney (large modular kits: buildings, city, nature, furniture), Quaternius (low-poly animals, characters, nature, some already rigged), Poly Haven (CC0 models, textures, sky maps), ambientCG (CC0 textures), Poly Pizza (low-poly aggregator; mixed CC0 / CC-BY). Their styles are compatible with the generated stylized look.

**Bodies, approach D:** a dozen or so standard skeletons (four-legged, two-legged, fish, bird, snake, wheeled...) with **generated** body shapes. Joint names are standardized per body type (every quadruped has `leg.FL`, `neck`, `tail.1-n`), so the AI's vocabulary works on any creature of that type. New body types fall back to jointed puppets (shapes attached at pivots).

**Sized things are assembled, not stored.** Houses, fences, roads and similar things are built by generators from modular pieces (walls, corners, doors, windows, roof parts, stairs) to exact size: `house 8x6m, 2 floors, gable roof, wood, red door`. Stretching a whole stored house would deform its doors and windows.

**Routing: what kind of thing → where it comes from**

| Kind of thing | Source | Example |
|---|---|---|
| Defined by dimensions | Generators + modular pieces | Houses, fences, roads, tables, terrain, seabed |
| Living things | Skeleton templates + generated shapes | Horse, orca, kid, dragon |
| Specific props | Library first, generated if no match | Lamp, bicycle, fan |
| Natural scatter | Generators | Grass, trees, rocks, flowers, clouds |

The Director only says **what** it wants. The interpreter routes it, and the Director doesn't need to know which source was used.

**Defaults rule.** Anything the AI doesn't specify comes from a default pool:
- **Library:** items tagged with a generic class (`home`) form the default pool for that word. Specific variants (`mansion`) are only used when asked for.
- **Generators:** unspecified parameters are randomized within a "default" range. `home` might come out 6–12 m, 1–2 floors, any roof.
- **It stays picked.** Once a default is chosen it persists in the world and isn't re-rolled, and the manifest tells the AI what it got.

**Library ingestion (done once, when an asset is added, never at runtime):**
- Convert to one format (GLB). Normalize scale (1 unit = 1 m), facing, and pivot (on the ground). Compress.
- Tag size, class, default/specific, style, and named parts (`door`, `seat`). Pre-rig anything with a skeleton.
- Write a short description per asset into a meaning-based search index, so lookups take milliseconds.
- Restyle materials where needed so everything matches.

### Continuous life: the rolling buffer

A model call can't run forever, and **new information can't be fed into a call that's already running**. So instead:

- Each call writes the **next ~30–60 s** of timestamped commands, faster than real time. The engine plays them at real speed.
- **Before the buffer runs out**, the next call starts with fresh perception, so the AI is always slightly ahead of playback.
- **Interrupts:** when something important happens (the user speaks, something appears), cut the buffer and call immediately. Reaction time equals the call's startup delay (to be measured).

### Draft shapes (not final)

**Output: what the AI sends.** One line per moment, short plain words (cryptic codes hurt reliability), no JSON (braces and quotes cost tokens). Roughly 8–15 tokens per line.

```
@0.0  neck yaw-15 pitch+5 ~slow
@0.3  ear.L back
@0.8  tail.2-5 swish L ~loose
@2.0  head lower 30 ~slow ; eyes half
```

`@time` = offset within the batch. No ID needed when moving its own body.

**Input: what comes in.** Every input token adds delay before the first output token.

- **Body map and vocabulary are sent once and cached**, so they're nearly free after the first call:
  ```
  body horse: neck(yaw±60 pitch±40) head ear.L/R(fwd side back flick)
  jaw eyes(open half closed) spine(bend) tail.1-6 leg.FL/FR/BL/BR(lift bend rest)
  ```
- **Each tick sends only what changed**, including **active loops**, so it remembers what's running:
  ```
  t=1834  you: horse, lying, meadow  mood: drowsy
  running: chest breathe slow | tail swish lazy | ear.L twitch rare
  near: fence1 3m N | creek 12m E | bird4 landed 2m W (new)
  user: away 14m
  ```
- **Screenshots only when needed.** An image is far larger than a text line.

### 3. Builder: the crafting department

- **A separate fast AI** turns cast descriptions into meshes, parts and motions, with objects built in parallel.
- **It returns a manifest**, which is the contract between the two AIs: ID, real size, named parts (`orca1.tail`, `kid1.face`), and supported actions.
- **The Director declares needed actions up front** (`can: splat`), so the Builder guarantees they exist.
- **Placeholders:** if an object isn't ready when its cue fires, a soft blob stands in and morphs into the real thing when it arrives.
- **Library and generators:** finished objects are reused. Common things (trees, water, terrain, grass, rocks, people, animals) come from fast parametric generators like `tree(pine, 6m)` with no AI call. The Builder AI only handles new things, so the world gets faster the more it's used.

### 4. Engine

- Creates and holds the 3D scene, executes motions, and computes the in-between frames.
- **Camera in shot language:** `cam wide`, `cam close kid1`, `cam follow orca1`, `cam orbit cake1`. The engine computes the real camera position from object sizes in the manifest, which handles the different scales of objects.
- **Placement by relation:** `cake1 on table1`, `friend1 left-of kid1 2m`, `seabed below orca1 4000m`. The engine turns it into coordinates, because models are bad at coordinates and good at relationships.

### Perception: how the AI knows what exists

1. **Manifests:** what the Builder actually made.
2. **World state as text:** what exists, where, what's moving, and its own current form, given to the Director each turn. Cheap.
3. **Vision:** screenshots of its own world, so it can notice problems and fix them.

**Known limit:** during a single streamed response it performs blind. It sees the result afterwards and can correct on its next turn.

### Cost model

| State | Model calls | Rough cost |
|---|---|---|
| **Resting** (sphere floating, waiting) | None | Free |
| **Light ticks** (occasional check-ins while alone) | Occasional, mostly cached | Roughly cents per hour |
| **Engaged** (talking, building scenes) | Continuous | Big scene roughly 10–20¢ on Opus 5.5; small replies much less |

| **Alive alone** (e.g. horse in a meadow, fine-grained) | Rolling buffer | Opus 5.5 roughly $1–4/hour; a cheap model like Haiku, pennies. Loops cut this a lot, since tokens are spent only on changes. |

The cost figures are estimates from current pricing, not measured. "How alive while nobody's watching" is a dial the user sets. Option for later: a cheaper model for idle check-ins and the main model when engaged. That's a trade-off against "one mind".

### Speed levers (what we control)

- Parse and dispatch while tokens stream, so nothing waits for the full response.
- Build in parallel, with a fast model as the Builder.
- Library and parametric generators for common objects.
- Placeholders to hide build time.
- The voice buffer: speech is slower than generation, which leaves free build time.
- Less thinking before the Director's first token.

---

## ⭐⭐⭐ Command language v2 (confirmed by eval, 2026-12-21)

Everything builds on this shape, so it was **tested against the real model** before building on it.

### The shape

```
[~? target verb value? key=value key=value ...]
```

| Part | Rule | Examples |
|---|---|---|
| `~` (optional) | **Background channel**: fire immediately, not anchored to words | `[~weeds1 sway amount=0.3]` |
| **target** | an id, a part path, a **group** (`@tag`), or `camera` / `scene` / `self` | `cake1`, `tower1.top`, `@food`, `camera` |
| **verb** | what to do, lowercase | `create`, `move`, `paint`, `spin`, `explode` |
| **value** (optional) | **at most ONE** unlabeled value, the verb's obvious one, right after the verb | `create box`, `spin 4` |
| **key=value** | everything else is **labeled**, **any order**, no spaces around `=` | `at=0,1,0 over=2s color=pink` |

**Value forms:** number `4`, `-2.5` · vector/list with commas, no spaces `0,1,0`, `food,party` · time `2s`, `500ms` (a **bare number = seconds**) · angles in **degrees** (the engine converts) · color `pink` or `#ffd700` · **random range** `3..4` · text with spaces in quotes `name="birthday party"`.

**Reserved characters:** `[` `]` never inside a command. `{` `}` `;` reserved for routines (compound loops). Fenced code blocks reserved for the code level.

**Why `key=value` (not `at 0 1 0`):** each token says by itself whether it's a label (`=`) or the one unlabeled value, so the parser needs **no list of known keys**. New verbs and keys never require parser changes. Values that look like words can't be mistaken for keys. Bad shapes are rejected with a clear reason (two unlabeled values, duplicate key, unbalanced quotes), and those reasons go back to the AI as feedback.

**The pipeline:** text → `parseCommand` (checks **shape**, produces a `Command`) → `execute(command, by)` in the engine (each verb checks its own **meaning**). The `Command` type is the contract between departments:
```ts
type Command = { background: boolean; target: string; verb: string; main?: string; options: Record<string, string> };
```

### Eval results (gpt-4o-mini, the smallest current model, 7 scene prompts)

- **Run 1:** 17/18 parsed. The 1 failure was **an inconsistent spec** (my camera line had no verb, and the model copied it exactly).
- **Run 2:** 46/47 (98%). The 1 failure was **a parser bug** (quoted text after `key=`), now fixed.
- The model used **background `~`, random ranges (`over=2..4s`), relative moves (`nudge by=0,2,0`), groups (`@food`) and the camera** correctly without extra coaching.
- Spec cost about 520 input tokens per request (cacheable later).

**Lessons:** (1) the model follows the spec exactly, so **the spec must be perfectly consistent**. (2) **Missing verbs cause improvisation**: with no text verb it wrote `paint to="Welcome Home"`, and with no orbit it wrote `camera rotate to=0,0,360`. Vocabulary gaps should be filled, and unknown verbs reported back.

### Decisions the eval forced

1. **Units optional:** `over=2` = 2 seconds; sizes accept a single number (`size=0.2`) or a vector.
2. **Batch creation + group variation = leverage.** "A forest where each tree sways differently" took **19 commands / 480 output tokens** (9 creates + 9 sways). It should take **two**:
   ```
   [tree create cylinder count=9 spread=grid area=6,6 size=0.2,1..1.5,0.2 color=brown tags=tree]
   [~@tree sway amount=0.2..0.4 speed=0.9..1.2]
   ```
   `count=` creates numbered ids (`tree1…tree9`) with the tag. A **random range on a group gives each member its own value**, so "each a little different" comes for free.
3. **Vocabulary to add early:** `text` (signs, labels), `orbit` (camera circling), `count=`/`spread=` on create.
4. **Acting on things that don't exist** (run 2 exploded a building it never created) → the engine rejects and **reports back**, so the feedback loop matters.

## ⭐⭐⭐ Core rule: the engine decides nothing (decided 2026-12-21)

**The engine is physics, body and instruments. The AI makes every decision.** If the engine directed, the AI would be a remote control again.

- **Film director:** every director gets the same physics; the films differ because of the **decisions**.
- **Piano:** the same full-quality piano for a beginner and a concert pianist. It never picks notes. The music comes from the player, and a beginner-only piano would cap the pianist.

| Engine (laws, body, instruments) | AI (every decision) |
|---|---|
| Gravity, pushes, bounces, collisions | **Whether** something happens at all |
| Draws whatever exists, as fast as the computer allows | **What** exists; **where, when, how strong, which direction** |
| Applies one rule to every piece, every frame | **Which** parts break, which stay; look, mood, style |
| **Never adds anything nobody asked for** | Camera, slow motion, timing, story, **why** |

**Rules:**
1. **Full power from the start.** The engine is never the limit on a good director.
2. **Fine control at every level.** Coarse (`[building1 explode force 8]`) *and* fine (`[tower1.floor2 crack west]`, `[tower1 lean west 5 for 2s]`, `[camera slowmo 0.3]`, `[tower1.top break off]`, code). Weak models use it coarsely; strong models go as fine as they want. **Switching models changes who decides, not how much power there is.**
3. **Physics is calculation, not direction.** Where a brick lands = one rule applied to every brick every frame (push away from center ÷ distance², gravity `speed.y −= 9.8 × dt`, move `position += speed × dt`, bounce, settle), the same pattern as the spin loop. A physics library (Rapier, free) handles collisions.
4. **Plain defaults.** Unspecified details get plain defaults (the defaults rule), so a simple `[cake on a table]` gives a plain cake on a plain table. Richness comes only from what the model specifies.

### ⭐ Gears: the owner's dials (to build later)

The owner (not the AI, not the engine) gets **gears** to control **spending** and **fine-tune the outcome**. Gears set limits and quality; they never make creative decisions.

| Gear (examples) | Controls |
|---|---|
| **Model per role** (director / workers) | Intelligence vs cost vs speed |
| **Token / cost budget** per reply, per hour, while idle | Spending (incl. the "alive while alone" dial) |
| **Detail level**: max particles, max physics bodies, effect quality | Outcome richness vs computer load (keep 60 fps) |
| **Worker count** (parallel builders/animators) | How much detail can be produced at once |
| **Report / history size** | Input tokens per request (memory vs cost) |
| **Playback speed** | How fast speech (and anchored commands) play |

The AI should be **told** its current gears (e.g. "detail budget: medium"), so it directs within them instead of being silently cut off.

## ⭐ Scaling with model capability (decided 2026-12-21)

**Goal:** a stronger model must produce a **richer world** (more detail, better scenes, whole cities, varied duels), not just nicer words. The architecture has to give extra capability somewhere to go.

### What differs between models, and what it buys

| Dimension | What it buys in the world |
|---|---|
| **Output speed** (tokens/s) | More commands per second of speech: gills, eyes, weeds *while* it talks |
| **Time to first token** | How fast the world reacts when the user speaks |
| **Reasoning** | Sensible varied duels, cities that make sense, consistent stories, spatial sense |
| **Format reliability** | Fewer broken commands; acts instead of narrating (seen: a small model narrated) |
| **Long-context tracking** | Keeps hundreds of objects straight; doesn't invent IDs |
| **Vision** | Sees its own world (screenshots) and judges quality |
| **Cost** | How alive it can afford to be |

**Bigger usually means smarter but slower.** Speed, reasoning and reliability don't come together, so each part of the system gets the model that fits its job.

### Five design rules

1. **Use the speed headroom.** Speech uses ~4 tokens/s; models write many times faster (measure). The surplus becomes world detail.
2. **Two command channels.**
   - **Anchored:** tied to words; goes through the playback queue (`[orca dive 60]` on "dive deep").
   - **Background:** not tied to any word (weeds, gills, eyes, ambient fish); goes **straight to the engine** when written.
   Syntax for marking background commands is open.
3. **Higher-level commands give intelligence leverage.** Speed = more detail per second; **intelligence = more world per token.** The protocol must offer higher levels so a smart model can use them:
   `moment → loop → routine (compound loop, random timing) → code (a generator: a city street, a duel choreography)`.
   Duels and cities are **not** pre-made loops. They come from the model's live directing (each move a fresh command) and from generators it writes.
4. **Hierarchy with parallel workers.**
   ```
   DIRECTOR  (strongest model)   story, staging, decisions, consistency
       ▼
   WORKERS   (fast, cheap, several in PARALLEL)   fish routines, duel moves, city blocks, detail
       ▼
   ENGINE    (code)   executes everything, every frame
   ```
   Capacity grows by adding workers, not only by one model writing faster. (Extends the Director/Builder split.)
5. **The world is the memory, not the model.** The registry is the truth: unknown IDs are rejected **and reported back**. Perception summarizes the world each turn. Later, the AI can **query** its world ("what's near the orca?") instead of recalling. A weaker model **degrades gracefully** (less detail, rejected commands) instead of corrupting the world.

### What a weaker model looks like

- **Slow:** the player finds the queue empty, so speech stalls between sentences.
- **Unreliable:** rejected commands, narrating instead of acting.
- **Loses track:** non-existent IDs, forgets what's running (the engine catches it).
- **Weak reasoning:** repetitive duels, nonsensical layouts.

### Choosing models: measure (an eval)

Same prompts to each candidate, scoring: **time to first token, output tokens/s, % valid commands, acts vs narrates, cost per reply.** Choose per role (director vs worker) from the numbers.

---

## ⭐⭐⭐ Direction first (decided 2026-12-26)

### The layers of directing a thing (the AI controls all of them)

A "swim" clip alone is not direction: it only answers *how the body wiggles*. Direction is everything around it.

| Layer | Question it answers | Recipe example |
|---|---|---|
| **Where** (path) | from where, to where, through which points, in what arc | the macaroni box rises out of the cabinet and arcs to above the pan |
| **When and how fast** | start moment, duration, easing | slow lift, quick swoop, soft stop |
| **Facing** | front along the path, toward a target, or fixed | the box tilts toward the pan to "pour" |
| **Relative to what** | positions described by other things, not raw numbers | "above pot1", "in front of the viewer" |
| **Pivot** | the point it turns around | the cabinet door swings on its hinge, not its center |
| **Attachment** | moves together with something | a box held in a "hand" |
| **Body motion** | how the thing itself moves while traveling (clip, wave, wobble) | pan shake, orca tail wave |
| **Transitions** | how things enter and leave | poof, grow, fade, sweep |
| **Camera** | what the viewer sees, from where, how it moves | push in on the pan, pull back to the kitchen |

**Design rule (the `on=` lesson applied to motion):** the AI states **intent as relationships** (above, toward, around, along, on its hinge), and **the engine does all the geometry**. The evals showed models choose well but get raw spatial math wrong.

### Motion v1 (build order)

1. **move**: to a point or a thing (with an offset like "above"), through waypoints, with duration and easing; the engine smooths waypoints into a curve, and the front faces along the path
2. **turn**: around a pivot (hinge, corner, center)
3. **appear / disappear**: poof, grow, fade
4. **shake / bob / wobble**: small motions layered on top of everything else
5. **camera**: move to, look at, follow, orbit; duration and easing
6. **attach**: carry one thing with another

Everything is tested on basic stand-in shapes first. The question being tested is direction, not looks.

### Physics: three different things

| | What it is | Examples |
|---|---|---|
| **Animation** (scripted) | the director decides where things go; nothing is simulated | orca swimming, pods swerving, camera, entrances |
| **Simulation** (physics engine, Rapier) | set up, then gravity and collisions decide | falling, collapsing, bouncing |
| **Effects** (particles) | many tiny pieces that *look* physical | splashes, bubbles, current rushing past, steam, glowing insects |

Most of an explainer is animation plus effects. Real physics only runs when the AI decides something should fall or collide.

### Assets: the walls the creator named, and the answers

- **glTF has no mass.** mass = volume × density. The physics engine measures the volume (box, capsule or convex hull around the model). Density comes from the library index per category (animal ≈ 1000 kg/m³, wood ≈ 600, stone ≈ 2500).
- **Scale is the bigger hidden problem:** downloaded models come in random sizes. The index stores the **real size**, and import resizes every model to it.
- **"Nobody knows where the head is":** the index stores each model's **front direction, up direction, and named spots** (`head`, `tail`, `handle`, `lid hinge`). Import rotates models so every front faces the same way; then "face along the path" works, and `orca1.head` is a camera target.
- **Most models are not animated or rigged.** The index records each model's **motion ability**:
  - **rigged with clips**: the AI picks and blends clips (speed = playback rate) *while it directs the path*
  - **bendable** (long bodies: whales, fish, tentacles, seaweed): a shader wave along the body, no rig needed
  - **rigid**: moves as one piece (plus separate parts like doors or wheels)
  - humanoids without a rig can be auto-rigged once at ingestion (e.g. Mixamo); **unrigged four-legged animals are the real wall**: they only enter the library if they come rigged
- Without rigs, life comes from **path and timing** (most of what makes animation feel alive), banking into turns, bob, breathe, squash-and-stretch.
- The AI is told what the library contains, like WORLD NOW, so it can adapt (the recipe example).

### Seeing whether a path is good

1. The viewer **plays a run over time** with subtitles, like a video.
2. **Path trails:** every moving thing leaves a thin line, so the chosen curve is visible.
3. Later: a judge model watches the run.

---

## Landscape: what already exists (researched 2026-12-19)

Pieces of this exist. We found **no project that combines them**. Searches can miss private or very new work.

| Category | Examples | What's missing compared to this project |
|---|---|---|
| **World models** (AI dreams the world as video frames) | Google Genie 3 / Project Genie, Roblox Cube, NVIDIA Cosmos, Decart Oasis | Interactive video, not real objects. Short memory. No self. |
| **Generated environments** | World Labs Marble, text-to-3D (Meshy, Tripo) | Static. Nothing lives or moves. |
| **AI writes code that builds 3D** (closest technically) | Microsoft LLMR, Mirage Tesseract, BlenderMCP, Google Three-Live, block-sandbox | Tools that wait for orders. No presence, no own form, nothing when idle. |
| **Agent-built 3D explainers** | agentic-3d-explainer-pipeline (word-timed to voice), explain3d, present-for-humans | Rendered videos or pages, not a live world. No self. |
| **AI living autonomously in a world** | Altera Project Sid, agent-inception, Microsoft VEGA, ego (YC) | Simulations you watch, not assistants you talk to. Fixed game worlds and bodies. |
| **AI with a 3D body** | embodied-agent-studio, tailored-ai | Preset avatar bodies. Can't build anything. |

**Where this project sits:** it uses the "AI writes code that builds 3D" approach for real objects, and adds what none of those have: **the AI is someone living there, not a tool being operated.**

---

## Open questions

1. **Exact protocol syntax.** Tags, brackets, or a line format? How compact can it be while staying reliable?
2. **Verb vocabulary.** Which intent verbs are built into the engine (move, arc/throw, follow, orbit, squash, attach, emit), and which come from the Builder's manifest?
3. **Builder output format.** What it actually produces: code, a primitive-composition format, or parametric generator calls? *(Generators are now primary, so mostly generator calls plus generated body shapes.)*
4. **Missing actions.** What happens when the Director uses an action the Builder didn't make?
5. **Voice.** Which voice engine provides word timings, and what's the text-only fallback?
6. **Autonomy.** How often it acts when alone, and what wakes it.
7. **Platform.** Web app or desktop app.
8. **Look.** Stylized or realistic. *(Leaning stylized: it fits generators, the $0 budget, and the free CC0 packs.)*
9. **The user's presence.** Is the user an invisible camera, or present in the world?
10. **One persistent world** that grows, or stages per topic?
11. **Measure before deciding granularity:** startup delay with a realistic input, output tokens per second, tokens per command line.
12. *(Deferred)* How a moment layers on top of a running loop on the same part.
13. *(Deferred)* AI-defined triggers (`when fan1 blow → candle.flame off`) for instant reactions without a model call.

## Proposed first experiment (not started)

Test the spine before anything looks good. Use **labeled placeholder boxes** in place of real models, and check one thing: **can the model direct well in the protocol?** Does it place cues sensibly, stage things interestingly, and keep track of its IDs? If it works with boxes, the rest is engineering. If it doesn't, nothing downstream can save it.
