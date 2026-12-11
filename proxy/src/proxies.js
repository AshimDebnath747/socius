import { createProxyMiddleware } from "http-proxy-middleware";

const createBackendErrorHandler = (label, statusMessage) => (err, req, res) => {
  console.error(`${label} proxy error:`, err.message);
  if (res && typeof res.status === "function" && !res.headersSent) {
    res.status(502).json({ message: statusMessage });
  } else if (res && typeof res.end === "function" && !res.writableEnded) {
    res.end();
  }
};

export const createProxies = ({ backendUrl, frontendUrl }) => {
  const apiAndUploadsProxy = createProxyMiddleware({
    target: backendUrl,
    changeOrigin: true,
    cookieDomainRewrite: "",
    pathFilter: ["/api", "/uploads"],
    on: {
      proxyReq: (proxyReq, req) => {
        console.log("Backend HTTP:", req.originalUrl);
      },
      error: createBackendErrorHandler("Backend", "Backend unavailable"),
    },
  });

  const socketProxy = createProxyMiddleware({
    target: backendUrl,
    changeOrigin: true,
    ws: true,
    cookieDomainRewrite: "",
    pathFilter: "/socket.io",
    on: {
      proxyReq: (proxyReq, req) => {
        console.log("Socket.IO:", req.originalUrl);
      },
      error: createBackendErrorHandler("Socket.IO", "Socket server unavailable"),
    },
  });

  const frontendProxy = createProxyMiddleware({
    target: frontendUrl,
    changeOrigin: true,
    on: {
      proxyReq: (proxyReq, req) => {
        console.log("Frontend:", req.originalUrl);
      },
      error: (err, req, res) => {
        console.error("Frontend proxy error:", err.message);
        if (res && typeof res.status === "function" && !res.headersSent) {
          res.status(502).send("Frontend unavailable");
        }
      },
    },
  });

  return { apiAndUploadsProxy, socketProxy, frontendProxy };
};
