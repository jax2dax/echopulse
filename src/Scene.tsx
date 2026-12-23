// Everything inside the 3D world goes here.
// Lowercase tags (<mesh>, <ambientLight>...) are built into R3F: each one
// becomes the matching Three.js object (THREE.Mesh, THREE.AmbientLight...).
// No imports needed for them.

import { OrbitControls } from "@react-three/drei";
import { register, unregister, update, setWorld } from "./engine";
import { useRef, useEffect } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { play } from "./interpreter"

export default function Scene() {
const { scene } = useThree();              // R3F's hook: hands you the real THREE.Scene
useEffect(() => setWorld(scene), [scene]); // give it to the engine once it exists

    const box1Ref = useRef<THREE.Mesh>(null);
    const box2Ref = useRef<THREE.Mesh>(null);

    useEffect(() => {
  // Both boxes carry the tag "box", so "@box" reaches both of them.
  if (box1Ref.current) register("box1", box1Ref.current, ["box"]); // ✅ the real box exists now
  if (box2Ref.current) register("box2", box2Ref.current, ["box"]);
  return () => { unregister("box1"); unregister("box2"); };          // runs later, when they're removed
}, []);

useFrame((_, delta) => {update(delta);play(delta);}); // runs every frame, delta = seconds since last frame
  return (
    <>
      {/* Soft light from every direction, so nothing is pitch black. */}
      <ambientLight intensity={0.4} />

      {/* A "sun": light from one direction, which gives the box shading.
          position = [x, y, z]: right, up, toward the camera. */}
      <directionalLight position={[3, 5, 2]} intensity={1.5} />
        <OrbitControls enableZoom={false} /> {/* Allow mouse drag to rotate the scene. */}
      {/* The box. A mesh = shape (geometry) + surface look (material). */}
      <mesh ref={box1Ref} position={[0, 0.5, 0]}> {/* lifted by half its height: bottom on the ground */}
        <boxGeometry args={[1, 1, 1]} /> {/* width, height, depth in meters */}
        <meshStandardMaterial color="orange" /> {/* reacts to the lights */}
      </mesh>

      {/* A second box, 2 meters to the right, to test groups (@box). */}
      <mesh ref={box2Ref} position={[2, 0.5, 0]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="skyblue" />
      </mesh>
      {/* The ground: a big flat plane at y = 0. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>        {/* planes stand upright; tip it 90° to lie flat */}
        <planeGeometry args={[40, 40]} />           {/* 40 × 40 meters */}
        <meshStandardMaterial color="#3a4a3a" />    {/* dark green-gray */}
      </mesh>
    </>
  );
}
