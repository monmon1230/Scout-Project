const http = require("http");

const token = "token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwiZW1haWwiOiJtaW5hQGdtYWlsLmNvbSIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwiZW1haWwiOiJtaW5hQGdtYWlsLmNvbSIsInJvbGUiOiJvd25lciIsImlzX3ZlcmlmaWVkIjp0cnVlLCJpYXQiOjE3ODM0NTM3OTUsImV4cCI6MTc4NDA1ODU5NX0.R89lMFm2luGsiqiJ5Rhp45KWqqlYh8kk0GWBb7zzyDM";

const options = {
  hostname: "localhost",
  port: 3000,
  path: "/api/chat/groups",
  method: "GET",
  headers: {
    "Cookie": token
  }
};

const req = http.request(options, (res) => {
  console.log("Status Code:", res.statusCode);
  let data = "";
  res.on("data", (chunk) => data += chunk);
  res.on("end", () => {
    try {
      console.log("Response Body:", JSON.parse(data));
    } catch (e) {
      console.log("Response Raw:", data);
    }
  });
});

req.on("error", (e) => {
  console.error("Request failed:", e);
});

req.end();
