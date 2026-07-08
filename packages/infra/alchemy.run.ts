import alchemy from "alchemy";
import { Worker, KVNamespace, Assets } from "alchemy/cloudflare";
import { config } from "dotenv";

config({ path: "./.env" });
config({ path: "../../apps/web/.env" });
config({ path: "../../apps/server/.env" });

const app = await alchemy("my-study-agent");

export const agentKV = await KVNamespace("agent-memory-kv", {
  title: `${app.name}-${app.stage}-memory-kv`,
  adopt: true,
});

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
    GEMINI_API_KEY: process.env.GEMINI_API_KEY || "",
    KV: agentKV,
    ASSETS: webAssets,
  },
  assets: {
    not_found_handling: "single-page-application",
  },
  dev: {
    port: 3000,
  },
});

console.log(`Server -> ${server.url}`);

await app.finalize();
