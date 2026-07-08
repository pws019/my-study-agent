import alchemy from "alchemy";
import { Worker, KVNamespace, Assets } from "alchemy/cloudflare";
import { config } from "dotenv";

config({ path: "./.env" });
config({ path: "../../apps/web/.env" });
config({ path: "../../apps/server/.env" });

import fs from "node:fs";
import path from "node:path";

const app = await alchemy("my-study-agent");

export const agentKV = await KVNamespace("agent-memory-kv", {
  title: `${app.name}-${app.stage}-memory-kv`,
  adopt: true,
});

// 🌟 冷启动保护：防止首次本地开发因未编译前端导致 build/client 目录不存在而崩溃
const webBuildPath = path.resolve(import.meta.dirname, "../../apps/web/build/client");
if (!fs.existsSync(webBuildPath)) {
  fs.mkdirSync(webBuildPath, { recursive: true });
  fs.writeFileSync(path.join(webBuildPath, "index.html"), "<!-- Bootstrapping Assets -->");
}

export const webAssets = await Assets({
  path: "../../apps/web/build/client",
});

export const server = await Worker("server", {
  name: "my-study-agent",
  cwd: "../../apps/server",
  entrypoint: "src/index.ts",
  compatibility: "node",
  url: true,
  bindings: {
    CORS_ORIGIN: alchemy.env.CORS_ORIGIN!,
    GEMINI_API_KEY: alchemy.secret(process.env.GEMINI_API_KEY),
    KV: agentKV,
    ASSETS: webAssets,
  },
  assets: {
    not_found_handling: "single-page-application",
    run_worker_first: app.stage === "dev",
  },
  domains: ["agent.doyouadoreme.online"],
  dev: {
    port: 3000,
  },
});

console.log(`Server URL (Custom): https://agent.doyouadoreme.online`);
console.log(`Server URL (Default): ${server.url}`);

await app.finalize();
