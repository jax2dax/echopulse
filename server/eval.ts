import { streamReply ,type Effort} from "./models/openai.ts";
import { INTRODUCTION } from "./introduction.ts";
import { parseCommand } from "../src/command.ts";
import * as THREE from "three";
import { mkdirSync, writeFileSync } from "node:fs";   
import { setWorld, register, execute, describeWorld,  allEntities,clearWorld } from "../src/engine.ts";
const WORLD = "WORLD NOW\n- box1: box, #ffa500, tags box. bottom at 0,0,0, size 1,1,1";  // a fixed starting world

//anomally
// how much do two boxes share on one axis? (0 or less = they don't share anything)
function shared(aMin: number, aMax: number, bMin: number, bMax: number) {
  return Math.min(aMax, bMax) - Math.max(aMin, bMin); //# Math.min picks min of 2 numbers
}
const CM = 0.01;   // 1 cm tolerance: rounding should not count as a problem

function scoreWorld() {
  const boxes = allEntities().map((e) => ({ id: e.id, b: new THREE.Box3().setFromObject(e.object) }));

  // ── OVERLAPS: every pair, checked once ──
  let overlaps = 0;
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {        // j starts after i: each pair only once
      const a = boxes[i].b, b = boxes[j].b;
      // TODO: if shared(...) > CM on x AND on y AND on z → overlaps++ and log `  💥 ${boxes[i].id} is inside ${boxes[j].id}`

        const ys = shared(a.min.y, a.max.y, b.min.y,b.max.y);
        const xs = shared(a.min.x, a.max.x, b.min.x,b.max.x);
        const zs = shared(a.min.z, a.max.z, b.min.z,b.max.z);
        if (xs > CM && ys > CM && zs > CM) {
            overlaps++;
            console.log(`  💥 ${boxes[i].id} is inside ${boxes[j].id}`)
        }
    }
  }

  // ── FLOATING: is each one resting on the ground or on something? ──
  let floating = 0;
  for (const { id, b } of boxes) {
    const onGround = Math.abs(b.min.y) < CM;
    const onSomething = boxes.some((o) =>
      o.id !== id &&
      Math.abs(b.min.y - o.b.max.y) < CM &&               // my bottom = its top
      shared(b.min.x, b.max.x, o.b.min.x, o.b.max.x) > 0 && // and we're above each other
      shared(b.min.z, b.max.z, o.b.min.z, o.b.max.z) > 0
    );
    // TODO: if neither → floating++ and log `  🎈 ${id} is floating`
    if (!onGround && !onSomething) {
        floating ++;
        console.log(`${id} is floating`)
    }
  }

  const parts = boxes.length - 1;   // minus box1, which was there before
  return { parts, overlaps, floating };
}


async function runOne(model: string, request: string, effort?: Effort) {
    clearWorld();
    // a world with no screen: the same starting world we describe in WORLD
    setWorld(new THREE.Scene());
    const box1 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: "orange" }));
    box1.position.y = 0.5;                  // standing on the ground, like in Scene.tsx
    register("box1", box1, ["box"]);
    //--
    const start = Date.now();
    let reply = "";
    let firstWord = 0;
    // TODO: loop over streamReply(INTRODUCTION + "\n\n" + WORLD, [{ role: "user", content: request }], model)
    //       and add every piece to reply
    const testPieces = streamReply(INTRODUCTION + "\n\n" + WORLD, [{ role: "user", content: request }], model, effort);
    for await (const piece of testPieces) {
        if(firstWord===0){
          firstWord =(Date.now() - start) / 1000; //this doesnt make sense
        }
        reply += piece;
    }
    const seconds = (Date.now() - start) / 1000;
    console.log(`── ${model} (${seconds}s) ──\n${reply}\n`);

    const found = reply.match(/\[([^\]]*)\]/g) ?? [];   //# number of commands
    let bad = 0;
    let rejected = 0;
    for (const raw of found) {
        const slicedRaw = raw.trim().slice(1, raw.length - 1);
        const parsed = parseCommand(slicedRaw);
        if (!parsed.ok) {
            bad++;
            console.log(`  ✖ ${slicedRaw} → ${parsed.error}`);
        }
        else {
            const error = execute(parsed.command, "ai");
            if (error) {
                rejected++;
                console.log(` ✖ ${slicedRaw} → ${error}`);
                        }

        }
    }
    console.log(`commands: ${found.length}, unparseable: ${bad}, rejected: ${rejected}`);
    console.log(describeWorld());
    const scores = scoreWorld();
         return {  model: effort ? `${model} (${effort})`:model, request, seconds, commands: found.length, unparseable: bad, rejected, ...scores, reply,firstWord };
         
}
//await runOne("gpt-4o-mini", "build a snowman");
    
    
const MODELS = ["gpt-4o-mini", "gpt-5.4-mini", "gpt-5.5"];
const REQUESTS = ["build a snowman", "a table with a cake on it", "a small house", "a tree", "show me something you like"];
const SETUPS: { model: string; effort?: Effort }[] = [
    { model: "gpt-5.5" },                    // default thinking (what we ran before)
    { model: "gpt-5.5", effort: "low" },
];

const results = []; 
for(const modEffortCombo of SETUPS){

  for(const request of REQUESTS){
    results.push(await runOne(modEffortCombo.model,request,modEffortCombo.effort))
  }
}
// the table (without the long replies, they don't fit)
console.table(results.map(({ reply, ...row }) => row));

//#Export it
// save: one file per run (history) + latest.json (what the viewer opens)
mkdirSync("public/evals", { recursive: true });
const stamp = new Date().toISOString().slice(0, 19).replace(/:/g, "-");   // 2026-12-25T14-03-11
const json = JSON.stringify(results, null, 2);
writeFileSync(`public/evals/${stamp}.json`, json);
writeFileSync("public/evals/latest.json", json);
console.log(`saved public/evals/${stamp}.json`);

//

// TODO: change the outer loop to go over SETUPS, and call runOne(setup.model, request, setup.effort)
/*that is only for the 3d objects wh are not rotated, or have irregular shapes, how about that...huh..
 */
/*
zone this nd calculate only for near objcts only
//healthy overlaps//margin
*/
/*
 */