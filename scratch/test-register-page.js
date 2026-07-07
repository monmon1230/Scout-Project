const http = require("http");

const options = {
  hostname: "localhost",
  port: 3000,
  path: "/register",
  method: "GET"
};

const req = http.request(options, (res) => {
  console.log("Register Page Status Code:", res.statusCode);
  console.log("Location (if redirected):", res.headers.location);
});

req.on("error", (e) => {
  console.error("Request failed:", e);
});

req.end();
