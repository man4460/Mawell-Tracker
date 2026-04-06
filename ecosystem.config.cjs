const fs = require("fs");
const path = require("path");

try {
  require("dotenv").config({ path: path.join(__dirname, "mawell-dashboard/.env") });
  require("dotenv").config({ path: path.join(__dirname, "mawell-dashboard/.env.local") });
} catch {
  /* optional */
}

const dashboard = path.join(__dirname, "mawell-dashboard");
const standaloneRoot = path.join(dashboard, ".next", "standalone");
const standaloneFlat = path.join(standaloneRoot, "server.js");
const standaloneNested = path.join(standaloneRoot, "mawell-dashboard", "server.js");
const standalone = fs.existsSync(standaloneNested)
  ? path.dirname(standaloneNested)
  : path.dirname(standaloneFlat);

const logsDir = path.join(__dirname, "logs");
const port = process.env.MAWELL_PORT || process.env.PORT || "3100";

module.exports = {
  apps: [
    {
      name: "mawell-dashboard",
      cwd: standalone,
      script: "server.js",
      interpreter: "node",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      watch: false,
      max_memory_restart: "512M",
      env: {
        NODE_ENV: "production",
        PORT: port,
        HOSTNAME: "0.0.0.0",
        MAWELL_DB: process.env.MAWELL_DB || path.join(dashboard, "data", "mawell.db"),
        MAWELL_SESSION_SECRET: process.env.MAWELL_SESSION_SECRET || "",
      },
      error_file: path.join(logsDir, "pm2-error.log"),
      out_file: path.join(logsDir, "pm2-out.log"),
      merge_logs: true,
      time: true,
    },
  ],
};
