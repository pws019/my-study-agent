import { useState, useRef, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { trpc } from "@/utils/trpc";
import { Button } from "@my-study-agent/ui/components/button";
import { Input } from "@my-study-agent/ui/components/input";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@my-study-agent/ui/components/card";
import { Bubble, BubbleContent, BubbleGroup } from "@my-study-agent/ui/components/bubble";
import { MessageScroller, MessageScrollerViewport, MessageScrollerContent, MessageScrollerItem } from "@my-study-agent/ui/components/message-scroller";
import { toast } from "sonner";
import { SendIcon, BotIcon, UserIcon, Trash2Icon } from "lucide-react";

import type { Route } from "./+types/_index";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "my-study-agent | 智能体对话" },
    { name: "description", content: "基于 Mastra 和 Cloudflare Workers KV 部署的智能对话系统" },
  ];
}

interface Message {
  role: "user" | "assistant";
  content: string;
}

export default function Home() {
  const healthCheck = useQuery(trpc.healthCheck.queryOptions());
  const [username, setUsername] = useState("");
  const [confirmedUsername, setConfirmedUsername] = useState<string | null>(null);
  const [validationError, setValidationError] = useState("");
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);
  
  const viewportRef = useRef<HTMLDivElement>(null);

  // 从 localStorage 恢复会话（如有）
  useEffect(() => {
    const savedUser = localStorage.getItem("chat_username");
    if (savedUser) {
      setConfirmedUsername(savedUser);
      // 同时恢复历史消息列表
      const savedHistory = localStorage.getItem(`chat_history:${savedUser}`);
      if (savedHistory) {
        try {
          setMessages(JSON.parse(savedHistory));
        } catch (e) {
          console.error("Failed to parse saved history", e);
        }
      }
    }
  }, []);

  // 每次消息更新，自动滚动到底部
  useEffect(() => {
    if (viewportRef.current) {
      viewportRef.current.scrollTop = viewportRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const handleConfirmUsername = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = username.trim();
    if (!trimmed) {
      setValidationError("用户名不能为空");
      return;
    }
    setConfirmedUsername(trimmed);
    localStorage.setItem("chat_username", trimmed);
    toast.success(`成功载入会话: ${trimmed}`);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || loading || !confirmedUsername) return;

    const userPrompt = inputText;
    setInputText("");
    const newMessages = [...messages, { role: "user" as const, content: userPrompt }];
    setMessages(newMessages);
    setLoading(true);

    try {
      const res = await fetch("/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: userPrompt,
          threadId: confirmedUsername,
        }),
      });

      if (!res.ok) {
        throw new Error("发送失败，服务器响应异常");
      }

      const data = await res.json<{ text: string }>();
      const updatedMessages = [...newMessages, { role: "assistant" as const, content: data.text }];
      setMessages(updatedMessages);
      
      // 持久化存储本地历史记录
      localStorage.setItem(`chat_history:${confirmedUsername}`, JSON.stringify(updatedMessages));
    } catch (err) {
      console.error(err);
      toast.error("网络连接失败，请检查服务状态");
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "⚠️ 对话发送失败，请检查后端 Worker 是否正常启动。" },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const clearSession = () => {
    if (window.confirm("确定要退出当前会话并清空聊天记录吗？")) {
      if (confirmedUsername) {
        localStorage.removeItem(`chat_history:${confirmedUsername}`);
      }
      localStorage.removeItem("chat_username");
      setConfirmedUsername(null);
      setUsername("");
      setMessages([]);
      toast.info("已退出当前会话");
    }
  };

  return (
    <div className="relative flex flex-col h-full bg-background text-foreground overflow-hidden">
      {/* 头部状态栏 */}
      <header className="flex items-center justify-between border-b px-6 py-3 bg-muted/30 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <div
              className={`h-2 w-2 rounded-full ${healthCheck.data ? "bg-green-500" : "bg-red-500 animate-pulse"}`}
            />
            <span className="text-xs text-muted-foreground">
              {healthCheck.isLoading ? "检测中..." : healthCheck.data ? "服务已连接" : "服务未连接"}
            </span>
          </div>
          {confirmedUsername && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
              当前会话: {confirmedUsername}
            </span>
          )}
        </div>
        {confirmedUsername && (
          <Button variant="ghost" size="icon" onClick={clearSession} title="退出并清除记录">
            <Trash2Icon className="h-4 w-4 text-muted-foreground hover:text-destructive transition-colors" />
          </Button>
        )}
      </header>

      {/* 主对话内容区 */}
      <main className="flex-1 min-h-0 flex flex-col">
        <MessageScroller className="flex-1 min-h-0">
          <MessageScrollerViewport ref={viewportRef} className="px-6 py-6 scrollbar-thin">
            <MessageScrollerContent className="max-w-3xl mx-auto w-full flex flex-col gap-6">
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
                  <div className="p-4 rounded-full bg-primary/5 border border-primary/10">
                    <BotIcon className="h-10 w-10 text-primary animate-bounce" />
                  </div>
                  <h3 className="text-base font-medium">你好, {confirmedUsername}!</h3>
                  <p className="text-sm text-muted-foreground max-w-sm">
                    我是运行在 Cloudflare Worker 上的智能 Agent。开始输入任何问题来和我进行有记忆的对话吧！
                  </p>
                </div>
              ) : (
                messages.map((msg, index) => (
                  <MessageScrollerItem
                    key={index}
                    className={`flex gap-3 w-full ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    {msg.role === "assistant" && (
                      <div className="flex h-8 w-8 shrink-0 select-none items-center justify-center rounded-full bg-primary/10 border text-primary">
                        <BotIcon className="h-4 w-4" />
                      </div>
                    )}
                    
                    <BubbleGroup className={msg.role === "user" ? "items-end" : "items-start"}>
                      <Bubble
                        variant={msg.role === "user" ? "default" : "secondary"}
                        align={msg.role === "user" ? "end" : "start"}
                        className="rounded-lg shadow-sm"
                      >
                        <BubbleContent className="text-[13px] leading-relaxed whitespace-pre-wrap">
                          {msg.content}
                        </BubbleContent>
                      </Bubble>
                    </BubbleGroup>

                    {msg.role === "user" && (
                      <div className="flex h-8 w-8 shrink-0 select-none items-center justify-center rounded-full bg-muted border">
                        <UserIcon className="h-4 w-4 text-muted-foreground" />
                      </div>
                    )}
                  </MessageScrollerItem>
                ))
              )}
              {loading && (
                <MessageScrollerItem className="flex gap-3 justify-start">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 border text-primary animate-spin">
                    <BotIcon className="h-4 w-4" />
                  </div>
                  <Bubble variant="secondary" className="rounded-lg">
                    <BubbleContent className="text-xs text-muted-foreground flex items-center gap-1.5">
                      <span>思考中</span>
                      <span className="flex gap-0.5">
                        <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-bounce delay-0" />
                        <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-bounce delay-150" />
                        <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-bounce delay-300" />
                      </span>
                    </BubbleContent>
                  </Bubble>
                </MessageScrollerItem>
              )}
            </MessageScrollerContent>
          </MessageScrollerViewport>
        </MessageScroller>

        {/* 底层输入栏 */}
        <div className="border-t p-4 bg-muted/10 backdrop-blur-md">
          <form onSubmit={handleSendMessage} className="max-w-3xl mx-auto flex gap-3">
            <Input
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={confirmedUsername ? "给智能体发送消息..." : "请先输入用户名..."}
              disabled={!confirmedUsername || loading}
              className="flex-1 bg-background/50"
            />
            <Button type="submit" disabled={!confirmedUsername || loading || !inputText.trim()} size="icon">
              <SendIcon className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </main>

      {/* 首页进入时的用户名输入弹层遮罩 */}
      {!confirmedUsername && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-md p-4 animate-in fade-in duration-300">
          <Card className="w-full max-w-sm border-border/40 shadow-2xl bg-card/60 backdrop-blur-lg rounded-xl">
            <CardHeader className="text-center pb-2">
              <div className="mx-auto p-3 rounded-full bg-primary/10 border border-primary/20 w-fit mb-2">
                <BotIcon className="h-6 w-6 text-primary" />
              </div>
              <CardTitle className="text-lg font-bold tracking-tight">载入智能体对话</CardTitle>
              <CardDescription className="text-xs">
                请输入一个唯一的用户名，这会作为您的会话标识。同一个用户名在不同设备上可共享记忆。
              </CardDescription>
            </CardHeader>
            <form onSubmit={handleConfirmUsername}>
              <CardContent className="space-y-4 py-2">
                <div className="space-y-2">
                  <Input
                    id="username-input"
                    placeholder="用户名，例如: Whitesmith"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      if (e.target.value.trim()) setValidationError("");
                    }}
                    className="w-full text-center"
                    autoFocus
                    maxLength={32}
                  />
                  {validationError && (
                    <p className="text-xs text-destructive text-center">{validationError}</p>
                  )}
                </div>
              </CardContent>
              <CardFooter className="flex justify-center pt-4">
                <Button type="submit" disabled={!username.trim()} className="w-full">
                  进入对话空间
                </Button>
              </CardFooter>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
