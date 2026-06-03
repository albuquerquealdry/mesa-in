"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookText,
  Plus,
  Clock,
  Target,
  ArrowRight,
  Loader2,
  AlertTriangle,
  X,
} from "lucide-react";
import { createAgenticScaffold, listNotebooks, ApiError } from "@/services/api";
import type { NotebookListResponse } from "@/services/api";

interface Notebook {
  id: string;
  title: string;
  objective: string;
  lastAccessed: string;
  notesCount: number;
}

function formatLastAccessed(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMin < 1) return "Agora";
  if (diffMin < 60) return `${diffMin} min`;
  if (diffHours < 24) return `${diffHours}h`;
  if (diffDays === 1) return "Ontem";
  return `${diffDays}d`;
}

function mapNotebook(nb: NotebookListResponse): Notebook {
  return {
    id: nb.id,
    title: nb.title,
    objective: nb.objective,
    lastAccessed: formatLastAccessed(nb.updated_at),
    notesCount: nb.blocks_count,
  };
}

export default function NotebooksPage() {
  const [isOpen, setIsOpen] = useState(false);
  const [topic, setTopic] = useState("");
  const [objective, setObjective] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [notebooks, setNotebooks] = useState<Notebook[]>([]);
  const router = useRouter();

  const loadNotebooks = async () => {
    try {
      const result = await listNotebooks();
      setNotebooks(result.map(mapNotebook));
    } catch {}
  };

  useEffect(() => {
    loadNotebooks();
  }, []);

  const handleGenerate = async () => {
    if (!topic.trim()) return;

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const result = await createAgenticScaffold(topic, objective);
      setIsOpen(false);
      setTopic("");
      setObjective("");

      router.push(`/notebooks/${result.notebook_id}`);
    } catch (error) {
      const msg = error instanceof ApiError ? error.message : "Erro inesperado ao gerar scaffold";
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <div className="p-8 max-w-6xl mx-auto">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-[#e8d8c9] tracking-tight">
              Notebooks
            </h1>
            <p className="text-[#555] mt-1 text-sm">
              {notebooks.length} cadernos ativos
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="inline-flex items-center gap-2 bg-[#f3701e] hover:bg-[#e5650f] text-[#111] font-bold px-4 py-2 text-sm transition-colors"
          >
            <Plus className="h-4 w-4" />
            Nova Sessao
          </button>
        </div>

        {isOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            onClick={() => !isLoading && setIsOpen(false)}
          >
            <div
              className="w-full max-w-md bg-[#111] border border-[#2a2a2a]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-5 border-b border-[#1e1e1e] flex items-center justify-between">
                <h2 className="text-lg font-black text-[#e8d8c9] tracking-tight">
                  Nova Sessao
                </h2>
                <button
                  onClick={() => !isLoading && setIsOpen(false)}
                  className="text-[#555] hover:text-[#e8d8c9] transition-colors"
                  aria-label="Fechar"
                  disabled={isLoading}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-5 space-y-5">
                <div className="space-y-2">
                  <label className="text-[10px] font-mono text-[#555] uppercase tracking-widest">
                    Topico de Estudo
                  </label>
                  <input
                    type="text"
                    placeholder="AWS KMS..."
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full bg-[#0a0a0a] border border-[#2a2a2a] px-3 py-2.5 text-sm text-[#e8d8c9] placeholder:text-[#333] focus:outline-none focus:border-[#f3701e] transition-colors"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-mono text-[#555] uppercase tracking-widest">
                    Objetivo
                  </label>
                  <input
                    type="text"
                    placeholder="Preparacao para certificacao..."
                    value={objective}
                    onChange={(e) => setObjective(e.target.value)}
                    className="w-full bg-[#0a0a0a] border border-[#2a2a2a] px-3 py-2.5 text-sm text-[#e8d8c9] placeholder:text-[#333] focus:outline-none focus:border-[#f3701e] transition-colors"
                  />
                </div>

                {errorMessage && (
                  <div className="flex items-center gap-2 p-3 bg-[#f3701e]/5 border border-[#f3701e]/20">
                    <AlertTriangle className="h-4 w-4 text-[#f3701e] flex-shrink-0" />
                    <span className="text-xs text-[#f3701e] font-mono">{errorMessage}</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleGenerate}
                  disabled={!topic.trim() || isLoading}
                  className="w-full inline-flex items-center justify-center bg-[#f3701e] hover:bg-[#e5650f] disabled:bg-[#f3701e]/20 disabled:text-[#555] disabled:cursor-not-allowed text-[#111] font-bold py-2.5 text-sm transition-colors"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Processando...
                    </>
                  ) : (
                    "Gerar Scaffold"
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {notebooks.map((notebook) => (
            <Link key={notebook.id} href={`/notebooks/${notebook.id}`}>
              <div className="group bg-[#111] border border-[#1e1e1e] p-5 hover:border-[#f3701e]/30 transition-all cursor-pointer h-full">
                <div className="flex items-start gap-3">
                  <div className="h-9 w-9 bg-[#f3701e]/10 border border-[#f3701e]/20 flex items-center justify-center flex-shrink-0">
                    <BookText className="h-4 w-4 text-[#f3701e]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-[#e8d8c9] font-semibold text-sm group-hover:text-[#f3701e] transition-colors truncate">
                      {notebook.title}
                    </h3>
                    <p className="text-[10px] text-[#444] mt-0.5 font-mono truncate">
                      {notebook.objective}
                    </p>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-[#2a2a2a] group-hover:text-[#f3701e] transition-colors flex-shrink-0 mt-0.5" />
                </div>

                <div className="flex items-center gap-4 mt-4 pt-3 border-t border-[#1e1e1e]">
                  <div className="flex items-center gap-1.5 text-[10px] text-[#444]">
                    <Clock className="h-3 w-3" />
                    <span className="font-mono">{notebook.lastAccessed}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] text-[#444]">
                    <Target className="h-3 w-3" />
                    <span className="font-mono">{notebook.notesCount} notas</span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>

        {notebooks.length === 0 && (
          <div className="border border-dashed border-[#2a2a2a] p-16 text-center">
            <BookText className="h-10 w-10 text-[#2a2a2a] mx-auto mb-4" />
            <p className="text-[#555] font-semibold text-sm">
              Nenhum notebook encontrado
            </p>
            <p className="text-[#333] text-xs mt-1 font-mono">
              Inicie uma nova sessao para comecar
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
