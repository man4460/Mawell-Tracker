import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const staticSrc = path.join(root, ".next", "static");
const staticDest = path.join(root, ".next", "standalone", ".next", "static");

if (!fs.existsSync(path.join(root, ".next", "standalone", "server.js"))) {
  console.warn("copy-standalone-assets: ข้าม — ยังไม่มี .next/standalone (รัน next build ก่อน)");
  process.exit(0);
}

if (!fs.existsSync(staticSrc)) {
  console.warn("copy-standalone-assets: ไม่พบ .next/static");
  process.exit(0);
}

fs.mkdirSync(path.dirname(staticDest), { recursive: true });
fs.rmSync(staticDest, { recursive: true, force: true });
fs.cpSync(staticSrc, staticDest, { recursive: true });
console.log("copy-standalone-assets: คัดลอก .next/static → .next/standalone/.next/static แล้ว");
