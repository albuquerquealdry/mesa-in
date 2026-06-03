"use client";

import { useEffect, useRef, useState } from "react";
import { Brain, Check, Loader2, AlertTriangle } from "lucide-react";
import { updateBlock, ApiError } from "@/services/api";

type SaveStatus = "idle" | "saving" | "saved" | "error";

interface ReflectionPromptBlockProps {
  blockId: string;
  prompt: string;
  initialResponse: string;
}

export function ReflectionPromptBlock({
  blockId,
  prompt,
  initialResponse,
}: ReflectionPromptBlockProps) {
  const [value, setValue] = useState(initialResponse);
  const [status, setStatus] = useState<SaveStatus>("idle");
  const [errorMsg, setErrorMsg] = useState<string>("");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedRef = useRef<string>(initialResponse);

  useEffect(() => {
    if (value === lastSavedRef.current) {
      return;
    }

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    setStatus("idle");

    debounceRef.current = setTimeout(async () => {
      setStatus("saving");
      setErrorMsg("");
      try {
        await updateBlock(blockId, value);
        lastSavedRef.current = value;
        setStatus("saved");
        setTimeout(() => setStatus("idle"), 2000);
      } catch (err) {
        const msg =
          err instanceof ApiError ? err.message : "Erro ao salvar resposta";
        setErrorMsg(msg);
        setStatus("error");
      }
    }, 1200);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [value, blockId]);

  return (
    <div className="my-4 p-4 bg-[#111] border border-[#f3701e]/20 focus-within:border-[#f3701e]/40 transition-colors">
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 text-[#f3701e]">
          <Brain className="h-3.5 w-3.5" />
          <span className="text-[10px] font-mono uppercase tracking-widest font-bold">
            Reflexao
          </span>
        </div>
        {status === "saving" && (
          <div className="flex items-center gap-1 text-[#444] text-[10px] font-mono">
            <Loader2 className="h-3 w-3 animate-spin" />
            <span>Salvando</span>
          </div>
        )}
        {status === "saved" && (
          <div className="flex items-center gap-1 text-emerald-400 text-[10px] font-mono">
            <Check className="h-3 w-3" />
            <span>Salvo</span>
          </div>
        )}
        {status === "error" && (
          <div
            className="flex items-center gap-1 text-[#f3701e] text-[10px] font-mono"
            title={errorMsg}
          >
            <AlertTriangle className="h-3 w-3" />
            <span>Erro</span>
          </div>
        )}
      </div>

      <p className="text-[#e8d8c9] text-sm leading-relaxed mb-3">
        {prompt}
      </p>

      <textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Digite sua reflexao..."
        rows={4}
        maxLength={5000}
        className="w-full bg-[#0a0a0a] border border-[#1e1e1e] focus:border-[#f3701e] focus:outline-none text-[#e8d8c9] placeholder:text-[#2a2a2a] px-3 py-2 text-sm font-mono resize-y min-h-[80px] transition-colors"
      />
      <div className="flex justify-end mt-1">
        <span className="text-[9px] text-[#2a2a2a] font-mono">
          {value.length}/5000
        </span>
      </div>
    </div>
  );
}
