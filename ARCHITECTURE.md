# Architecture: how the code fits together

*The system as it's actually built right now. For the full design and future plans, see [PLAN.md](PLAN.md). Update this file whenever a piece is added or changes.*

**Status key:** ✅ built · 🚧 in progress · ⏳ planned

---

## The big picture

```
┌──────────────────────── SERVER (Node, port 3003) ────────────────────────┐
│  server/index.ts                                                         │
│    /api/hello   → "hello from the server"                          ✅    │
│    /api/stream  → streams FAKE_REPLY piece by piece (write…end)    ✅    │
│                   (later: streams the real AI's reply)             ⏳    │
└───────────────────────────────────┬──────────────────────────────────────┘
                                    │  via the Vite proxy (/api → :3003)
┌───────────────────────────────────▼──── BROWSER (Vite, port 5173) ───────┐
│                                                                          │
│  App.tsx                                                                 │
│    talk()     reads the stream → startStream, feed, endStream ┐   ✅    │
│    <input>    command box: you type "box1 spin 2" ──┐   │          ✅    │
│                                                     │   │                │
│  interpreter.ts                                     │   ▼                │
│    feed()        sorts speech vs commands ◀─────────┼── piece      ✅    │
│    runCommand()  understands one command ◀──────────┘              ✅    │
│                                                                          │
│  engine.ts                                                               │
│    command()     stores the intention                              ✅    │
│    update(dt)    executes every frame                              ✅    │
│    register / unregister   the registry (name → 3D object)         ✅    │
│                                                                          │
│  Scene.tsx  (React / R3F)                                                │
│    creates the box, registers it, calls update() every frame       ✅    │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## The command chain

Every command, whether typed by you or streamed by the AI, goes through the same chain. **Each step has one job.**

```
stream piece
    │
    ▼
feed()          SORTS:   "this part is speech, this part is a command"
    │                    (handles split pieces with the waiting room / buffer)
    ▼
QUEUE           WAITS:   complete items in order  [text][command][text][command]…
    │
    ▼
play(dt)        TIMES:   every heartbeat; a countdown says "not yet" while text is being read
    │                    (timer = characters ÷ 15 per second)
    ├──▶ say("See, it's spinning.")        → on-screen subtitles (voice later)
    │
    ▼
runCommand("box1 spin 2")   UNDERSTANDS:  splits it and checks it's valid
    │
    ▼
command("box1", "spin", 2)  (engine)  STORES THE INTENTION:  spins: box1 → 2
    │
    ▼
update(dt)                  (engine, every frame)  EXECUTES:  box1.rotation.y += 2 × dt
```

| Function | File | Its one job | Status |
|---|---|---|---|
| `feed(piece)` | interpreter.ts | **Sort** the stream: speech vs commands, and **push** complete items onto the queue. Holds incomplete commands in a buffer until the rest arrives. | ✅ |
| `queue` | interpreter.ts | Complete items (`{kind: "text" \| "command", text}`) **waiting their turn**, in order | ✅ |
| `play(dt)` | interpreter.ts, called every frame from Scene.tsx | **Time** it: hands out the next item when the countdown (`waitLeft`) reaches 0. Text sets the countdown to `length ÷ 15`. Commands fire immediately. | ✅ |
| `say(text)` | interpreter.ts (private) | The **text channel**: appends each fragment to the on-screen `#subtitles` (direct DOM, not React state). Voice later. Commands never appear here. | ✅ |
| `startStream()` / `endStream()` | interpreter.ts | Reset the buffer **and queue** at the start of a reply; warn about an unfinished command at the end | ✅ |
| `runCommand(text)` | interpreter.ts | **Understand** one command: split it, check its **shape** (`id action value` or `id action value for Ns`) | ✅ |
| `command(id, action, value)` | engine.ts | **Store** the intention after checking its **meaning** (known object? known action?) | ✅ |
| `update(dt)` | engine.ts | **Do** it: every frame, apply every stored intention, scaled by `dt` | ✅ |

### Two entry points, one chain

```
you type in the command box ──▶ runCommand() ──▶ command() ──▶ update()
AI stream ──▶ feed() ──▶ queue ──▶ play(dt) ──▶ runCommand() ──▶ command() ──▶ update()
```

The input box skips `feed()` because it only ever contains one command, with no speech around it.

### Who checks what

| Layer | Checks | On failure |
|---|---|---|
| `runCommand` (parser) | **Shape:** 3 parts, the value is a number | `console.error`, returns `false` |
| `command` (engine) | **Meaning:** does this object exist? is this action known? | `console.warn`, ignored |

Bad input is rejected, never crashes the world. Later these warnings become feedback to the AI ("there's no box9").

---

## The engine's memory (engine.ts)

| Map | Key → Value | Meaning |
|---|---|---|
| `objects` | ID → `THREE.Object3D` | **The registry:** what exists in the world right now, by name |
| `spins` | ID → number (rad/s) | **Intentions:** what each object should be doing |
| `timers` | ID → seconds left | **Durations (mode B):** counted down every frame; at 0 the action stops by itself |

Both live in RAM (lost on refresh). Neither is exported: other files go through `register`, `unregister` and `command`.

**Commands happen once; `update` runs every frame.** `command()` only stores the intention. `update(dt)` carries it out by turning the object a tiny bit before every frame.

---

## The React ↔ engine bridge

**React renders the container; the engine owns what's inside.**

```
Scene.tsx (React)                         engine.ts
─────────────────                         ─────────
box appears   (useEffect) ── register("box1", mesh) ──▶  objects: box1 → mesh
every frame   (useFrame)  ── update(delta) + play(delta) ──▶  apply intentions; hand out the next queued item when it's time
box removed   (cleanup)   ── unregister("box1") ──────▶  forget box1 (and its spin)
```

- React only says **when** things appear, disappear, and when a frame happens.
- All behavior lives in the engine. Commands go straight to it, never through React state, so there are no re-renders.
- Objects the AI creates later will be made **by the engine itself**, so they won't need this `useEffect` dance.

---

## The streaming path

```
FAKE_REPLY (server) ──write, sleep, write…, end──▶ /api/stream
      │                                                 │
      │  (later: the real model's token stream ⏳)       │ Vite proxy (dev only)
                                                        ▼
talk() in App.tsx:  fetch → getReader() → read() loop → TextDecoder → feed(piece)
```

- Pieces in the browser **don't always match** the server's writes: the network can merge or split them. That's why `feed()` buffers.
- Model adapters (⏳): fake / OpenAI / Claude behind one `streamReply()` interface on the server. The browser never knows which model is talking.

---

## Files

| File | Role |
|---|---|
| `src/main.tsx` | Starts React, loads `index.css` |
| `src/App.tsx` | UI shell: Canvas, command box, Talk button, `talk()` stream reader |
| `src/Scene.tsx` | The 3D scene (lights, box, OrbitControls); registers the box; calls `update` each frame |
| `src/engine.ts` | Registry, intentions, `command`, `update` |
| `src/interpreter.ts` | `runCommand`, `feed`, `say`, `startStream`, `endStream` |
| `src/index.css` | Full-window layers, overlay positions |
| `server/index.ts` | Node HTTP server: `/api/hello`, `/api/stream` |
| `vite.config.ts` | React plugin + `/api` proxy to `:3003` |
