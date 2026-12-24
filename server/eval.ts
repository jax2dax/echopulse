import { streamReply } from "./models/openai.ts";
import { INTRODUCTION } from "./introduction.ts";

const WORLD = "WORLD NOW\n- box1: box, #ffa500, tags box. bottom at 0,0,0, size 1,1,1";  // a fixed starting world

async function runOne(model: string, request: string) {
  const start = Date.now();
  let reply = "";
  // TODO: loop over streamReply(INTRODUCTION + "\n\n" + WORLD, [{ role: "user", content: request }], model)
  //       and add every piece to reply
  const seconds = (Date.now() - start) / 1000;
  console.log(`── ${model} (${seconds}s) ──\n${reply}\n`);
}

await runOne("gpt-4o-mini", "build a snowman");