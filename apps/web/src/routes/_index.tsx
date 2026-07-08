import { useState, useRef, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { trpc } from "@/utils/trpc";
import { Button } from "@my-study-agent/ui/components/button";
import { Input } from "@my-study-agent/ui/components/input";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@my-study-agent/ui/components/card";
import { Bubble, BubbleContent, BubbleGroup } from "@my-study-agent/ui/components/bubble";
import { MessageScrollerProvider, MessageScroller, MessageScrollerViewport, MessageScrollerContent, MessageScrollerItem } from "@my-study-agent/ui/components/message-scroller";
import { toast } from "sonner";
import { SendIcon, BotIcon, UserIcon, Trash2Icon } from "lucide-react";
import { Markdown } from "../components/Markdown";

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

  const clearSession = async () => {
    if (window.confirm("确定要退出当前会话并清空聊天记录吗？")) {
      const targetUsername = confirmedUsername;

      // 1. 先清理本地状态，保障前端立刻响应
      if (targetUsername) {
        localStorage.removeItem(`chat_history:${targetUsername}`);
      }
      localStorage.removeItem("chat_username");
      setConfirmedUsername(null);
      setUsername("");
      setMessages([]);

      // 2. 异步向后端发送清理 KV 请求
      if (targetUsername) {
        try {
          await fetch("/clear-chat", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ threadId: targetUsername }),
          });
          toast.success("已成功清空云端会话历史");
        } catch (error) {
          console.error("Failed to clear KV history:", error);
          toast.error("清空云端历史失败，请检查网络");
        }
      } else {
        toast.info("已退出当前会话");
      }
    }
  };

  return (
    <div className="relative flex flex-col h-full bg-background text-foreground overflow-hidden">
      {/* 头部状态栏 - 符合 DESIGN.md Level 1 Card 感觉，纯白底与细灰色边框 */}
      <header className="flex items-center justify-between border-b border-border/80 px-6 py-2.5 bg-card">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div
              className={`h-2.5 w-2.5 rounded-full ${healthCheck.data ? "bg-green-500" : "bg-red-500 animate-pulse"}`}
            />
            <span className="text-xs font-medium text-muted-foreground">
              {healthCheck.isLoading ? "检测中..." : healthCheck.data ? "服务已连接" : "服务未连接"}
            </span>
          </div>
          {confirmedUsername && (
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 font-medium">
              会话 ID: {confirmedUsername}
            </span>
          )}
        </div>
        {confirmedUsername && (
          <Button variant="ghost" size="icon" onClick={clearSession} title="退出并清除记录" className="rounded-full">
            <Trash2Icon className="h-4 w-4 text-muted-foreground hover:text-destructive transition-colors" />
          </Button>
        )}
      </header>

      {/* 主对话内容区 - 采用 Level 0 柔和背景减弱眩光 */}
      <main className="flex-1 min-h-0 flex flex-col bg-background">
        <MessageScrollerProvider>
          <MessageScroller className="flex-1 min-h-0">
            <MessageScrollerViewport ref={viewportRef} className="px-6 py-6 scrollbar-thin">
              <MessageScrollerContent className="max-w-3xl mx-auto w-full flex flex-col gap-6">
                {messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-24 text-center space-y-6">
                    <div className="p-4 rounded-full bg-primary/5 border border-primary/10 shadow-sm animate-in zoom-in duration-300">
                      <BotIcon className="h-10 w-10 text-primary" />
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-lg font-semibold tracking-tight text-foreground">你好, {confirmedUsername}!</h3>
                      <p className="text-sm text-muted-foreground max-w-sm leading-relaxed">
                        我是运行在 Cloudflare Worker 上的智能 Agent。开始输入任何问题来和我进行有记忆的对话吧！
                      </p>
                    </div>
                  </div>
                ) : (
                  messages.map((msg, index) => (
                    <MessageScrollerItem
                      key={index}
                      className={`flex gap-4 w-full items-start ${msg.role === "user" ? "justify-end animate-in slide-in-from-bottom-2 duration-200" : "justify-start animate-in slide-in-from-bottom-2 duration-300"}`}
                    >
                      {msg.role === "assistant" && (
                        <div className="flex h-9 w-9 shrink-0 select-none items-center justify-center rounded-full bg-primary/10 border border-primary/20 text-primary shadow-sm mt-[5px]">
                          <BotIcon className="h-4.5 w-4.5" />
                        </div>
                      )}
                      
                      <BubbleGroup className={msg.role === "user" ? "items-end" : "items-start"}>
                        <Bubble
                          variant="ghost"
                          align={msg.role === "user" ? "end" : "start"}
                          className={`rounded-[12px] shadow-none max-w-[85%] px-4 py-3 ${
                            msg.role === "user" 
                              ? "bg-primary text-primary-foreground font-normal" 
                              : "bg-card border border-border/80 text-foreground"
                          }`}
                        >
                          <BubbleContent className="text-[13.5px] leading-relaxed p-0">
                            {msg.role === "user" ? (
                              <div className="whitespace-pre-wrap">{msg.content}</div>
                            ) : (
                              <Markdown content={msg.content} />
                            )}
                          </BubbleContent>
                        </Bubble>
                      </BubbleGroup>

                      {msg.role === "user" && (
                        <div className="flex h-9 w-9 shrink-0 select-none items-center justify-center rounded-full bg-muted border border-border/60 text-muted-foreground shadow-sm mt-[5px]">
                          <UserIcon className="h-4.5 w-4.5" />
                        </div>
                      )}
                    </MessageScrollerItem>
                  ))
                )}
                {loading && (
                  <MessageScrollerItem className="flex gap-4 justify-start animate-in fade-in duration-200">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 border border-primary/20 text-primary animate-spin">
                      <BotIcon className="h-4.5 w-4.5" />
                    </div>
                    <Bubble variant="ghost" className="bg-card border border-border/80 rounded-[12px] shadow-none px-4 py-3">
                      <BubbleContent className="text-xs text-muted-foreground flex items-center gap-1.5 p-0">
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
        </MessageScrollerProvider>

        {/* 底层输入栏 - 符合 DESIGN.md Level 1 Card 纯白感 */}
        <div className="border-t border-border/60 px-6 py-6 bg-background">
          <form onSubmit={handleSendMessage} className="max-w-3xl mx-auto flex gap-3 items-center">
            <div className="relative flex-1 flex items-center bg-card border border-border/80 rounded-2xl px-4 py-1 shadow-[0_2px_8px_rgba(0,0,0,0.02)] hover:border-border transition-all focus-within:border-primary focus-within:ring-1 focus-within:ring-primary/20">
              <Input
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={confirmedUsername ? "给智能体发送消息..." : "请先输入用户名..."}
                disabled={!confirmedUsername || loading}
                className="flex-1 h-9 self-stretch bg-transparent border-0 shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 px-1 py-0 leading-none text-[14.5px] md:text-[14.5px] placeholder:text-muted-foreground/70 disabled:bg-transparent dark:disabled:bg-transparent"
              />
              <Button
                type="submit"
                disabled={!confirmedUsername || loading || !inputText.trim()}
                size="icon"
                className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl h-9 w-9 shrink-0 transition-all duration-200 active:scale-95"
              >
                <SendIcon className="h-4 w-4" />
              </Button>
            </div>
          </form>
        </div>
      </main>

      {/* 首页进入时的用户名输入弹层遮罩 - 符合 DESIGN.md Level 2 Popover (Soft Shadow, pure white, 16px radius) */}
      {!confirmedUsername && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/70 backdrop-blur-md p-4 animate-in fade-in duration-300">
          <Card className="w-full max-w-[380px] border border-border/80 shadow-[0_10px_30px_rgba(0,0,0,0.06)] bg-card rounded-[16px] p-8 flex flex-col gap-6">
            {/* 头部区域 */}
            <div className="flex flex-col items-center text-center gap-3">
              <div className="p-3.5 rounded-full bg-primary/5 border border-primary/10 text-primary">
                <BotIcon className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-bold tracking-tight text-foreground">载入智能体对话</h3>
              <p className="text-xs/relaxed text-muted-foreground px-1">
                请输入一个唯一的用户名作为您的会话标识。同一个用户名在不同设备上可共享记忆。
              </p>
            </div>

            {/* 表单区域 */}
            <form onSubmit={handleConfirmUsername} className="flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <Input
                  id="username-input"
                  placeholder="用户名，例如: Whitesmith"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (e.target.value.trim()) setValidationError("");
                  }}
                  className="w-full text-center bg-input/60 border border-border/60 hover:border-border/80 focus:border-primary/80 focus:bg-background rounded-[10px] px-4 py-2.5 h-10 transition-all text-sm duration-200 placeholder:text-muted-foreground/40"
                  autoFocus
                  maxLength={32}
                />
                {validationError && (
                  <p className="text-xs text-destructive text-center">{validationError}</p>
                )}
              </div>

              <Button
                type="submit"
                disabled={!username.trim()}
                className="w-full h-11 bg-primary hover:bg-primary/95 text-primary-foreground rounded-[10px] py-3 transition-all duration-200 active:scale-95 text-sm font-medium"
              >
                进入对话空间
              </Button>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
