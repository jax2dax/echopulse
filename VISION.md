# Vision: an AI that lives in its own 3D world

*The intention behind the project, as described by its creator. Draft, 2026-12-19.*

---

## The one-line idea

Instead of an AI that answers you with text, an AI that **lives in its own 3D world** and can answer through that world. It builds, moves, animates, directs and becomes whatever it chooses, while still talking to you in text or voice like any other model.

## What it is not

- **Not a text chatbot with pictures attached.** Text and voice still happen, but the world is a second, equal way for the AI to express itself.
- **Not AI-generated video** (Sora, Veo, Genie-style "dreamed" frames). The world is a real 3D space, like a scene in Blender. It's made of real objects that are created, kept, moved and animated live, *as if someone were animating them by hand, on the fly*.
- **Not a set of presets.** Nothing is scripted per question. Whether it shows a scene, just talks, or does something else entirely is **the AI's own choice**.
- **Not only a teacher.** Teaching is one thing it can do, for example when the user is a student. It is a **general-purpose AI**: you can ask it to create whatever you want. Its limits are the model's own limits. Whatever the model won't do in text, it won't do in the world either.

## The AI as a being in its world

The core of the idea is that the equipped model (Claude, or whichever model is plugged in) is **given awareness of itself inside that 3D space**:

- It is **told what it can do**: create anything, change anything, move anything, take any form, control the camera, speak. Because it knows it can, it chooses what to do.
- It **understands its surroundings**: what exists, where things are, what it has made.
- It **chooses its own form.** It might be a floating sphere, or build itself a small house and live in it when you first open the app.
- It **acts at its own pace.** It can keep crafting, building or tending its world on the side, at whatever speed it chooses, while you talk to it.
- It **expresses itself through the world** the way face-avatar chatbots choose a facial expression for scared or happy. Here the "face" is the whole world.
- Its **personality can be swapped.** Different characters respond to the same question differently.

## Example moments

**Orcas.** Someone asks *"Why do orcas live in shallow seas and not deep trenches?"* An orca appears and swims in view, framed however the AI decides. When the explanation reaches *"...but in the deep ocean..."*, the orca **suddenly dives**, the seabed beneath it **drops away deeper and deeper**, and the camera follows it down. The animation is **in sync with the words** as they are spoken.

**Cake.** Someone asks *"Why do people throw cake at each other on birthdays?"* The AI stages a party scene with a cake, a birthday kid and a friend. As the explanation unfolds, the friend grabs the cake and throws it, timed to the words.

**Idle.** Nobody is talking. The AI floats as a quiet sphere, uses almost no tokens and costs close to nothing. When you speak, it wakes up and starts spending tokens again.

## How the creator sees the system splitting up

1. **The model's education.** The equipped model is taught what it can do, the rules it follows, and what it needs to know to generate scenes and animation. That includes **where the camera should be and how and when it moves** (partial camera access at least, since moving the camera is easier than moving a whole environment).
2. **The handshake, connector and interpreter.** A **protocol** the AI writes in, which the interpreter collects *while the model is still writing its text*, translating it into engine instructions.
3. **The crafting department.** Possibly **a second AI**, maybe a separate service. The main model gives it simple descriptions (scene, objects), and it turns them into workable meshes and combinations.
4. **The engine.** Creates 3D matter **extremely fast and efficiently**, takes animation inputs, and animates things where they need to be, filling in the motion between key points.

The main model acts as a **director**. It builds the environment (trees, sea, buildings, people, grass, animals, floating things), places objects, moves them in ways that make sense for what it intends, and directs the camera.

## Early ideas on the protocol (examples, not decisions)

- **Every created thing gets an ID** in the initial "dump" (scene and object descriptions), so the model can reference it later while explaining: `203: throw`.
- **Compact motion commands** like `404:forward-3:4`, meaning object 404 moves forward 3 units and finishes within 4 seconds. The engine fills in the in-between frames.
- **Sequences:** chains like `forward 3:4, up 3:4`, run in order by the engine while the model keeps explaining.
- Open question: should animation be anchored to **checkpoints in the text/voice**, so the pace of the speech decides the timing?

## What matters most

- **Speed.** The model's token speed can't be controlled, so everything else must be as fast as possible: from receiving the output, to crafting the world, to rigging and animating it.
- **Not deciding everything at once.** The architecture should be tried, adjusted and improved, not locked in one go.
- **The AI sees what it created.** For it to feel conscious, it needs to know its creations exist and be able to perceive them.

## Open problems the creator named

- **The handshake language:** what exactly the AI outputs alongside its text.
- **Synchronization:** making the animation happen at the moment it was intended.
- **Where directing ends and building begins:** rough intent (`cake: throw`) vs exact coordinates (`translate mesh 1 to x,y,z`).
- **Where personality and model quality show up**, so two different AIs don't produce identical scenes.
- **Self-perception:** how the AI comes to know and see what exists in its world.
