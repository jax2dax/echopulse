import * as THREE from "three";
import { type Command, seconds } from "./command";

// Everything that exists in the world, by ID. Grows with the engine (tags now; tracks, parts, recipes later).
type Entity = { id: string; object: THREE.Object3D; tags: Set<string> };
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

// ─────────────────────────── THE ACTIONS ───────────────────────────
// ActionFn = the RULE every action function must follow:
//   input:  the Command + the entities it targets
//   output: null (OK) or a sentence explaining why it was rejected
type ActionFn = (cmd: Command, targets: Entity[]) => string | null;

// actionsByName = a lookup object:  "spin" → the spin function, "orbit" → the orbit function, ...
// It replaces a long  if (cmd.verb === "spin") {...} else if (cmd.verb === "orbit") {...}  chain.
// Adding an action = adding one entry here. Nothing else changes.
const actionsByName: Record<string, ActionFn> = {
  // spin <speed> [for=Ns]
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
};

// Run one Command. Returns null if it worked, or the reason it was rejected.
export function execute(cmd: Command, by: "ai" | "you"): string | null {
  const action = actionsByName[cmd.verb];                          // 1. look up the function for "spin"
  if (!action) return `unknown verb "${cmd.verb}"`;               //    nothing under that name → reject

  const targets = select(cmd.target);                              // 2. who is it about?
  if (targets.length === 0) return `nothing matches "${cmd.target}"`;

  const error = action(cmd, targets);                              // 3. RUN the function we looked up
  if (error) return error;

  // 4. ONE diary entry for the whole command (not one per entity): it's what the AI/you decided.
  actionLog.push({ time: Date.now(), by, command: cmd });
  console.log(`✔ ${cmd.target} ${cmd.verb} → ${targets.length} entit${targets.length === 1 ? "y" : "ies"}`);
  return null;
}

