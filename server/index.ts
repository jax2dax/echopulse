import http from "node:http";
import { streamReply } from "./models/openai.ts";
import { INTRODUCTION } from "./introduction.ts";
if (!process.env.OPENAI_API_KEY) {
  console.error("❌ OPENAI_API_KEY missing. Check .env");
  process.exit(1);   // stop the server: no point running without a key
}
console.log("✅ OpenAI key loaded");
const PORT = 3003;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));



const server = http.createServer(async (req, res) => {
  if (req.url === "/api/hello") {
    // TODO: send back the text "hello from the server" and finish (res.end)
    res.end("hello from the server");
} 
else if(req.url === "/api/stream") {
     res.setHeader("Content-Type", "text/plain; charset=utf-8")
  
//send chuncks imitate ai
      for await (const chunk of streamReply(INTRODUCTION, "Say hello in one short sentence.")) {
        res.write(chunk);
      }
      res.end();
      
}

//# STREAM the inputted message itself
  else if (req.method === "POST" && req.url === "/api/chat") {
    // 1. collect the body and unpack it
    let body = "";
    for await (const chunk of req) body += chunk;
    const { message } = JSON.parse(body);

    // 2. never trust input: the message must be text
    if (typeof message !== "string" || message.trim() === "") {
      res.statusCode = 400;            // 400 = "your request was bad"
      res.end("message must be non-empty text");
      return;
    }

    // 3. stream the model's reply back, same as before
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    for await (const piece of streamReply(INTRODUCTION, message)) {
      res.write(piece);
    }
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