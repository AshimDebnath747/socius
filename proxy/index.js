import http from "http";
import express from "express";
import { config } from "./src/config.js";
import { createProxies } from "./src/proxies.js";

const app = express();

app.get("/health", (req, res) => {
  res.json({ status: "Proxy is running" });
});

const { apiAndUploadsProxy, socketProxy, frontendProxy } = createProxies({
  backendUrl: config.backendUrl,
  frontendUrl: config.frontendUrl,
});

// Order matters: backend API/uploads & Socket.IO before frontend catch-all
app.use(apiAndUploadsProxy);
app.use(socketProxy);
app.use("/", frontendProxy);

const server = http.createServer(app);
server.on("upgrade", socketProxy.upgrade);

server.listen(config.port, "0.0.0.0", () => {
  console.log(`Proxy running on port ${config.port}`);
});
