import { spawn } from "child_process";
import path from "path";
import { fileURLToPath } from "url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const standaloneDir = path.join(root, ".next", "standalone");
const server = path.join(standaloneDir, "server.js");

process.env.PORT = process.env.PORT ?? process.env.MAWELL_PORT ?? "3100";
process.env.HOSTNAME = process.env.HOSTNAME ?? "0.0.0.0";
process.env.NODE_ENV = process.env.NODE_ENV ?? "production";

const child = spawn(process.execPath, [server], {
  stdio: "inherit",
  env: process.env,
  cwd: standaloneDir,
});

child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  process.exit(code ?? 1);
});
