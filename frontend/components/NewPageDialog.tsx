"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2, X, Plus, AlertTriangle } from "lucide-react";
import { createAgenticPage, ApiError } from "@/services/api";
import type { PageCreateResponse } from "@/services/api";

interface NewPageDialogProps {
  open: boolean;
  notebookId: string;
  onClose: () => void;
  onCreated: (page: PageCreateResponse) => void;
}

export function NewPageDialog({
  open,
  notebookId,
  onClose,
  onCreated,
}: NewPageDialogProps) {
  const [focus, setFocus] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!focus.trim() || submitting) return;

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const page = await createAgenticPage(notebookId, focus.trim());
      onCreated(page);
      setFocus("");
      onClose();
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : "Erro ao gerar nova pagina";
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#111] border border-[#2a2a2a]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#1e1e1e] px-4 py-3">
          <div className="flex items-center gap-2">
            <Plus className="h-4 w-4 text-[#f3701e]" />
            <h2 className="text-sm font-black text-[#e8d8c9] tracking-tight">
              Nova Pagina
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-[#444] hover:text-[#e8d8c9] transition-colors"
            aria-label="Fechar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3">
          <label className="block text-[10px] font-mono uppercase tracking-widest text-[#555]">
            Direcionamento
          </label>
          <textarea
            autoFocus
            value={focus}
            onChange={(e) => setFocus(e.target.value)}
            placeholder="Ex: Quero me aprofundar na configuracao de Webhooks do GitHub com HMAC"
            rows={4}
            maxLength={300}
            className="w-full bg-[#0a0a0a] border border-[#1e1e1e] focus:border-[#f3701e] focus:outline-none text-[#e8d8c9] placeholder:text-[#2a2a2a] px-3 py-2 text-sm font-mono resize-none transition-colors"
            disabled={submitting}
          />
          <div className="flex justify-end">
            <span className="text-[9px] text-[#2a2a2a] font-mono">
              {focus.length}/300
            </span>
          </div>

          {errorMsg && (
            <div className="flex items-center gap-2 p-2 bg-[#f3701e]/5 border border-[#f3701e]/20">
              <AlertTriangle className="h-3.5 w-3.5 text-[#f3701e] flex-shrink-0" />
              <span className="text-[10px] text-[#f3701e] font-mono">
                {errorMsg}
              </span>
            </div>
          )}

          <div className="flex gap-2 pt-1">
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              disabled={submitting}
              className="flex-1 text-[#555] hover:text-[#e8d8c9] hover:bg-[#111] text-xs font-mono"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={!focus.trim() || submitting}
              className="flex-1 bg-[#f3701e] hover:bg-[#e5650f] text-[#111] font-bold text-xs disabled:opacity-30 disabled:cursor-not-allowed"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                  Gerando
                </>
              ) : (
                "Gerar Pagina"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
