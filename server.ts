import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";

const app = express();
const PORT = 3000;

// Force a typical desktop user agent so that web.whatsapp.com thinks it is loaded inside a desktop browser
const DESKTOP_USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";

// A custom full-stack secure proxy for WhatsApp Web
app.use((req, res, next) => {
  if (req.url.startsWith("/proxy-wa")) {
    return next();
  }
  
  // Check if this request is specifically generated from within the WhatsApp Web Proxy (nested iframe)
  const hasProxyCookie = req.headers.cookie && req.headers.cookie.includes("inside_wa_proxy=true");
  const hasProxyReferer = req.headers.referer && req.headers.referer.includes("/proxy-wa");
  const isInsideProxy = !!(hasProxyCookie || hasProxyReferer);

  // Define exactly what files are part of our local React PWA
  const isLocalReactPath = 
    req.url === "/" ||
    req.url.startsWith("/index.html") ||
    req.url.startsWith("/src/") ||
    req.url.startsWith("/node_modules/") ||
    req.url.startsWith("/@vite/") ||
    req.url.startsWith("/@react/") ||
    req.url.startsWith("/@id/") ||
    req.url.startsWith("/assets/"); // Vite standard assets output

  if (isInsideProxy && !isLocalReactPath) {
    // Force reroute to WhatsApp Web proxy so that all sub-assets (including service workers, scripts, config, etc.) are correctly fetched from web.whatsapp.com
    req.url = `/proxy-wa${req.url}`;
  }
  
  next();
});

app.all("/proxy-wa*", async (req, res) => {
  try {
    // Extract the relative path and query parameters
    const relativePathAndQuery = req.url.slice("/proxy-wa".length) || "/";
    const targetUrl = `https://web.whatsapp.com${relativePathAndQuery}`;

    // Prepare request headers to bypass security restrictions
    const headers: Record<string, string> = {
      "user-agent": DESKTOP_USER_AGENT,
      "accept-language": "ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7",
    };

    // Forward ONLY essential client headers to prevent triggering Cloudflare/WhatsApp proxy/scraping firewalls
    const allowedHeaders = ["cookie", "content-type", "accept", "accept-language", "cache-control", "pragma", "sec-fetch-dest", "sec-fetch-mode", "sec-fetch-site"];
    for (const [key, value] of Object.entries(req.headers)) {
      const lowerKey = key.toLowerCase();
      if (allowedHeaders.includes(lowerKey) && value && typeof value === "string") {
        headers[lowerKey] = value;
      }
    }

    // Set cookie to identify that the browser is inside the WhatsApp Web custom proxy sandbox
    res.cookie("inside_wa_proxy", "true", { path: "/", maxAge: 365 * 24 * 60 * 60 * 1000, sameSite: "lax" });

    // Prepare request body for non-GET methods
    let body: any = undefined;
    if (req.method !== "GET" && req.method !== "HEAD") {
      const chunks: Buffer[] = [];
      await new Promise<void>((resolve, reject) => {
        req.on("data", (chunk) => chunks.push(chunk));
        req.on("end", () => resolve());
        req.on("error", (err) => reject(err));
      });
      if (chunks.length > 0) {
        body = Buffer.concat(chunks);
      }
    }

    // Use AbortController for a 15-second timeout to prevent the server from hanging and triggering the platform's reboot page
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    // Call WhatsApp Web server-to-server
    const remoteResponse = await fetch(targetUrl, {
      method: req.method,
      headers: headers,
      body: body,
      redirect: "manual", // Prevent automatic redirect follow to capture headers/session cookies
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    // Handle redirects gracefully (like if Whatsapp tries to redirect on login/setup)
    if (remoteResponse.status >= 300 && remoteResponse.status < 400) {
      const location = remoteResponse.headers.get("location");
      if (location) {
        // Rewrite location to stay inside our proxy
        const proxiedLocation = location.replace("https://web.whatsapp.com", "/proxy-wa");
        res.setHeader("Location", proxiedLocation);
      }
      res.status(remoteResponse.status).end();
      return;
    }

    // Copy remote response headers, stripping security controls that block nesting inside iframe
    remoteResponse.headers.forEach((value, key) => {
      const lowerKey = key.toLowerCase();
      if (
        !["content-security-policy", "x-frame-options", "frame-ancestors", "content-encoding", "transfer-encoding"].includes(
          lowerKey
        )
      ) {
        // Rewrite Set-Cookie to bypass SameSite/Secure/Domain limitations and save session on local container URL
        if (lowerKey === "set-cookie") {
          let processedCookie = value;
          // Strip domain restriction so browser saves it to current PWA hosting domain (Crucial for session persistence!)
          processedCookie = processedCookie.replace(/domain=\s*[^;]+/gi, "");
          // Rewrite SameSite to Lax to keep cookies readable in our PWA container/iframe
          processedCookie = processedCookie.replace(/SameSite=\s*None/gi, "SameSite=Lax");
          // Remove "Secure;" so session works perfectly even under clean HTTP localhost testing
          processedCookie = processedCookie.replace(/secure\s*;/gi, "");
          
          res.append("Set-Cookie", processedCookie);
        } else {
          res.setHeader(key, value);
        }
      }
    });

    // Set permissive CORS and Iframe controls
    res.setHeader("X-Frame-Options", "ALLOWALL");
    res.setHeader(
      "Content-Security-Policy",
      "frame-ancestors *; default-src * 'unsafe-inline' 'unsafe-eval' data: blob:; connect-src * wss: ws:;"
    );
    res.setHeader("Access-Control-Allow-Origin", "*");

    // Send status
    res.status(remoteResponse.status);

    // Process output content-type
    const contentType = remoteResponse.headers.get("content-type") || "";
    if (contentType.includes("html") || contentType.includes("javascript")) {
      let text = await remoteResponse.text();
      // Inject meta viewport and optimize styles for standard desktop mode to fit compact mobile shells
      if (contentType.includes("html")) {
        // Scale desktop view down or optimize viewport
        const stylesToInject = `
          <meta name="viewport" content="width=device-width, initial-scale=0.85, maximum-scale=1.0, user-scalable=yes">
          <style>
            /* WhatsApp Web mobile wrapping quality-of-life adjustments */
            body {
              background-color: #0c1317 !important;
            }
            #app {
              height: 100% !important;
              width: 100% !important;
            }
          </style>
          <script id="pwa-ua-spoof-engine">
            (function() {
              const targetUA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36";
              const targetPlatform = "Win32";
              try {
                Object.defineProperty(navigator, 'userAgent', {
                  get: function() { return targetUA; },
                  configurable: true
                });
                Object.defineProperty(navigator, 'platform', {
                  get: function() { return targetPlatform; },
                  configurable: true
                });
                Object.defineProperty(navigator, 'appVersion', {
                  get: function() { return "5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"; },
                  configurable: true
                });
                if (navigator.userAgentData) {
                  Object.defineProperty(navigator, 'userAgentData', {
                    get: function() { return undefined; },
                    configurable: true
                  });
                }
              } catch (e) {
                console.warn("UA Spoofing Error:", e);
              }
            })();
          </script>
        `;
        text = text.replace("<head>", `<head>${stylesToInject}`);
      }
      res.send(text);
    } else {
      // Binary content proxy (images, audio, etc)
      const arrayBuffer = await remoteResponse.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      res.send(buffer);
    }
  } catch (err: any) {
    console.error("Proxy transmission failure:", err);
    if (err.name === "AbortError") {
      res.status(504).send("Timeout reaching web.whatsapp.com. Tap 'Refresh session' to reload.");
    } else {
      res.status(500).send("Proxy transmission failed. Please make sure web.whatsapp.com is reachable.");
    }
  }
});

// Setup dev server or static file compiler
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    // SPA routing fallback
    app.get("*", (req, res, next) => {
      if (req.url.startsWith("/api") || req.url.startsWith("/proxy-wa")) {
        return next();
      }
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[WhatsApp Web Utility Server] Booted and active on http://0.0.0.0:${PORT}`);
  });
}

startServer();
