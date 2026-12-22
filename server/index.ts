import http from "node:http";
import { streamReply } from "./models/openai.ts";
import { INTRODUCTION } from "./introduction.ts";
if (!process.env.OPENAI_API_KEY) {
  console.error("❌ OPENAI_API_KEY missing. Check .env");
  process.exit(1);   // stop the server: no point running without a key
}
console.log("✅ OpenAI key loaded");
const PORT = 3003;

//#memory
type Message = { role: "user" | "assistant"; content: string; time: number };
const history: Message[] = [];
const server = http.createServer(async (req, res) => {
  if (req.url === "/api/hello") {
    // TODO: send back the text "hello from the server" and finish (res.end)
    res.end("hello from the server");
} 
//# STREAM the inputted message itself
  else if (req.method === "POST" && req.url === "/api/chat") {
    // 1. collect the body and unpack it
    let body = "";
    for await (const chunk of req) body += chunk;
    const { message } = JSON.parse(body);
     // 3. remember what the person said (BEFORE asking the model)
    

    // 2. never trust input: the message must be text
    if (typeof message !== "string" || message.trim() === "") {
      res.statusCode = 400;            // 400 = "your request was bad"
      res.end("message must be non-empty text");
      return;
    }
    //# the coming message frmo the browser saved to the history array
    history.push({ role: "user", content: message, time: Date.now() });
    // 3. stream the model's reply back, same as before
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    let fullReply = ""; //collect the models answer(pieces) for every request
    for await (const piece of streamReply(INTRODUCTION, history)) {
      fullReply += piece;   // remember the model's reply (AFTER asking it)
      res.write(piece);
    }
    //# push the models full answer per cycle to the history array
    history.push({ role: "assistant", content: fullReply, time: Date.now() });
    res.end();
  }
else {
    // TODO: set res.statusCode to 404, then finish with res.end()
    res.statusCode = 404;
    res.end("Not found");
}
});

// Start waiting for requests on port 3003.
server.listen(PORT, () => {
  console.log(`server on http://localhost:${PORT}`);
});



/*
history.push(...)
your message arrives
   │
   ├─ 1. check it's valid
   ├─ 2. history.push(user: your message)            ← add your turn
   ├─ 3. send INTRODUCTION + the WHOLE history to the model
   ├─ 4. pieces stream back:
   │        each piece → glued onto fullReply  AND  forwarded to the browser
   ├─ 5. stream ends → history.push(assistant: fullReply)   ← add its turn
   └─ 6. end the response
*/