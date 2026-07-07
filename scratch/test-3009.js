const http = require("http");

const token = "token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwiZW1haWwiOiJtaW5hQGdtYWlsLmNvbSIsInJvbGUiOiJvd25lciIsImlzX3ZlcmlmaWVkIjp0cnVlLCJpYXQiOjE3ODM0NTI4MjUsImV4cCI6MTc4NDA1NzYyNX0.JB4eCODES9W4Bti5TPsQCqGz4o6EbMUUq0k4Uw7ySS4";

const options = {
  hostname: "localhost",
  port: 3009,
  path: "/",
  method: "GET",
  headers: {
    "Cookie": token
  }
};

const req = http.request(options, (res) => {
  console.log("Status Code:", res.statusCode);
  console.log("Headers:", res.headers);
});

req.on("error", (e) => {
  console.error("Request failed:", e);
});

req.end();
