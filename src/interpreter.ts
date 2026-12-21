import { command } from "./engine";

// Understand one command like "box1 spin 2" and run it.
// Returns true if it worked, false if the text was bad.
//# UNnderstands the command: Parse 
export function runCommand(text: string): boolean {
  const parts = text.trim().split(/\s+/);
  // ...your two checks, but each one does `return false;` instead of `return;`
  // ...then call command(...) and `return true;`
   if(parts.length !== 3) {
          console.error("Invalid command. Expected 3 parts: id action value");
          return false;
        }
        if(parts[2] == undefined || isNaN(Number(parts[2]))) {
          console.error("Invalid value. Expected a number.");
          return false;
        } 
        command(parts[0],parts[1], Number(parts[2]));
        return true;
}

//BUFFER
// The waiting room: text that arrived but hasn't been handled yet.
    let buffer = "";

// Call when a new reply starts, so leftovers from the last one don't leak in.
    export function startStream() {
    buffer = "";
    }

    // Call with every piece that arrives from the stream.
    export function feed(piece: string) {
    buffer += piece;                          // 1. add the piece to the waiting room

    while (true) {                            // keep going: one piece can hold several commands
        const start = buffer.indexOf("[");      // where does a command begin? (-1 = none)

        if (start === -1) {                     // no command at all → it's all speech
        say(buffer);
        buffer = "";
        return;                               // done until the next piece arrives
        }

        if (start > 0) {                        // there's speech BEFORE the "["
        say(buffer.slice(0, start));          //   send that part out
        buffer = buffer.slice(start);         //   now the buffer starts exactly at "["
        }

        const end = buffer.indexOf("]");        // is the command complete?
        if (end === -1) return;                 // no "]" yet → leave it waiting for more pieces

        runCommand(buffer.slice(1, end));       // the text BETWEEN "[" and "]" → "box1 spin 2"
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
    }