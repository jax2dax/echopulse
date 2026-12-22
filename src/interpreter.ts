import { command } from "./engine";
import { parseCommand } from "./command";

// "2s" → 2,  "500ms" → 0.5,  "2" → 2 (a bare number means seconds).  Bad → NaN.
function seconds(value: string): number {
  if (value.endsWith("ms")) return Number(value.slice(0, -2)) / 1000;
  if (value.endsWith("s")) return Number(value.slice(0, -1));
  return Number(value);
}

// Understand one command (language v2) and run it.
//   text: "box1 spin 4 for=2s"      by: who sent it ("ai" from the player, "you" from the command box)
// Returns true if it worked, false if it was rejected.
export function runCommand(text: string, by: "ai" | "you"): boolean {
  // 1. SHAPE: text → Command (the parser knows nothing about specific verbs)
  const parsed = parseCommand(text);
  if (!parsed.ok) {
    console.error(`Rejected "${text}": ${parsed.error}`);
    return false;
  }
  const cmd = parsed.command;
  console.log("parsed:", cmd);           // TEMPORARY: see the Command object for anything typed

  // 2. MEANING: for now only "spin" is supported, until the engine learns more verbs
  if (cmd.verb === "spin") {
    const speed = Number(cmd.main);                                 // spin's one unlabeled value
    if (isNaN(speed)) {
      console.error(`Rejected "${text}": spin needs a number, like "spin 4"`);
      return false;
    }
    const duration = cmd.options.for !== undefined ? seconds(cmd.options.for) : undefined;
    if (duration !== undefined && (isNaN(duration) || duration <= 0)) {
      console.error(`Rejected "${text}": for= must be a positive time, like for=2s`);
      return false;
    }
    command(cmd.target, "spin", speed, duration, by);
    return true;
  }

  console.warn(`Not supported yet: verb "${cmd.verb}" (parsed fine, the engine can't do it yet)`);
  return false;
}

//BUFFER
// The waiting room: text that arrived but hasn't been handled yet.
    let buffer = "";
         type Item =
  | { kind: "text"; text: string }      // speech to show
  | { kind: "command"; text: string };  // a body signal to fire
    const queue: Item[] = [];
// Call when a new reply starts, so leftovers from the last one don't leak in.
    export function startStream() {
    buffer = "";
     queue.length =0;
     const el = document.getElementById("subtitles");
if (el) el.textContent = "";         // = replaces with nothing
    }

//Feed: arrange the streamed pieces into commands and speech, for the player to imitate play(run the command())on the queue
    // Call with every piece that arrives from the stream.
    export function feed(piece: string) {
   
    
          
    buffer += piece;  //the command extraction  
                       // 1. add the piece to the waiting room

    while (true) {                            // keep going: one piece can hold several commands
        const start = buffer.indexOf("[");      // where does a command begin? (-1 = none)

        if (start === -1) { 
            //say(buffer)                    // no command at all → it's all speech
        queue.push({ kind:"text", text: buffer });  // send it out
        buffer = "";
        return;                               // done until the next piece arrives
        }

        if (start > 0) {                        // there's speech BEFORE the "["
        //say(buffer.slice(0, start));          //   send that part out
        queue.push({kind: "text", text:buffer.slice(0,start)})
        buffer = buffer.slice(start);         //   now the buffer starts exactly at "["
        }

        const end = buffer.indexOf("]");        // is the command complete?
        if (end === -1) return;                 // no "]" yet → leave it waiting for more pieces

        //runCommand(buffer.slice(1, end));       // the text BETWEEN "[" and "]" → "box1 spin 2"
        queue.push({kind: "command", text: buffer.slice(1,end)})
        buffer = buffer.slice(end + 1);         // keep only what comes after "]", then loop again
        
    }
    
    }

    // Call when the stream finishes.
    export function endStream() {
    if (buffer) console.warn("stream ended mid-command:", buffer);   // a "[" that never closed
    buffer = "";
    }

    // The text channel. For now it just logs. Later: subtitles and voice.
    function say(text: string) {
    if (text.trim()) console.log("say:", text);   // skip pieces that are only spaces
    const el = document.getElementById("subtitles");
    if (el) el.textContent += text;
    }
    //--



// ── The player: hands out queue items at human reading speed ──
const CHARS_PER_SECOND = 15;
let waitLeft = 0;                       // the countdown (seconds); outside the function, so it survives

export function play(dt: number) {
  if (waitLeft > 0) {                   // 1. still reading the last text?
    waitLeft -= dt;                     //    count down by the real time that passed
    return;                             //    "not yet"
  }
  const item = queue.shift();           // 2. take the next item out of the line
  if (!item) return;                    //    empty → nothing to do

  if (item.kind === "command") {        // 3. command → do it now
    runCommand(item.text, "ai");          // the AI's command//# By the ai, while player imitates the ai's speech
  } else {                              // 4. text → show it, start the countdown
    say(item.text);
    waitLeft = item.text.length / CHARS_PER_SECOND;
  }
}