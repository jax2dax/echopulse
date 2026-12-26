import * as THREE from "three";
import { type Command, seconds } from "./command.ts";

export type Entity = { id: string; object: THREE.Object3D; tags: Set<string> };
const entities = new Map<string, Entity>();

// The tag index: tag → the ids that carry it. Like a book's index: jump straight to a group
// instead of checking every entity. MUST be kept in sync by register/unregister.
const tagIndex = new Map<string, Set<string>>();
/*
Map< string ,  Set<string> >
     ↑ key      ↑ value
     the tag    a Set of ids (each id is a string) 
     eg:
"box"       →     {"box1", "box2"}
"food"      →     {"cake1", "candle1"}
"light"     →     {"candle1"}
*/
// ID → spin speed (radians/second, 1 ≈ 57°/s). Set by commands, applied every frame.

const spins = new Map<string, number>();

// ID → seconds left. For actions given a duration ("for 2s"); the engine stops them at 0.
const timers = new Map<string, number>();

//#MOVE
// A move in progress: where it started, where it ends, how far along, how long, which feel.
type Move = { from: THREE.Vector3; to: THREE.Vector3; elapsed: number; duration: number; ease: (t: number) => number };
const moves = new Map<string, Move>();

// Easing: bends t (0 → 1) into a feel. Same idea as actionsByName: a name → a function.
const EASES: Record<string, (t: number) => number> = {
  linear: (t) => t,
  in:     (t) => t * t,                                              // slow start
  out:    (t) => 1 - (1 - t) * (1 - t),                              // soft landing
  inout:  (t) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t)),  // both
};

    // The 3D world itself. Scene.tsx hands it over once at startup, so the engine can add objects.
    //#CReate command
    let world: THREE.Scene | null = null;
    export function setWorld(scene: THREE.Scene) {
      world = scene;
    }
// "Remember this object under this name."
// The diary: every command that actually FIRED, in order, with when and who.
// Each entry keeps the whole Command, so ANY verb (spin, create, move…) fits the same diary.
type Action = { time: number; by: "ai" | "you" | "engine"; command: Command };
const actionLog: Action[] = [];
export function register(id: string, object: THREE.Object3D, tags: string[] = []) {
  entities.set(id, { id, object, tags: new Set(tags) });
  for (const tag of tags) {
    if (!tagIndex.has(tag)) tagIndex.set(tag, new Set());   // first entity with this tag → new page
    tagIndex.get(tag)!.add(id);                              // write this id on that tag's page
  }
}

// "Forget this name." Called when the object leaves the world.
export function unregister(id: string) {
  const entity = entities.get(id);
  if (entity) {
    // Read its tags BEFORE deleting it, then cross it off each tag's page.
    //#Read its tag to cross it off from the index before deleting it from the entities map
    for (const tag of entity.tags) {
      const ids = tagIndex.get(tag);
      ids?.delete(id);
      if (ids && ids.size === 0) tagIndex.delete(tag);       // empty page → remove it
    }
  }
  entities.delete(id);
  spins.delete(id);
  timers.delete(id);
}

// Called once per frame. dt = seconds since the last frame (~0.016).
export function update(dt: number) {

  for (const [id, speed] of spins) {
    const entity = entities.get(id);
    if (entity) {
      entity.object.rotation.y += speed * dt;
    }
  }
    for (const [id, m] of moves) {
    const entity = entities.get(id);
    if (!entity) { moves.delete(id); continue; }       // it was removed mid-move
    // TODO B:
    //  # time elapsed(each dt(time difference bn frames) added to the stack for each coming frames)(#BookMarked)
    m.elapsed+=dt
    //   2. t = how far along, from 0 to 1 (hint: Math.min(..., 1), so it never overshoots)
    const t=Math.min(m.elapsed/m.duration, 1) //#so when it is at 50%, Math.min(1/2, 1), when at 100%(completed duration), Math.min(2.005/2.00,1)
    //   3. entity.object.position.lerpVectors(m.from, m.to, m.ease(t))
    entity.object.position.lerpVectors(m.from, m.to, m.ease(t))
    //   4. if t is 1, the move is done → delete it from moves
    if(t===1){
      moves.delete(id);
    }
  }
//# kill action based on timer
  for (const [id, left] of timers) {
  const remaining = left - dt;
  if (remaining <= 0) {   /// Has it run out?
    spins.delete(id);      //If yes, stop the action: remove the spin, so the box stops turning.
    timers.delete(id);      //and throw away the timer, since it's finished
    //log since engine stopped it on its own (written as the command it amounts to: "<id> spin 0")
    actionLog.push({ time: Date.now(), by: "engine", command: { background: false, target: id, verb: "spin", main: "0", options: {} } });
  } else {
    timers.set(id, remaining);    // If no, save the smaller number so next frame continues from it
  }
  
}

}

// Turn a target into the entities it means:
//   "box1" → [box1]                    (one entity, or [] if it doesn't exist)
//   "@box" → [box1, box2, …]           (every entity tagged "box")
//# Select: given a target string, return the entities it refers to (one or many).
export function select(target: string): Entity[] {
  if (target.startsWith("@")) {
    const tag = target.slice(1);                       // "@box" → "box"
    const ids = tagIndex.get(tag);                     // jump straight to that tag's page (no scan)
    if (!ids) return [];                               // no entity carries this tag
    const found: Entity[] = [];
    for (const id of ids) {
      const entity = entities.get(id);
      if (entity) found.push(entity);
    }
    return found;
  }
  const one = entities.get(target);
  return one ? [one] : [];
}

//_______________________PERCEPTION-SUMMARY____
// PERCEPTION: a short text snapshot of everything that exists, for the AI to read.
// Same units as its commands: "bottom at" = at=, "size" = size=.
export function describeWorld(): string {
  const r = (n: number) => Math.round(n * 100) / 100;          // 1.23456 → 1.23 (fewer tokens)
  const lines: string[] = [];

  for (const entity of entities.values()) {
    if (lines.length >= 100) { lines.push(`…and ${entities.size - 100} more`); break; }

    const b = new THREE.Box3().setFromObject(entity.object);   // measure it
    const size = b.getSize(new THREE.Vector3());
    const center = b.getCenter(new THREE.Vector3());
    //
    let kind = "object", color = "";
    if (entity.object instanceof THREE.Mesh) {                  // only meshes have a shape + color
      kind = entity.object.geometry.type.replace("Geometry", "").toLowerCase();   // "SphereGeometry" → "sphere"
      const material = entity.object.material as THREE.MeshStandardMaterial;
      color = ", #" + material.color.getHexString();
    }
    const tags = entity.tags.size ? `, tags ${[...entity.tags].join(",")}` : "";
    const spin = spins.get(entity.id);

    lines.push(
      `- ${entity.id}: ${kind}${color}${tags}. ` +
      `bottom at ${r(center.x)},${r(b.min.y)},${r(center.z)}, size ${r(size.x)},${r(size.y)},${r(size.z)}` +
      (spin ? `. spinning at ${spin}` : "")
    );
  }
  return lines.length ? lines.join("\n") : "(nothing exists yet)";
}
/* EVal */
// For tools (like the eval) that need to look at every entity
export function allEntities(): Entity[] {
  return [...entities.values()];
}

// ─────────────────────────── THE ACTIONS ───────────────────────────
// ActionFn = the RULE every action function must follow:
//   input:  the Command + the entities it targets
//   output: null (OK) or a sentence explaining why it was rejected
//#this is for the spin..., a type for functions below
type ActionFn = (cmd: Command, targets: Entity[]) => string | null;
        //# spin(cmd,           targets) {
// actionsByName = a lookup object:  "spin" → the spin function, "orbit" → the orbit function, ...
// It replaces a long  if (cmd.verb === "spin") {...} else if (cmd.verb === "orbit") {...}  chain.
// Adding an action = adding one entry here. Nothing else changes.
                    /*
                    {spin: ƒ spin(cmd, targets)},
                    {orbit: ƒ orbit(cmd, targets)},
                    {move: ƒ move(cmd, targets)}
                    }
*/
//# A key - value(is a function) pair,of stored commands
const actionsByName: Record<string, ActionFn> = {
  // spin <speed> [for=Ns] //#this is same as spin: spin(cmd,targets)
    spin(cmd, targets) {
      const speed = Number(cmd.main);                               // spin's one unlabeled value
      if (cmd.main === undefined || isNaN(speed)) return 'spin needs a number, like "spin 4"';
      const duration = cmd.options.for !== undefined ? seconds(cmd.options.for) : undefined;
      if (duration !== undefined && (isNaN(duration) || duration <= 0)) return "for= must be a positive time, like for=2s";

      for (const entity of targets) {          // one command → every selected entity
        spins.set(entity.id, speed);
        if (duration !== undefined) timers.set(entity.id, duration);   // start that entity's kitchen timer
        else timers.delete(entity.id);                                 // no duration → cancel any old timer
      }
      return null;
    },
      // move to=x,y,z [over=2s] [ease=inout]   (to= is where the BOTTOM ends up, like at=)
  move(cmd, targets) {
    if (!cmd.options.to) return 'move needs to=, like to=-2,0,1';
    // TODO A: turn cmd.options.to into x, y, z numbers, and reject bad input.
    //         You did exactly this for at= in create (two lines).
    const [x, y, z] = (cmd.options.to ?? "0,0,0").split(",").map(Number);
      if ([x, y, z].some(isNaN)) return 'to= needs 3 numbers, like to=0,0,0';

    const duration = seconds(cmd.options.over ?? "1s");
    if (isNaN(duration) || duration <= 0) return "over= must be a positive time, like over=2s";
    const ease = EASES[cmd.options.ease ?? "inout"];
    if (!ease) return `unknown ease (try: ${Object.keys(EASES).join(", ")})`;

    for (const entity of targets) {
      // to= is a BOTTOM point, but position is the object's own center point.
      // Measure the gap between the two once, so the bottom lands exactly on to=.
      const bounds = new THREE.Box3().setFromObject(entity.object);
      const center = bounds.getCenter(new THREE.Vector3());
      const bottom = new THREE.Vector3(center.x, bounds.min.y, center.z);
      const gap = entity.object.position.clone().sub(bottom);

      moves.set(entity.id, {
        from: entity.object.position.clone(),          // start from wherever it is NOW
        to: new THREE.Vector3(x, y, z).add(gap),
        elapsed: 0,
        duration,
        ease,
      });
    }
    return null;
  },

      // cake1 create cylinder at=0,1,0 size=1,0.5,1 color=pink tags=food,dessert
  create(cmd) {
    if (!world) return "the world isn't ready yet";
    if (entities.has(cmd.target)) return `"${cmd.target}" already exists`;   // no duplicate names

    // 1. SHAPE: the unlabeled value picks the geometry (default: box)
    const shapes: Record<string, () => THREE.BufferGeometry> = {
      box:      () => new THREE.BoxGeometry(1, 1, 1),
      sphere:   () => new THREE.SphereGeometry(0.5, 32, 16),
      cylinder: () => new THREE.CylinderGeometry(0.5, 0.5, 1, 32),
      cone:     () => new THREE.ConeGeometry(0.5, 1, 32),
      plane:    () => new THREE.PlaneGeometry(1, 1),
    };
    const makeShape = shapes[cmd.main ?? "box"];
    if (!makeShape) return `unknown shape "${cmd.main}" (try: ${Object.keys(shapes).join(", ")})`;

    // 2. LOOK: color (default: white). THREE understands "pink", "#ff8800", ...
    const material = new THREE.MeshStandardMaterial({ color: cmd.options.color ?? "white" });

    // 3. THE OBJECT = shape + look
    const mesh = new THREE.Mesh(makeShape(), material);

    // 4. SIZE first (the measurement below must include the stretch)
    if (cmd.options.size) {
      const parts = cmd.options.size.split(",").map(Number);
      if (parts.length === 1) parts.push(parts[0], parts[0]);     // size=1.2 → 1.2,1.2,1.2 (same every way)
      const [w, h, d] = parts;
      if (parts.length !== 3 || parts.some(isNaN)) return 'size= needs 1 or 3 numbers, like size=1.2 or size=1,0.5,1';
      mesh.scale.set(w, h, d);
    }

    // PLACE: at= is where the BOTTOM sits (default: on the ground at the center)
          // PLACE: where should the BOTTOM go?
    //   on=name → on top of that thing, centered (the engine does the math)
    //   at=x,y,z → exactly there
    //   neither → on the ground at the center
    let x: number, y: number, z: number;   // both branches below fill these in
    if (cmd.options.on) {
      const base = entities.get(cmd.options.on);                       // find the thing to stand on
      if (!base) return `on=: nothing called "${cmd.options.on}"`;
      const baseBounds = new THREE.Box3().setFromObject(base.object);  // measure it
      const center = baseBounds.getCenter(new THREE.Vector3());        // its middle point
      x = center.x;
      y = baseBounds.max.y;                                            // its TOP
      z = center.z;
    } else {
      [x, y, z] = (cmd.options.at ?? "0,0,0").split(",").map(Number);
      if ([x, y, z].some(isNaN)) return 'at= needs 3 numbers, like at=0,0,0';
    }
    mesh.position.set(x, y, z);                                  // center at the point…
    const bounds = new THREE.Box3().setFromObject(mesh);         // …measure where the bottom landed…
    mesh.position.y += y - bounds.min.y;                         // …and slide up so the bottom is at y

    // 5. PUT IT IN THE WORLD, and give it a name (+ tags) in the registry
    world.add(mesh);
    const tags = cmd.options.tags ? cmd.options.tags.split(",") : [];
    register(cmd.target, mesh, tags);
    return null;
  },
};

// Run one Command. Returns null if it worked, or the reason it was rejected.
export function execute(cmd: Command, by: "ai" | "you"): string | null {
//# MAtch the command's verb to the registered action(spin..), and store that verb's function inside action
  const action = actionsByName[cmd.verb];  //# main// search from the action storage              // 1. look up the function for "spin"
  if (!action) return `unknown verb "${cmd.verb}"`;               //    nothing under that name → reject

  // 2. who is it about?  (create is the exception: its target doesn't exist yet)
  const targets = cmd.verb === "create" ? [] : select(cmd.target);
  if (cmd.verb !== "create" && targets.length === 0) return `nothing matches "${cmd.target}"`;
//# ruN IT
  const error = action(cmd, targets)            // 3. RUN the function we looked up
  if (error) return error;

  // 4. ONE diary entry for the whole command (not one per entity): it's what the AI/you decided.
  actionLog.push({ time: Date.now(), by, command: cmd });
  console.log(`✔ ${cmd.target} ${cmd.verb} → ${targets.length} entit${targets.length === 1 ? "y" : "ies"}`);
  return null;
}
/*eval */
// Empties everything: for tools (like the eval) that need a fresh world each run
export function clearWorld() {
  // take every object out of the 3D scene first (after .clear() below we couldn't find them anymore)
  for (const e of entities.values()) e.object.removeFromParent();
  // TODO: .clear() every Map: entities, tagIndex, spins, timers
    tagIndex.clear();
    entities.clear();
    spins.clear();
    timers.clear();
    moves.clear();
  // TODO: empty the actionLog list (hint: setting a list's .length to 0 empties it)
  actionLog.length= 0;
}


