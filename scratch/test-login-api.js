const http = require("http");

async function runTest() {
  console.log("1. Sending login request to /api/login...");
  
  const loginData = JSON.stringify({
    email: "mina@gmail.com",
    password: "123456"
  });

  const loginOptions = {
    hostname: "localhost",
    port: 3000,
    path: "/api/login",
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Content-Length": loginData.length
    }
  };

  const loginRes = await new Promise((resolve, reject) => {
    const req = http.request(loginOptions, (res) => {
      let data = "";
      res.on("data", (chunk) => data += chunk);
      res.on("end", () => {
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: JSON.parse(data)
        });
      });
    });
    req.on("error", reject);
    req.write(loginData);
    req.end();
  });

  console.log("Login Status:", loginRes.statusCode);
  console.log("Login Headers:", loginRes.headers);
  console.log("Login Body:", loginRes.body);

  const cookieHeader = loginRes.headers["set-cookie"];
  if (!cookieHeader) {
    console.error("No cookie returned!");
    return;
  }

  // Extract the token cookie value
  const cookieVal = cookieHeader[0].split(";")[0];
  console.log("\n2. Sending GET request to / with cookie:", cookieVal);

  const homeOptions = {
    hostname: "localhost",
    port: 3000,
    path: "/",
    method: "GET",
    headers: {
      "Cookie": cookieVal
    }
  };

  const homeRes = await new Promise((resolve, reject) => {
    const req = http.request(homeOptions, (res) => {
      resolve({
        statusCode: res.statusCode,
        headers: res.headers
      });
    });
    req.on("error", reject);
    req.end();
  });

  console.log("Home Page Status:", homeRes.statusCode);
  console.log("Home Page Headers:", homeRes.headers);
}

runTest().catch(console.error);
