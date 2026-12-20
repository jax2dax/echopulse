import * as THREE from "three";

// The registry: ID → live 3D object. Lives in RAM while the tab is open.
const objects = new Map<string, THREE.Object3D>();

// How fast box1 spins, in radians per second (1 ≈ 57°/s).

const spins = new Map<string, number>();

// "Remember this object under this name."
export function register(id: string, object: THREE.Object3D) {
  objects.set(id, object);
}

// "Forget this name." Called when the object leaves the world.
export function unregister(id: string) {
  objects.delete(id);
  spins.delete(id); 
}

// Called once per frame. dt = seconds since the last frame (~0.016).
export function update(dt: number) {

  for (const [id, speed] of spins) {
    const obj = objects.get(id);
    if (obj) {
      obj.rotation.y += speed * dt;
    }
  }


}
//box1, spin, 3
export function command
(id: string, action: string, value: number) {
  // if action is "spin", store value under id in the spins Map
  if(objects.has(id) === false) {
    console.warn(`Unknown object ID: ${id}`);
    return;
  }
if(action === "spin") {
  spins.set(id, value);     
}
else{
  console.warn(`Unknown action: ${action}`);
}
console.log(`Command received: ${id} ${action} ${value}`);
}
