import { trpcServer } from "@hono/trpc-server";
import { createContext } from "@my-study-agent/api/context";
import { appRouter } from "@my-study-agent/api/routers/index";
import { env } from "@my-study-agent/env/server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { Agent } from "@mastra/core/agent";
import { serveStatic } from "hono/cloudflare-workers";

const app = new Hono<{ Bindings: Env }>();

app.use(logger());
app.use(
  "/*",
  cors({
    origin: env.CORS_ORIGIN,
    allowMethods: ["GET", "POST", "OPTIONS"],
  }),
);

app.use(
  "/trpc/*",
  trpcServer({
    router: appRouter,
    createContext: (_opts, context) => {
      return createContext({ context });
    },
  }),
);

app.get("/", (c) => {
  return c.text("OK");
});

app.post("/chat", async (c) => {
  const { prompt, threadId } = await c.req.json<{ prompt: string; threadId: string }>();
  if (!threadId || !prompt) {
    return c.json({ error: "Missing threadId or prompt" }, 400);
  }

  const ip = c.req.header("cf-connecting-ip") || "127.0.0.1";
  const kvKey = `thread:${ip}:${threadId}`;
  
  // 1. 从 Cloudflare KV 读取历史记录
  const rawHistory = await c.env.KV.get(kvKey);
  const messages = rawHistory ? JSON.parse(rawHistory) : [];

  // 2. 拼接当前用户的提问
  const currentMessage = { role: "user" as const, content: prompt };
  const fullMessages = [...messages, currentMessage];

  // 3. 使用绑定的 API Key 初始化 Agent
  const agent = new Agent({
    name: "EdgeHelperAgent",
    instructions: "你是一个运行在边缘计算环境的助手，解答用户的提问，并保持一致的上下文记忆。",
    model: {
      provider: "google",
      name: "gemini-flash-latest",
      apiKey: c.env.GEMINI_API_KEY,
    },
  });

  // 4. 调用 Agent 生成回复
  const result = await agent.generate(fullMessages);

  // 5. 将回复存入并更新历史 (设置 24 小时过期)
  const aiMessage = { role: "assistant" as const, content: result.text };
  const updatedHistory = [...fullMessages, aiMessage];
  await c.env.KV.put(kvKey, JSON.stringify(updatedHistory), {
    expirationTtl: 86400,
  });

  return c.json({
    text: result.text,
    threadId,
  });
});

// 6. 静态资源托管与 SPA 路由回退 (处理前端 React 静态页面)
app.get("/*", async (c, next) => {
  const handler = serveStatic({ root: "./" });
  const response = await handler(c, next);
  
  // 如果静态资产不存在 (404) 且不是 API 请求，回退并渲染 index.html (SPA 客户端路由)
  if (response && response.status === 404) {
    const fallbackHandler = serveStatic({ path: "./index.html" });
    return fallbackHandler(c, next);
  }
  return response;
});

export default app;
