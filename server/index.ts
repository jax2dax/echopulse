import http from "node:http";

const PORT = 3003;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const FAKE_REPLY = [
  "Hello! ", "Let me ", "show you ", "something. ",
  "[box1 spin 2] ",
  "See, ", "it's spinning. ", "Now faster— ",
  "[box1 spin 6] ",
  "and now ", "I'll stop it. ",
  "[box1 spin 0]",
];
// createServer takes a function that runs for EVERY request that arrives.
//   req = the request (what the browser asked for: req.url, req.method...)
//   res = the response (what we send back)
const server = http.createServer(async (req, res) => {
  if (req.url === "/api/hello") {
    // TODO: send back the text "hello from the server" and finish (res.end)
    res.end("hello from the server");
} 
else if(req.url === "/api/stream") {
     res.setHeader("Content-Type", "text/plain; charset=utf-8")
     // a helper that waits ms milliseconds

for(const chunk of FAKE_REPLY) {
  res.write(chunk);
  await sleep(500);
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