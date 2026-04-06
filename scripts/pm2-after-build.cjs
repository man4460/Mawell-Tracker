const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
process.chdir(root);

fs.mkdirSync(path.join(root, "logs"), { recursive: true });

try {
  execSync("npx pm2 describe mawell-dashboard", { stdio: "pipe" });
  execSync("npx pm2 reload ecosystem.config.cjs --update-env", { stdio: "inherit" });
} catch {
  execSync("npx pm2 start ecosystem.config.cjs", { stdio: "inherit" });
}
