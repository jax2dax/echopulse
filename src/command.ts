// ─────────────────────────────────────────────────────────────────────────────
// Command language v2: the shared contract between all departments.
//
//   [~? target verb value? key=value key=value ...]
//
//   ~          optional: background channel (fire immediately, not anchored to words)
//   target     cake1 | tower1.top | @food (a group) | camera | scene
//   verb       what to do: create, move, paint, spin, ...
//   value      at most ONE unlabeled value, the verb's obvious one (create box, spin 4)
//   key=value  everything else, labeled, any order (at=0,1,0 over=2s color=pink)
//
// This file only checks the SHAPE. Whether a verb or key makes sense is the engine's job.
// ─────────────────────────────────────────────────────────────────────────────

// 1. THE CONTRACT: what a command looks like once it's understood.
export type Command = {
  background: boolean;              // true if it started with "~"
  target: string;                   // who it's about
  verb: string;                     // what to do
  main?: string;                    // the one unlabeled value, if any
  options: Record<string, string>;  // every key=value pair, e.g. { at: "0,1,0", over: "2s" }
};

// 2. THE RESULT: either a good command, or a clear reason why not.
export type ParseResult =
  | { ok: true; command: Command }
  | { ok: false; error: string };

// 3. TOKENIZE: split the text into words, but keep "quoted text" together.
//    'sign1 text to="Welcome Home"'  →  ["sign1", "text", 'to="Welcome Home"']
function tokenize(text: string): string[] | null {
  const quotes = text.match(/"/g) ?? [];
  if (quotes.length % 2 !== 0) return null;        // an odd number of " means one never closed

  // A token = a run of non-space characters and/or "quoted parts" stuck together.
  return text.match(/(?:[^\s"]+|"[^"]*")+/g) ?? [];
}

// VALUE HELPERS: turn value text into numbers (shared by every verb).
// "2s" → 2,  "500ms" → 0.5,  "2" → 2 (a bare number means seconds).  Bad → NaN.
export function seconds(value: string): number {
  if (value.endsWith("ms")) return Number(value.slice(0, -2)) / 1000;
  if (value.endsWith("s")) return Number(value.slice(0, -1));
  return Number(value);
}

// 4. PATTERNS: what a valid target, verb and key look like.
//    ^ = start, $ = end, [a-z] = a letter, \w = letter/digit/_, * = repeat, (…)* = optional repeats
const TARGET = /^(@[a-z][\w-]*|[a-z][\w-]*(\.[a-z][\w-]*)*)$/i;   // cake1, tower1.top, @food
const VERB = /^[a-z][a-z-]*$/;                                    // move, look-at
const KEY = /^[a-z][a-z-]*$/;                                     // at, over, look-at

// 5. PARSE: text → Command (or an error reason).
export function parseCommand(raw: string): ParseResult {
  // 5a. Background marker
  let text = raw.trim();
  let background = false;
  if (text.startsWith("~")) {
    background = true;
    text = text.slice(1).trim();                    // drop the "~"
  }

  // 5b. Split into tokens
  const tokens = tokenize(text);
  if (!tokens) return { ok: false, error: "unbalanced quotes" };
  if (tokens.length < 2) return { ok: false, error: "need at least: target verb" };

  // 5c. The first two tokens are always target and verb
  const [target, verb, ...rest] = tokens;
  if (!TARGET.test(target)) return { ok: false, error: `bad target "${target}"` };
  if (!VERB.test(verb)) return { ok: false, error: `bad verb "${verb}"` };

  // 5d. Every remaining token is either key=value, or THE one unlabeled value
  let main: string | undefined;
  const options: Record<string, string> = {};

  for (const token of rest) {
    const eq = token.indexOf("=");
    const isLabeled = eq > 0 && !token.startsWith('"');

    if (isLabeled) {
      const key = token.slice(0, eq);               // before "="
      const value = token.slice(eq + 1);            // after "="
      if (!KEY.test(key)) return { ok: false, error: `bad key "${key}"` };
      if (value === "") return { ok: false, error: `empty value for "${key}"` };
      if (key in options) return { ok: false, error: `duplicate key "${key}"` };
      options[key] = value;
    } else {
      if (main !== undefined) return { ok: false, error: `more than one unlabeled value ("${main}", "${token}")` };
      if (Object.keys(options).length > 0) return { ok: false, error: `unlabeled value "${token}" must come right after the verb` };
      main = token;
    }
  }

  return { ok: true, command: { background, target, verb, main, options } };
}
