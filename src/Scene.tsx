// Everything inside the 3D world goes here.
// Lowercase tags (<mesh>, <ambientLight>...) are built into R3F: each one
// becomes the matching Three.js object (THREE.Mesh, THREE.AmbientLight...).
// No imports needed for them.

import { OrbitControls } from "@react-three/drei";
import { register, unregister, update } from "./engine";
import { useRef, useEffect } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { play } from "./interpreter";

export default function Scene() {

    const box1Ref = useRef<THREE.Mesh>(null);
    

    useEffect(() => {
  if (box1Ref.current) register("box1", box1Ref.current); // ✅ the real box exists now
  return () => unregister("box1"); // runs later, when the box is removed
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
      <mesh ref={box1Ref}>
        <boxGeometry args={[1, 1, 1]} /> {/* width, height, depth in meters */}
        <meshStandardMaterial color="orange" /> {/* reacts to the lights */}
      </mesh>
    </>
  );
}
