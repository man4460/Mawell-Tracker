import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const server = path.join(root, ".next", "standalone", "server.js");

if (!fs.existsSync(server)) {
  console.error("ยังไม่มี production build — รันก่อน: npm run build");
  process.exit(1);
}
