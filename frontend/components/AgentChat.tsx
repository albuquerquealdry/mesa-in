"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Send, Terminal, User, Cpu, Loader2 } from "lucide-react";
import { sendChatMessage, ApiError } from "@/services/api";
import { BrutalistMarkdown } from "@/components/BrutalistMarkdown";

interface Message {
  id: number;
  type: "user" | "assistant" | "system" | "error";
  content: string;
  timestamp: string;
}

interface AgentChatProps {
  sessionId?: string;
  notebookId?: string;
  title?: string;
  className?: string;
}

const systemMessage: Message = {
  id: 0,
  type: "system",
  content: "Sistema inicializado. Faca uma pergunta sobre o conteudo do caderno.",
  timestamp: "",
};

export function AgentChat({
  sessionId,
  notebookId,
  title = "Assistente mesa-in",
  className = "",
}: AgentChatProps) {
  const [messages, setMessages] = useState<Message[]>([systemMessage]);
  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const handleSend = async () => {
    const trimmed = inputValue.trim();
    if (!trimmed || isTyping || !sessionId) return;

    const now = new Date().toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    });

    const userMessage: Message = {
      id: Date.now(),
      type: "user",
      content: trimmed,
      timestamp: now,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputValue("");
    setIsTyping(true);

    try {
      const result = await sendChatMessage(sessionId, trimmed, notebookId);

      const aiMessage: Message = {
        id: Date.now() + 1,
        type: "assistant",
        content: result.reply,
        timestamp: new Date().toLocaleTimeString("pt-BR", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
      setMessages((prev) => [...prev, aiMessage]);
    } catch (error) {
      const errorMsg =
        error instanceof ApiError
          ? error.message
          : "Erro inesperado ao processar mensagem";

      const errMessage: Message = {
        id: Date.now() + 1,
        type: "error",
        content: errorMsg,
        timestamp: new Date().toLocaleTimeString("pt-BR", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
      setMessages((prev) => [...prev, errMessage]);
    } finally {
      setIsTyping(false);
    }
  };

  const getMessageIcon = (type: string) => {
    switch (type) {
      case "user":
        return <User className="h-3 w-3 text-[#f3701e]" />;
      case "assistant":
        return <Cpu className="h-3 w-3 text-[#555]" />;
      case "error":
        return <Terminal className="h-3 w-3 text-[#f3701e]" />;
      case "system":
        return <Terminal className="h-3 w-3 text-[#444]" />;
      default:
        return null;
    }
  };

  return (
    <div className={`flex flex-col bg-[#0a0a0a] h-full ${className}`}>
      <div className="border-b border-[#1e1e1e] py-3 px-4 flex-shrink-0">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-[#f3701e]" />
          <span className="text-xs font-mono text-[#555] uppercase tracking-wider">
            {title}
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-4 space-y-3 min-h-0">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${
              msg.type === "user" ? "items-end" : "items-start"
            }`}
          >
            <div
              className={`max-w-[90%] px-3 py-2 text-xs ${
                msg.type === "system"
                  ? "bg-[#111] text-[#444] font-mono border border-[#1e1e1e]"
                  : msg.type === "error"
                  ? "bg-[#f3701e]/5 text-[#f3701e] font-mono border border-[#f3701e]/20"
                  : msg.type === "user"
                  ? "bg-[#f3701e] text-[#111] font-semibold"
                  : "bg-[#111] text-[#e8d8c9] border border-[#1e1e1e]"
              }`}
            >
              <div className="flex items-center gap-1.5 mb-1">
                {getMessageIcon(msg.type)}
                <span className="font-mono opacity-50 uppercase tracking-wider" style={{fontSize: '9px'}}>
                  {msg.type === "user"
                    ? "Voce"
                    : msg.type === "assistant"
                    ? "Agente"
                    : msg.type === "error"
                    ? "Erro"
                    : "Sistema"}
                </span>
              </div>
              {msg.type === "assistant" ? (
                <BrutalistMarkdown content={msg.content} />
              ) : (
                <div className="whitespace-pre-wrap">{msg.content}</div>
              )}
            </div>
            {msg.timestamp && (
              <span className="text-[9px] text-[#2a2a2a] mt-0.5 font-mono">
                {msg.timestamp}
              </span>
            )}
          </div>
        ))}

        {isTyping && (
          <div className="flex flex-col items-start">
            <div className="bg-[#111] border border-[#1e1e1e] px-3 py-2 text-xs text-[#555]">
              <div className="flex items-center gap-2">
                <Loader2 className="h-3 w-3 text-[#f3701e] animate-spin" />
                <span className="font-mono uppercase" style={{fontSize: '9px'}}>Processando...</span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <Separator className="bg-[#1e1e1e]" />

      <div className="p-3 flex-shrink-0">
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Digite uma pergunta..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            className="flex-1 bg-[#111] border border-[#1e1e1e] px-3 py-2 text-xs text-[#e8d8c9] placeholder:text-[#333] focus:outline-none focus:border-[#f3701e] transition-colors"
          />
          <Button
            size="icon"
            onClick={handleSend}
            disabled={!inputValue.trim() || isTyping}
            className="bg-[#f3701e] hover:bg-[#e5650f] disabled:bg-[#f3701e]/20 text-[#111] h-8 w-8"
          >
            <Send className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
