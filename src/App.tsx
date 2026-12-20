import { Canvas } from "@react-three/fiber";
import { Suspense } from "react";
 import Scene from "./Scene";
import {command} from "./engine"
function App() {
  return (
    <>
    <Canvas>
      <Suspense fallback={null}>
        <Scene />
      </Suspense>
    </Canvas>
    <input className="commandBox" onKeyDown={(e)=>{
      if(e.key === "Enter") {
        const parts = e.currentTarget.value.trim().split(/\s+/);
        if(parts.length !== 3) {
          console.error("Invalid command. Expected 3 parts: id action value");
          return;
        }
        if(parts[2] == undefined || isNaN(Number(parts[2]))) {
          console.error("Invalid value. Expected a number.");
          return;
        } 
        command(parts[0],parts[1], Number(parts[2]));
        e.currentTarget.value = "";
      }
    }} />
    
    </>
  );
}

export default App;