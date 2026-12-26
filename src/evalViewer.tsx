import { Canvas, useThree, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { useEffect, useState } from "react";
import { setWorld, clearWorld, execute, update } from "./engine";
import { parseCommand } from "./command";

type Run = {
  model: string; request: string; seconds: number;
  commands: number; rejected: number; parts: number; overlaps: number; floating: number;
  reply: string;
};
// Rebuild one run: same steps as the eval
function replay(run: Run) {
  clearWorld();
  // box1: the eval starts every run with it, so the replay does too
  const box = parseCommand("box1 create box color=orange tags=box");
  if (box.ok) execute(box.command, "you");

  // the same loop as eval.ts: find every [ ... ], strip the brackets, parse, execute
  const found = run.reply.match(/\[([^\]]*)\]/g) ?? [];
  for (const raw of found) {
    const parsed = parseCommand(raw.slice(1, -1));   // -1 = "one from the end"
    if (parsed.ok) execute(parsed.command, "ai");
  }
}

// The 3D side. It gets the run to show as a "prop" (an input from its parent).
 //i dont get this..if this is shown as a prop, i mean what are the rules in creating this 3d schene, from three js
 //it feels like , i dont know..handing it to the engine, i dont know what
function World({ run }: { run?: Run }) {
  const { scene } = useThree();
  useEffect(() => {
    setWorld(scene);          // first hand the engine the scene…
    if (run) replay(run);     // …then build. This order is guaranteed, so it's never built into "no world"
  }, [scene, run]);           // runs again whenever the selected run changes
  useFrame((_, dt) => update(dt));   // keeps spins going
  return (
    <>
      <color attach="background" args={["#8fb3d9"]} />
      <ambientLight intensity={0.5} />
      <directionalLight position={[3, 5, 2]} intensity={1.5} />
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#3a4a3a" />
      </mesh>
      <OrbitControls target={[-1.5, 1, 0]} />
    </>
  );
}

export default function Viewer() {
  const [runs, setRuns] = useState<Run[]>([]); //i dont get the array sign on the type here, above the Run type is an object conatining 
  const [request, setRequest] = useState("");   // the selected request
  const [model, setModel] = useState("");       // the selected model

  // load the saved eval once; start on the first run
  useEffect(() => {
    fetch("/evals/latest.json").then((r) => r.json()).then((data: Run[]) => {
      setRuns(data);
      setRequest(data[0].request);
      setModel(data[0].model); //#auto select number first model first request at first
    });
  }, []);

  //i dont get lines 63 upto70 wtf is ..., new, and also what is it mapping it on?.., set?...i dont get it
  // the lists for each side: every request/model once (Set drops duplicates)
  const requests = [...new Set(runs.map((r) => r.request))];  //wtf is this , mapping tun object which is i think like {"gpt","simulate a rocket launch",...}wtf does it mean mapping it on r.request, on what ?..idk request is an array?
  const models  = [...new Set(runs.map((r) => r.model))]; // TODO: same as the line above, but for models

  // the one run that matches both selections
  const current = runs.find((r) => r.request === request && r.model === model);

  const pick = (selected: boolean) => ({ padding: 6, cursor: "pointer", background: selected ? "#ddd" : "none" });

  return (
    <div style={{ display: "grid", gridTemplateColumns: "200px 1fr 200px", gridTemplateRows: "1fr 260px",
                  height: "100%", fontFamily: "monospace", fontSize: 13,
                  background: "white", color: "black" }}>   {/* own colors: index.css paints #root black for the home page */}
      {/* left: requests */}
      <div style={{ overflowY: "auto" }}>
        <b>REQUESTS</b>
        {requests.map((q) => <div key={q} style={pick(q === request)} onClick={() => setRequest(q)}>{q}</div>)}
      </div>

      {/* middle: 3D */}
      <Canvas camera={{ position: [-3, 4, 7] }}>
        <World run={current} />  {/**i dont get htis one either, what is world, and why does it take custom */}
      </Canvas>

      {/* right: models */}
      <div style={{ overflowY: "auto" }}>
        <b>MODELS</b>
        {models.map((m) => <div key={m} style={pick(m === model)} onClick={() => setModel(m)}>{m}</div>)}
      </div>

      {/* bottom, full width: the numbers + the reply */}
      <div style={{ gridColumn: "1 / 4", overflowY: "auto", borderTop: "1px solid #ccc" }}>
        <table>
          <thead><tr><th>model</th><th>request</th><th>secs</th><th>cmds</th><th>✖</th><th>parts</th><th>💥</th><th>🎈</th></tr></thead>
          <tbody>
            {runs.map((r, i) => (
              <tr key={i} style={pick(r === current)} onClick={() => { setRequest(r.request); setModel(r.model); }}>
                <td>{r.model}</td><td>{r.request}</td><td>{r.seconds}</td><td>{r.commands}</td>
                <td>{r.rejected}</td><td>{r.parts}</td><td>{r.overlaps}</td><td>{r.floating}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {current && <pre style={{ whiteSpace: "pre-wrap" }}>{current.reply}</pre>}
      </div>
    </div>
  );
}
