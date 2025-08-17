import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { initializeTelegramBot, bot } from "./telegram";
import { setupPerformanceOptimizations } from "./performance";

const app = express();

// Setup performance optimizations first
const { monitor, queryOptimizer, memoryMonitor } = setupPerformanceOptimizations(app);

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  const server = await registerRoutes(app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = parseInt(process.env.PORT || '5000', 10);
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, () => {
    log(`serving on port ${port}`);

    // Initialize ML Fraud Detection System
    import("./ml-init.ts").then(({ initializeMLFraudSystem }) => {
      initializeMLFraudSystem();
    }).catch(error => {
      console.error("ML system initialization failed:", error);
    });
    
    // Initialize Telegram bot after server starts
    initializeTelegramBot().then(async () => {
      // Set up webhook for production deployment
      if (process.env.NODE_ENV === 'production') {
        const webhookUrl = process.env.REPLIT_DOMAINS 
          ? `https://${process.env.REPLIT_DOMAINS.split(',')[0]}/api/telegram/webhook`
          : 'https://your-deployment-url.replit.app/api/telegram/webhook';
        
        try {
          await bot.setWebHook(webhookUrl);
          console.log(`✅ Webhook set to: ${webhookUrl}`);
        } catch (error) {
          console.error('❌ Failed to set webhook:', error);
        }
      } else {
        console.log('🔄 Development mode: Using polling');
      }
    }).catch(console.error);
  });
})();
