import { trpcServer } from "@hono/trpc-server";
import { createContext } from "@my-study-agent/api/context";
import { appRouter } from "@my-study-agent/api/routers/index";
import { env } from "@my-study-agent/env/server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { Agent } from "@mastra/core/agent";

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
    id: "EdgeHelperAgent",
    name: "EdgeHelperAgent",
    instructions: "你是一个运行在边缘计算环境的助手，解答用户的提问，并保持一致的上下文记忆。",
    model: {
      id: "google/gemini-flash-latest",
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

app.post("/clear-chat", async (c) => {
  const { threadId } = await c.req.json<{ threadId: string }>();
  if (!threadId) {
    return c.json({ error: "Missing threadId" }, 400);
  }

  const ip = c.req.header("cf-connecting-ip") || "127.0.0.1";
  const kvKey = `thread:${ip}:${threadId}`;

  // 从 Cloudflare KV 彻底删除历史记录
  await c.env.KV.delete(kvKey);

  return c.json({
    success: true,
    message: `Successfully cleared session for ${threadId}`,
  });
});

// 6. 本地开发环境下，将非 API 静态请求代理到 Vite 开发服务器，实现免构建前端热更新
app.get("/*", async (c, next) => {
  const path = c.req.path;
  
  // 排除已注册的 API 路由和 TRPC 路由
  if (path.startsWith("/trpc") || path.startsWith("/chat") || path.startsWith("/clear-chat")) {
    return c.notFound();
  }

  const host = c.req.header("host") || "";
  const isLocalRequest = host.includes("localhost") || host.includes("127.0.0.1") || host.includes("3000");

  if (isLocalRequest && env.CORS_ORIGIN && env.CORS_ORIGIN.includes("localhost")) {
    const targetUrl = `${env.CORS_ORIGIN}${c.req.path}${
      c.req.url.includes("?") ? c.req.url.slice(c.req.url.indexOf("?")) : ""
    }`;

    try {
      const headers = new Headers(c.req.raw.headers);
      headers.set("host", new URL(env.CORS_ORIGIN).host);

      const response = await fetch(targetUrl, {
        method: c.req.method,
        headers,
      });

      return new Response(response.body, response);
    } catch (e) {
      return c.text(
        `Vite dev server at ${env.CORS_ORIGIN} is not running. Please start it using 'pnpm run dev'.\nError: ${e}`,
        502
      );
    }
  }

  // 非本地开发请求，放行给 Cloudflare Workers Static Assets 处理
  return next();
});

export default app;
