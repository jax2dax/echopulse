import { Canvas } from "@react-three/fiber";
import { Suspense } from "react";
 import Scene from "./Scene";
import {command} from "./engine"

//main part , takes the ais token stream response, and extracts command
async function talk() {
  const response = await fetch("/api/stream");     // ask the server, via the proxy
  const reader = response.body!.getReader();        // a tap on the incoming stream
  const decoder = new TextDecoder();                // raw bytes → text

  while (true) {
    const { done, value } = await reader.read();    // wait for the next piece
    if (done) break;                                // the server called res.end()
    const piece = decoder.decode(value, { stream: true });
    console.log("piece:", piece);
  }
}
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
    <button className="talkButton" onClick={talk}>
      Talk to server
    </button>
    
    </>
  );
}

export default App;