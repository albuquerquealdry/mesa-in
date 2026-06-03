"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Lightbulb,
  ArrowLeft,
  MoreVertical,
  Clock,
  BookOpen,
  ExternalLink,
  Layers,
  Loader2,
  AlertTriangle,
  Plus,
  Trash2,
  Circle,
  CircleDotDashed,
  CheckCircle2,
  Globe,
  Wrench,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  getNotebook,
  updatePageStatus,
  deletePage,
  ApiError,
} from "@/services/api";
import type {
  NotebookDetailResponse,
  NotebookPageResponse,
  NotebookBlockResponse,
  PageStatus,
  PageCreateResponse,
} from "@/services/api";
import { AgentChat } from "@/components/AgentChat";
import { ReflectionPromptBlock } from "@/components/ReflectionPromptBlock";
import { NewPageDialog } from "@/components/NewPageDialog";
import { ScheduleReadingModal } from "@/components/ScheduleReadingModal";

function FoundationBlock({ content }: { content: string }) {
  return (
    <div className="my-3">
      <div className="flex items-center gap-2 mb-2 text-[#555]">
        <Layers className="h-3.5 w-3.5" />
        <span className="text-[10px] font-mono uppercase tracking-widest">
          Fundacao
        </span>
      </div>
      <p className="text-[#e8d8c9]/80 text-sm leading-relaxed border-l-2 border-[#2a2a2a] pl-3">
        {content}
      </p>
    </div>
  );
}

function ReferenceBlock({
  content,
  placeholder,
}: {
  content: string;
  placeholder: string;
}) {
  return (
    <div className="my-3 border-l-2 border-[#f3701e] pl-3 py-1">
      <div className="flex items-center gap-2 mb-1 text-[#f3701e]">
        <BookOpen className="h-3.5 w-3.5" />
        <span className="text-[10px] font-mono uppercase tracking-widest font-bold">
          Referencia
        </span>
        <ExternalLink className="h-3 w-3" />
      </div>
      <p className="text-[#e8d8c9] text-sm font-medium">{content}</p>
      {placeholder && (
        <p className="text-[#444] text-xs mt-1 italic">{placeholder}</p>
      )}
    </div>
  );
}

function LegacyBlock({ block }: { block: NotebookBlockResponse }) {
  if (block.type === "heading") {
    return (
      <h3 className="text-sm font-bold text-[#e8d8c9] uppercase tracking-wide border-l-2 border-[#f3701e] pl-3 mt-4">
        {block.content}
      </h3>
    );
  }
  if (block.type === "bullet") {
    return (
      <div className="flex items-start gap-2 ml-2 my-1">
        <div className="mt-2 h-1 w-1 bg-[#f3701e] flex-shrink-0" />
        <p className="text-[#e8d8c9]/70 text-sm">{block.content}</p>
      </div>
    );
  }
  if (block.type === "empty-block") {
    return (
      <div className="my-2 p-3 bg-[#0a0a0a] border border-dashed border-[#2a2a2a]">
        <p className="text-[#333] text-xs italic">{block.placeholder}</p>
      </div>
    );
  }
  return null;
}

function ExternalResourceBlock({ block, notebookId }: { block: NotebookBlockResponse; notebookId: string }) {
  const [scheduleOpen, setScheduleOpen] = useState(false);

  return (
    <>
      <div className="my-3 bg-[#111] border border-[#1e1e1e] hover:border-b-[#f3701e] hover:border-b-2 transition-colors group">
        <div className="flex items-center gap-3 p-3">
          <div className="h-8 w-8 bg-[#f3701e]/10 border border-[#f3701e]/20 flex items-center justify-center flex-shrink-0">
            <Globe className="h-4 w-4 text-[#f3701e]" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-[#e8d8c9] text-sm font-medium truncate group-hover:text-[#f3701e] transition-colors">
                {block.content}
              </p>
              {block.reading_priority === "read-now" && (
                <span className="bg-[#f3701e] text-[#111111] text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 flex-shrink-0">
                  LER AGORA
                </span>
              )}
              {block.reading_priority === "read-later" && (
                <span className="bg-[#4b607f] text-[#e8d8c9] text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 flex-shrink-0">
                  LER DEPOIS
                </span>
              )}
            </div>
            {block.trigger_moment && (
              <p className="text-[10px] text-[#555] font-mono mt-0.5 truncate">
                {block.trigger_moment}
              </p>
            )}
          </div>
          {block.url && (
            <div className="flex items-center gap-1 flex-shrink-0">
              <button
                onClick={() => setScheduleOpen(true)}
                className="h-7 px-2 border border-[#2a2a2a] flex items-center justify-center text-[9px] font-bold uppercase tracking-wider text-[#555] hover:text-[#f3701e] hover:border-[#f3701e] transition-colors"
                title="Agendar leitura"
              >
                AGENDAR
              </button>
              <a
                href={block.url}
                target="_blank"
                rel="noopener noreferrer"
                className="h-7 w-7 border border-[#2a2a2a] flex items-center justify-center text-[#555] hover:text-[#f3701e] hover:border-[#f3701e] transition-colors"
                title="Abrir link"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          )}
        </div>
      </div>
      <ScheduleReadingModal
        isOpen={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
        materialTitle={block.content}
        materialUrl={block.url || ""}
        notebookId={notebookId}
      />
    </>
  );
}

function PracticalExerciseBlock({ block }: { block: NotebookBlockResponse }) {
  return (
    <div className="my-4 border-2 border-[#f3701e] bg-[#111]">
      {block.trigger_moment && (
        <div className="bg-[#e8d8c9] px-3 py-1.5 border-b-2 border-[#f3701e]">
          <span className="text-[10px] font-mono font-bold text-[#111] uppercase tracking-widest">
            {block.trigger_moment}
          </span>
        </div>
      )}
      <div className="p-4">
        <div className="flex items-start gap-3">
          <div className="h-8 w-8 bg-[#f3701e] flex items-center justify-center flex-shrink-0 mt-0.5">
            <Wrench className="h-4 w-4 text-[#111]" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[#e8d8c9] text-sm font-bold">{block.content}</p>
            {block.placeholder && (
              <p className="text-[10px] text-[#555] font-mono mt-1">
                {block.placeholder}
              </p>
            )}
          </div>
        </div>
        {block.url && (
          <a
            href={block.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-2 bg-[#f3701e] hover:bg-[#e5650f] text-[#111] font-bold px-4 py-2 text-xs uppercase tracking-wide transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Abrir Exercicio
          </a>
        )}
      </div>
    </div>
  );
}

function PageRenderer({ page, notebookId }: { page: NotebookPageResponse; notebookId: string }) {
  return (
    <div>
      <h2 className="text-xl font-black text-[#e8d8c9] tracking-tight mb-4 pb-2 border-b border-[#1e1e1e]">
        {page.title}
      </h2>
      <div className="space-y-2">
        {page.blocks.map((block) => {
          if (block.type === "foundation") {
            return <FoundationBlock key={block.id} content={block.content} />;
          }
          if (block.type === "reference") {
            return (
              <ReferenceBlock
                key={block.id}
                content={block.content}
                placeholder={block.placeholder}
              />
            );
          }
          if (block.type === "reflection-prompt") {
            return (
              <ReflectionPromptBlock
                key={block.id}
                blockId={block.id}
                prompt={block.placeholder || block.content}
                initialResponse={block.user_response || ""}
              />
            );
          }
          if (block.type === "external-resource") {
            return <ExternalResourceBlock key={block.id} block={block} notebookId={notebookId} />;
          }
          if (block.type === "practical-exercise") {
            return <PracticalExerciseBlock key={block.id} block={block} />;
          }
          return <LegacyBlock key={block.id} block={block} />;
        })}
      </div>
    </div>
  );
}

const STATUS_CYCLE: Record<PageStatus, PageStatus> = {
  pending: "in-progress",
  "in-progress": "completed",
  completed: "pending",
};

function StatusIcon({ status }: { status: string }) {
  if (status === "completed") {
    return <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />;
  }
  if (status === "in-progress") {
    return <CircleDotDashed className="h-3.5 w-3.5 text-[#f3701e]" />;
  }
  return <Circle className="h-3.5 w-3.5 text-[#333]" />;
}

export default function NotebookPage() {
  const params = useParams();
  const [notebook, setNotebook] = useState<NotebookDetailResponse | null>(null);
  const [activePageId, setActivePageId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [newPageOpen, setNewPageOpen] = useState(false);
  const [deletingPageId, setDeletingPageId] = useState<string | null>(null);

  useEffect(() => {
    const id = params.id as string;
    if (!id) return;

    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const data = await getNotebook(id);
        if (!cancelled) {
          setNotebook(data);
          if (data.pages.length > 0) {
            setActivePageId(data.pages[0].id);
          }
          setErrorMsg(null);
        }
      } catch (err) {
        if (!cancelled) {
          const msg = err instanceof ApiError ? err.message : "Erro ao carregar notebook";
          setErrorMsg(msg);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [params.id]);

  const activePage = notebook?.pages.find((p) => p.id === activePageId) || null;
  const percentage = notebook?.completion_percentage ?? 0;

  const handleCyclePageStatus = async (page: NotebookPageResponse) => {
    if (!notebook) return;
    const next = STATUS_CYCLE[(page.status as PageStatus) || "pending"];
    try {
      const res = await updatePageStatus(page.id, next);
      setNotebook((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          completion_percentage: res.completion_percentage,
          pages: prev.pages.map((p) =>
            p.id === page.id ? { ...p, status: res.status } : p
          ),
        };
      });
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : "Erro ao atualizar status";
      setErrorMsg(msg);
    }
  };

  const handleDeletePage = async (page: NotebookPageResponse) => {
    if (!notebook) return;
    const confirmed = window.confirm(
      `Deletar a pagina "${page.title}"?`
    );
    if (!confirmed) return;

    setDeletingPageId(page.id);
    try {
      const res = await deletePage(page.id);
      setNotebook((prev) => {
        if (!prev) return prev;
        const newPages = prev.pages.filter((p) => p.id !== page.id);
        return {
          ...prev,
          completion_percentage: res.completion_percentage,
          pages: newPages,
        };
      });
      if (activePageId === page.id) {
        const remaining = notebook.pages.filter((p) => p.id !== page.id);
        setActivePageId(remaining.length > 0 ? remaining[0].id : null);
      }
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : "Erro ao deletar pagina";
      setErrorMsg(msg);
    } finally {
      setDeletingPageId(null);
    }
  };

  const handlePageCreated = (page: PageCreateResponse) => {
    setNotebook((prev) => {
      if (!prev) return prev;
      const newPage: NotebookPageResponse = {
        id: page.id,
        title: page.title,
        status: page.status,
        sort_order: page.sort_order,
        blocks: page.blocks,
      };
      return {
        ...prev,
        completion_percentage: page.completion_percentage,
        pages: [...prev.pages, newPage],
      };
    });
    setActivePageId(page.id);
  };

  return (
    <div className="flex h-screen bg-[#0a0a0a]">
      <NewPageDialog
        open={newPageOpen}
        notebookId={(params.id as string) || ""}
        onClose={() => setNewPageOpen(false)}
        onCreated={handlePageCreated}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="border-b border-[#1e1e1e] bg-[#0a0a0a] px-6 py-3 flex-shrink-0">
          <div className="flex items-center gap-3">
            <Link
              href="/notebooks"
              className="flex items-center gap-1 text-[#555] hover:text-[#e8d8c9] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="text-xs font-mono uppercase">Voltar</span>
            </Link>
            <Separator orientation="vertical" className="h-3 bg-[#1e1e1e]" />
            <div className="flex items-center gap-1.5 text-[#444] text-xs font-mono">
              <Clock className="h-3 w-3" />
              <span>
                {notebook
                  ? new Date(notebook.updated_at).toLocaleString("pt-BR")
                  : "..."}
              </span>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                className="text-[#555] hover:text-[#e8d8c9] hover:bg-[#111] text-xs font-mono"
                onClick={() => setSidebarOpen(!sidebarOpen)}
              >
                <Lightbulb className="h-3.5 w-3.5 mr-1.5 text-[#f3701e]" />
                {sidebarOpen ? "Ocultar" : "Chat"}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="text-[#333] hover:text-[#555] h-7 w-7"
              >
                <MoreVertical className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-auto">
          <div className="max-w-3xl mx-auto px-8 py-8">
            <h1 className="text-2xl font-black text-[#e8d8c9] tracking-tight mb-1">
              {notebook?.title || "Carregando..."}
            </h1>
            {notebook?.objective && (
              <p className="text-[#555] font-mono text-xs mb-5">
                {notebook.objective}
              </p>
            )}

            {notebook && (
              <div className="mb-6">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-[#444]">
                    Dominio
                  </span>
                  <span className="text-[10px] font-mono font-bold text-[#f3701e]">
                    {percentage}%
                  </span>
                </div>
                <div className="h-1 bg-[#1e1e1e]">
                  <div
                    className="h-full bg-[#f3701e] transition-all duration-300"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            )}

            {loading && (
              <div className="flex items-center gap-2 text-[#444] py-12">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="font-mono text-xs uppercase">
                  Carregando notebook...
                </span>
              </div>
            )}

            {errorMsg && (
              <div className="flex items-center gap-2 p-3 bg-[#f3701e]/5 border border-[#f3701e]/20 mb-4">
                <AlertTriangle className="h-4 w-4 text-[#f3701e] flex-shrink-0" />
                <span className="text-xs text-[#f3701e] font-mono">
                  {errorMsg}
                </span>
              </div>
            )}

            {!loading && notebook && (
              <>
                <div className="flex items-stretch gap-0.5 mb-6 border-b border-[#1e1e1e] overflow-x-auto pb-px">
                  {notebook.pages.map((page) => {
                    const isActive = page.id === activePageId;
                    const isDeleting = deletingPageId === page.id;
                    return (
                      <div
                        key={page.id}
                        className={cn(
                          "group flex items-center transition-all",
                          isActive
                            ? "bg-[#111]"
                            : "hover:bg-[#111]"
                        )}
                      >
                        <button
                          onClick={() => handleCyclePageStatus(page)}
                          className="px-2 py-2 border-r border-[#1e1e1e]"
                          title={`Status: ${page.status}`}
                        >
                          <StatusIcon status={page.status} />
                        </button>
                        <button
                          onClick={() => setActivePageId(page.id)}
                          className={cn(
                            "px-3 py-2 text-[11px] font-mono uppercase tracking-wider whitespace-nowrap transition-all",
                            isActive
                              ? "text-[#e8d8c9] font-bold border-b border-[#f3701e]"
                              : "text-[#555] hover:text-[#e8d8c9]"
                          )}
                        >
                          {page.title}
                        </button>
                        <button
                          onClick={() => handleDeletePage(page)}
                          disabled={isDeleting}
                          className="px-2 opacity-0 group-hover:opacity-100 transition-opacity text-[#333] hover:text-[#f3701e]"
                          title="Deletar pagina"
                        >
                          {isDeleting ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Trash2 className="h-3 w-3" />
                          )}
                        </button>
                      </div>
                    );
                  })}

                  <button
                    onClick={() => setNewPageOpen(true)}
                    className="px-3 py-2 text-[11px] font-mono uppercase tracking-wider text-[#f3701e] hover:bg-[#f3701e] hover:text-[#111] flex items-center gap-1 whitespace-nowrap transition-colors font-bold"
                  >
                    <Plus className="h-3 w-3" />
                    Nova
                  </button>
                </div>

                {activePage && <PageRenderer page={activePage} notebookId={(params.id as string) || ""} />}

                {!activePage && notebook.pages.length === 0 && (
                  <div className="border border-dashed border-[#2a2a2a] p-12 text-center">
                    <p className="text-[#555] font-semibold text-sm">
                      Nenhuma pagina ainda
                    </p>
                    <p className="text-[#333] text-xs mt-1 font-mono">
                      Clique em &quot;Nova&quot; para expandir este caderno
                    </p>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {sidebarOpen && (
        <div className="w-[30%] min-w-[300px] max-w-[400px] flex flex-col border-l border-[#1e1e1e]">
          <AgentChat
            sessionId={params.id as string}
            notebookId={params.id as string}
            title="Chat com Agente"
            className="h-full"
          />
        </div>
      )}
    </div>
  );
}
