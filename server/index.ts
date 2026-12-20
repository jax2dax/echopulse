import http from "node:http";

const PORT = 3003;

// createServer takes a function that runs for EVERY request that arrives.
//   req = the request (what the browser asked for: req.url, req.method...)
//   res = the response (what we send back)
const server = http.createServer((req, res) => {
  if (req.url === "/api/hello") {
    // TODO: send back the text "hello from the server" and finish (res.end)
    res.end("hello from the server");
} else {
    // TODO: set res.statusCode to 404, then finish with res.end()
  }
});

// Start waiting for requests on port 3003.
server.listen(PORT, () => {
  console.log(`server on http://localhost:${PORT}`);
});