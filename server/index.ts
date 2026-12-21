import http from "node:http";
import { streamReply } from "./models/openai.ts";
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
      for await (const chunk of streamReply("Say hello in one short sentence.")) {
        res.write(chunk);
      }
      res.end();
      /*
      for await (const chunk of streamReply()) {
      */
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