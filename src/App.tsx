import { Canvas } from "@react-three/fiber";
import { Suspense } from "react";
 import Scene from "./Scene";
import {runCommand} from "./interpreter"
import{ feed, startStream, endStream } from "./interpreter";

//main part , takes the ais token stream response, and extracts command
async function talk() {
  const response = await fetch("/api/stream");     // ask the server, via the proxy
  const reader = response.body!.getReader();        // a tap on the incoming stream
  const decoder = new TextDecoder();                // raw bytes → text
startStream();                                     // clear the waiting room
  while (true) {
    const { done, value } = await reader.read();    // wait for the next piece
    if (done) break;                                // the server called res.end()
    const piece = decoder.decode(value, { stream: true });
feed(piece);                                     // add the piece to the waiting room
    
  }
endStream();                                       // signal that the stream has finished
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
       if (e.key === "Enter") {
    if (runCommand(e.currentTarget.value)) {   // only clear it if the command worked
      e.currentTarget.value = "";
    }
  }
    }} />
    <button className="talkButton" onClick={talk}>
      Talk to server
    </button>
    
    </>
  );
}

export default App;