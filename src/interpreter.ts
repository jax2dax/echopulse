import { command } from "./engine";

// Understand one command like "box1 spin 2" and run it.
// Returns true if it worked, false if the text was bad.
//# UNnderstands the command: Parse 
// Accepts "id action value" or "id action value for Ns".
export function runCommand(text: string): boolean {
  const parts = text.trim().split(/\s+/);

  // 1. Only 3 or 5 parts are allowed.
  if (parts.length !== 3 && parts.length !== 5) {
    console.error("Invalid command. Expected: id action value [for Ns]");
    return false;
  }

  // 2. The value must be a number.
  if (isNaN(Number(parts[2]))) {
    console.error("Invalid value. Expected a number.");
    return false;
  }

  // 3. Optional duration: "for 2s" → 2
  let duration: number | undefined = undefined;           // starts as "no duration"
  if (parts.length === 5) {
    if (parts[3] !== "for" || !parts[4].endsWith("s")) {
      console.error("Invalid duration. Expected: for <number>s");
      return false;
    }
    duration = Number(parts[4].slice(0, -1));             // "2s" → "2" → 2  (5 parts = index 0..4)
    if (isNaN(duration) || duration <= 0) {
      console.error("Invalid duration. Must be a positive number of seconds.");
      return false;
    }
  }

  // 4. All checks passed. Only NOW run it (with the duration, if any).
  command(parts[0], parts[1], Number(parts[2]), duration);
  return true;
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
    runCommand(item.text);
  } else {                              // 4. text → show it, start the countdown
    say(item.text);
    waitLeft = item.text.length / CHARS_PER_SECOND;
  }
}