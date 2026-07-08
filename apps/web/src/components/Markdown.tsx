import React from "react";

interface MarkdownProps {
  content: string;
}

export const Markdown: React.FC<MarkdownProps> = ({ content }) => {
  if (!content) return null;

  // 1. Split content by code blocks
  const parts = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-3.5 text-[13.5px] leading-relaxed text-foreground/90 [&>:first-child]:mt-0 [&>:last-child]:mb-0">
      {parts.map((part, index) => {
        if (part.startsWith("```")) {
          // Parse code block
          const match = part.match(/```(\w*)\n([\s\S]*?)```/);
          const lang = match ? match[1] : "";
          const code = match ? match[2] : part.slice(3, -3);
          return (
            <pre
              key={index}
              className="relative bg-zinc-950 text-zinc-100 p-4 rounded-xl my-3 font-mono text-xs overflow-x-auto shadow-sm border border-zinc-800"
            >
              {lang && (
                <div className="absolute top-2 right-3 text-[10px] uppercase tracking-wider text-zinc-400 select-none font-sans font-semibold">
                  {lang}
                </div>
              )}
              <code className="block mt-1.5 whitespace-pre">{code.trim()}</code>
            </pre>
          );
        } else {
          // Parse standard text block (headers, lists, paragraphs)
          return renderTextBlocks(part, index);
        }
      })}
    </div>
  );
};

function renderTextBlocks(text: string, blockKey: number) {
  const lines = text.split("\n");
  const elements: React.ReactNode[] = [];
  let currentList: React.ReactNode[] = [];
  let listType: "ul" | "ol" | null = null;

  const flushList = (key: string | number) => {
    if (currentList.length > 0 && listType) {
      const ListTag = listType;
      const listClass =
        listType === "ul"
          ? "list-disc pl-5 my-2.5 space-y-1 text-foreground/90"
          : "list-decimal pl-5 my-2.5 space-y-1 text-foreground/90";
      elements.push(
        <ListTag key={`list-${key}`} className={listClass}>
          {...currentList}
        </ListTag>
      );
      currentList = [];
      listType = null;
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      flushList(i);
      continue;
    }

    // Headers
    if (trimmed.startsWith("# ")) {
      flushList(i);
      elements.push(
        <h1 key={i} className="text-xl font-bold mt-5 mb-2 text-foreground">
          {renderInline(trimmed.slice(2))}
        </h1>
      );
    } else if (trimmed.startsWith("## ")) {
      flushList(i);
      elements.push(
        <h2 key={i} className="text-lg font-semibold mt-4 mb-2 text-foreground">
          {renderInline(trimmed.slice(3))}
        </h2>
      );
    } else if (trimmed.startsWith("### ")) {
      flushList(i);
      elements.push(
        <h3 key={i} className="text-base font-medium mt-3.5 mb-1.5 text-foreground">
          {renderInline(trimmed.slice(4))}
        </h3>
      );
    }
    // Unordered lists
    else if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      if (listType !== "ul") {
        flushList(i);
        listType = "ul";
      }
      currentList.push(
        <li key={`li-${i}`} className="pl-0.5">
          {renderInline(trimmed.slice(2))}
        </li>
      );
    }
    // Ordered lists
    else if (/^\d+\.\s/.test(trimmed)) {
      if (listType !== "ol") {
        flushList(i);
        listType = "ol";
      }
      const content = trimmed.replace(/^\d+\.\s/, "");
      currentList.push(
        <li key={`li-${i}`} className="pl-0.5">
          {renderInline(content)}
        </li>
      );
    }
    // Paragraphs
    else {
      flushList(i);
      elements.push(
        <p key={i} className="my-2.5 break-words">
          {renderInline(line)}
        </p>
      );
    }
  }
  flushList("end");

  return <React.Fragment key={blockKey}>{elements}</React.Fragment>;
}

function renderInline(text: string): React.ReactNode[] {
  // Split using regex for bold (**), italic (*), inline code (`), and links ([text](url))
  const regex = /(\*\*.*?\*\*|\*.*?\*|`.*?`|\[.*?\]\(.*?\))/g;
  const parts = text.split(regex);

  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*")) {
      return (
        <em key={i} className="italic text-foreground/95">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={i}
          className="bg-muted px-1.5 py-0.5 rounded font-mono text-[12px] border border-border/40 text-foreground"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("[") && part.includes("](")) {
      const match = part.match(/\[(.*?)\]\((.*?)\)/);
      if (match) {
        return (
          <a
            key={i}
            href={match[2]}
            className="text-primary hover:underline font-medium transition-colors"
            target="_blank"
            rel="noopener noreferrer"
          >
            {match[1]}
          </a>
        );
      }
    }
    return part;
  });
}
