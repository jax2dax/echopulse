import * as THREE from "three";

// Everything that exists in the world, by ID. Grows with the engine (tags now; tracks, parts, recipes later).
type Entity = { id: string; object: THREE.Object3D; tags: Set<string> };
const entities = new Map<string, Entity>();

// ID → spin speed (radians/second, 1 ≈ 57°/s). Set by commands, applied every frame.

const spins = new Map<string, number>();

// ID → seconds left. For actions given a duration ("for 2s"); the engine stops them at 0.
const timers = new Map<string, number>();
// "Remember this object under this name."
// The diary: every command that actually FIRED, in order, with when and who.
type Action = { time: number; by: "ai" | "you" | "engine"; id: string; action: string; value: number; duration?: number };
const actionLog: Action[] = [];
export function register(id: string, object: THREE.Object3D, tags: string[] = []) {
  entities.set(id, { id, object, tags: new Set(tags) });
}

// "Forget this name." Called when the object leaves the world.
export function unregister(id: string) {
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
    actionLog.push({ time: Date.now(), by: "engine", id, action: "spin", value: 0 }); //log since egnine stopped it on its own
  } else {
    timers.set(id, remaining);    // If no, save the smaller number so next frame continues from it
  }
  
}

}
//box1, spin, 3
export function command
(id: string, action: string, value: number, duration: number | undefined, by: "ai" | "you") {
  // if action is "spin", store value under id in the spins Map
  const entity = entities.get(id);
  if (!entity) {
    console.warn(`Unknown object ID: ${id}`);
    return;
  }
if(action === "spin") {
  spins.set(id, value);   
  if (duration !== undefined) {
    timers.set(id, duration);   // "for 2s" → start the kitchen timer
  }  else {
    timers.delete(id);          // no duration → cancel any old timer
  }
  actionLog.push({ time: Date.now(), by, id, action, value, duration }); //either ai or me
}
else{
  console.warn(`Unknown action: ${action}`);
}
console.log(`Command received: ${id} ${action} ${value}`);
}
