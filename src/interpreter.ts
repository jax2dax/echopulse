import { command } from "./engine";

// Understand one command like "box1 spin 2" and run it.
// Returns true if it worked, false if the text was bad.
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

