"use client";

import { useState, useEffect, useMemo } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  ReactFlow,
  Background,
  Controls,
  type Node,
  type Edge,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import dagre from "dagre";

interface RawNode {
  id: string;
  label: string;
  node_type?: string;
}

interface RawEdge {
  id: string;
  source: string;
  target: string;
}

function layoutWithDagre(rawNodes: RawNode[], rawEdges: RawEdge[]): { nodes: Node[]; edges: Edge[] } {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: "TB", ranksep: 80, nodesep: 50 });

  rawNodes.forEach((n) => {
    g.setNode(n.id, { width: 160, height: 40, label: n.label || n.id });
  });
  rawEdges.forEach((e) => {
    if (g.hasNode(e.source) && g.hasNode(e.target)) {
      g.setEdge(e.source, e.target);
    }
  });

  dagre.layout(g);

  const nodes: Node[] = rawNodes.map((n) => {
    const pos = g.node(n.id);
    return {
      id: n.id,
      type: "default",
      position: { x: pos.x - 80, y: pos.y - 20 },
      data: { label: n.label || n.id },
      style: {
        background: n.node_type === "root" ? "#f3701e" : "#111",
        color: n.node_type === "root" ? "#111" : "#e8d8c9",
        border: "2px solid #4b607f",
        borderRadius: 0,
        fontSize: 11,
        fontWeight: "bold",
        textTransform: "uppercase",
        padding: "6px 10px",
        fontFamily: "monospace",
      },
    };
  });

  const edges: Edge[] = rawEdges.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    style: { stroke: "#4b607f", strokeWidth: 2 },
    animated: false,
  }));

  return { nodes, edges };
}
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
  Play,
  ChevronUp,
  ChevronDown,
  Network,
  Type,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  getNotebook,
  updatePageStatus,
  deletePage,
  createCustomTextBlock,
  generateInfographic,
  expandInfographicNode,
  updateInfographicContent,
  deleteBlock,
  reorderBlocks,
  updateBlockContent,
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

  const resourceType = block.resource_type || "";
  const isVideo = resourceType === "video";
  const isAcademic = resourceType === "academic-paper";
  const isOfficial = resourceType === "official-doc";

  const Icon = isVideo ? Play : isAcademic ? BookOpen : Globe;
  const typeTag = isVideo ? "VIDEO" : isAcademic ? "ACADEMICO" : isOfficial ? "DOCUMENTACAO" : "RECURSO";
  const tagBg = isVideo ? "bg-[#2a2a2a] text-[#e8d8c9]" : isAcademic ? "bg-[#4b607f] text-[#e8d8c9]" : "bg-[#f3701e]/10 text-[#f3701e]";
  const iconBg = isVideo ? "bg-[#2a2a2a]" : isAcademic ? "bg-[#4b607f]/20" : "bg-[#f3701e]/10";
  const iconColor = isVideo ? "text-[#e8d8c9]" : isAcademic ? "text-[#4b607f]" : "text-[#f3701e]";

  return (
    <>
      <div className="my-3 bg-[#111] border border-[#1e1e1e] hover:border-b-[#f3701e] hover:border-b-2 transition-colors group">
        <div className="flex items-center gap-3 p-3">
          <div className={`h-8 w-8 ${iconBg} border border-[#2a2a2a] flex items-center justify-center flex-shrink-0`}>
            <Icon className={`h-4 w-4 ${iconColor}`} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`${tagBg} text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 flex-shrink-0`}>
                {typeTag}
              </span>
              <p className="text-[#e8d8c9] text-sm font-medium truncate group-hover:text-[#f3701e] transition-colors">
                {block.content}
              </p>
              {block.reading_priority === "read-now" && (
                <span className="bg-[#f3701e] text-[#111111] text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 flex-shrink-0">
                  LER AGORA
                </span>
              )}
              {block.reading_priority === "read-later" && (
                <span className="bg-[#4b607f] text-[#e8d8c9] text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 flex-shrink-0">
                  LER DEPOIS
                </span>
              )}
            </div>
            {block.justification && (
              <p className="text-[10px] text-[#888] mt-0.5 italic truncate">
                {block.justification}
              </p>
            )}
            {!block.justification && block.trigger_moment && (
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

function CustomTextBlock({
  block,
  onUpdate,
}: {
  block: NotebookBlockResponse;
  onUpdate: (id: string, content: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(block.content);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onUpdate(block.id, text);
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="my-3 border-l-2 border-[#4b607f] pl-3 py-1">
      <div className="flex items-center gap-2 mb-1 text-[#4b607f]">
        <Type className="h-3.5 w-3.5" />
        <span className="text-[10px] font-mono uppercase tracking-widest font-bold">
          Anotacao
        </span>
      </div>
      {editing ? (
        <div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={4}
            maxLength={5000}
            className="w-full bg-[#0a0a0a] border border-[#4b607f]/30 text-[#e8d8c9] px-3 py-2 text-sm focus:outline-none focus:border-[#f3701e] transition-colors resize-none"
          />
          <div className="flex gap-2 mt-2">
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-3 py-1 bg-[#f3701e] text-[#111] text-[10px] font-bold uppercase tracking-wider hover:shadow-[2px_2px_0px_0px_rgba(243,112,30,0.3)] transition-all disabled:opacity-50"
            >
              {saving ? "SALVANDO..." : "SALVAR"}
            </button>
            <button
              onClick={() => { setText(block.content); setEditing(false); }}
              className="px-3 py-1 border border-[#2a2a2a] text-[#555] text-[10px] font-bold uppercase tracking-wider hover:text-[#e8d8c9] transition-colors"
            >
              CANCELAR
            </button>
          </div>
        </div>
      ) : (
        <div
          onClick={() => setEditing(true)}
          className="cursor-pointer min-h-[40px]"
        >
          {block.content ? (
            <p className="text-[#e8d8c9]/80 text-sm leading-relaxed whitespace-pre-wrap">{block.content}</p>
          ) : (
            <p className="text-[#333] text-sm italic">Clique para escrever...</p>
          )}
        </div>
      )}
    </div>
  );
}

function InfographicBlock({
  block,
  onDelete,
  onRegenerate,
  onContentChanged,
}: {
  block: NotebookBlockResponse;
  onDelete: (blockId: string) => void;
  onRegenerate: (blockId: string) => void;
  onContentChanged: (blockId: string, data: { nodes: unknown[]; edges: unknown[] }) => void;
}) {
  const [localOverrides, setLocalOverrides] = useState<{ nodes: RawNode[]; edges: RawEdge[] } | null>(null);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [expanding, setExpanding] = useState(false);

  const parsedContent = useMemo(() => {
    try {
      const data = JSON.parse(block.content);
      return {
        nodes: (data.nodes || []) as RawNode[],
        edges: (data.edges || []) as RawEdge[],
      };
    } catch {
      return { nodes: [] as RawNode[], edges: [] as RawEdge[] };
    }
  }, [block.content]);

  const rawData = localOverrides ?? parsedContent;

  const layouted = useMemo(() => {
    if (rawData.nodes.length === 0) return { nodes: [], edges: [] };
    return layoutWithDagre(rawData.nodes, rawData.edges);
  }, [rawData]);

  const handleExpandNode = async () => {
    if (!selectedNode) return;
    const node = rawData.nodes.find((n) => n.id === selectedNode);
    if (!node) return;

    setExpanding(true);
    try {
      const result = await expandInfographicNode(block.id, node.label, block.placeholder || "");
      const newData = {
        nodes: [...rawData.nodes, ...result.new_nodes],
        edges: [...rawData.edges, ...result.new_edges],
      };
      setLocalOverrides(newData);
      onContentChanged(block.id, newData);
      setSelectedNode(null);
    } catch {
      // erro silencioso
    } finally {
      setExpanding(false);
    }
  };

  if (rawData.nodes.length === 0) {
    return (
      <div className="my-3 h-24 border-2 border-[#4b607f] bg-[#111] flex items-center justify-center">
        <p className="text-[#555] text-xs font-mono uppercase">Mapa mental vazio</p>
      </div>
    );
  }

  return (
    <div className="my-3 border-2 border-[#4b607f] bg-[#111]">
      <div className="flex items-center gap-2 px-3 py-1.5 border-b-2 border-[#4b607f] bg-[#0d0d0d]">
        <Network className="h-3.5 w-3.5 text-[#4b607f]" />
        <span className="text-[10px] font-mono uppercase tracking-widest text-[#4b607f] font-bold">
          Mapa Mental
        </span>
        <span className="text-[9px] font-mono text-[#555]">
          {rawData.nodes.length} nos / {rawData.edges.length} conexoes
        </span>
        <div className="ml-auto flex gap-1">
          <button
            onClick={() => onRegenerate(block.id)}
            className="px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider border border-[#4b607f]/30 text-[#4b607f] hover:bg-[#4b607f] hover:text-[#e8d8c9] transition-colors"
          >
            REGERAR + DETALHES
          </button>
          <button
            onClick={() => onDelete(block.id)}
            className="px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider border border-red-500/30 text-red-400 hover:bg-red-500/20 transition-colors"
          >
            DELETAR
          </button>
        </div>
      </div>
      <div className="h-96 overflow-hidden relative">
        <ReactFlow
          nodes={layouted.nodes}
          edges={layouted.edges}
          fitView
          proOptions={{ hideAttribution: true }}
          minZoom={0.3}
          maxZoom={2}
          onNodeClick={(_, n) => setSelectedNode(n.id)}
          onPaneClick={() => setSelectedNode(null)}
          defaultEdgeOptions={{
            style: { stroke: "#4b607f", strokeWidth: 2 },
            animated: false,
          }}
        >
          <Background color="#2a2a2a" gap={20} size={1} />
          <Controls
            showInteractive={false}
            style={{ border: "1px solid #2a2a2a", background: "#111" }}
          />
        </ReactFlow>
        {selectedNode && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 bg-[#0d0d0d] border border-[#f3701e] shadow-[4px_4px_0px_0px_rgba(243,112,30,0.3)]">
            <button
              onClick={handleExpandNode}
              disabled={expanding}
              className="px-3 py-2 text-[9px] font-bold uppercase tracking-wider text-[#f3701e] hover:bg-[#f3701e] hover:text-[#111] transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              {expanding ? <Loader2 className="h-3 w-3 animate-spin" /> : <Plus className="h-3 w-3" />}
              EXPANDIR CONCEITO
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function InsertBlockMenu({
  onInsertText,
  onInsertInfographic,
}: {
  onInsertText: () => void;
  onInsertInfographic: () => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative my-1">
      <button
        onClick={() => setOpen(!open)}
        className="w-full h-6 flex items-center justify-center border border-dashed border-[#2a2a2a] hover:border-[#4b607f] text-[#333] hover:text-[#555] transition-colors"
      >
        <Plus className="h-3 w-3" />
      </button>
      {open && (
        <div className="absolute left-1/2 -translate-x-1/2 z-20 bg-[#111] border border-[#4b607f]/30 shadow-[4px_4px_0px_0px_rgba(75,96,127,0.2)] mt-1">
          <button
            onClick={() => { setOpen(false); onInsertText(); }}
            className="flex items-center gap-2 w-full px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-[#e8d8c9] hover:bg-[#1a1a1a] transition-colors"
          >
            <Type className="h-3 w-3 text-[#4b607f]" />
            Novo Texto
          </button>
          <button
            onClick={() => { setOpen(false); onInsertInfographic(); }}
            className="flex items-center gap-2 w-full px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-[#e8d8c9] hover:bg-[#1a1a1a] transition-colors"
          >
            <Network className="h-3 w-3 text-[#f3701e]" />
            Gerar Mapa Mental
          </button>
        </div>
      )}
    </div>
  );
}

function BlockReorderButtons({
  onMoveUp,
  onMoveDown,
  canMoveUp,
  canMoveDown,
}: {
  onMoveUp: () => void;
  onMoveDown: () => void;
  canMoveUp: boolean;
  canMoveDown: boolean;
}) {
  return (
    <div className="flex flex-col gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
      <button
        onClick={onMoveUp}
        disabled={!canMoveUp}
        className="text-[#333] hover:text-[#f3701e] disabled:text-[#1e1e1e] transition-colors"
      >
        <ChevronUp className="h-3 w-3" />
      </button>
      <button
        onClick={onMoveDown}
        disabled={!canMoveDown}
        className="text-[#333] hover:text-[#f3701e] disabled:text-[#1e1e1e] transition-colors"
      >
        <ChevronDown className="h-3 w-3" />
      </button>
    </div>
  );
}

function PageRenderer({
  page,
  notebookId,
  onInsertText,
  onInsertInfographic,
  onUpdateBlockContent,
  onMoveBlock,
  onDeleteBlock,
  onRegenerateInfographic,
  onInfographicContentChanged,
}: {
  page: NotebookPageResponse;
  notebookId: string;
  onInsertText: (pageId: string, sortOrder: number) => void;
  onInsertInfographic: (pageId: string, sortOrder: number) => void;
  onUpdateBlockContent: (blockId: string, content: string) => void;
  onMoveBlock: (pageId: string, blockIds: string[], fromIndex: number, toIndex: number) => void;
  onDeleteBlock: (blockId: string) => void;
  onRegenerateInfographic: (blockId: string) => void;
  onInfographicContentChanged: (blockId: string, data: { nodes: unknown[]; edges: unknown[] }) => void;
}) {
  const sortedBlocks = [...page.blocks].sort((a, b) => a.sort_order - b.sort_order);
  const blockIds = sortedBlocks.map((b) => b.id);

  return (
    <div>
      <h2 className="text-xl font-black text-[#e8d8c9] tracking-tight mb-4 pb-2 border-b border-[#1e1e1e]">
        {page.title}
      </h2>
      <div>
        <InsertBlockMenu
          onInsertText={() => onInsertText(page.id, -1)}
          onInsertInfographic={() => onInsertInfographic(page.id, -1)}
        />
        {sortedBlocks.map((block, idx) => (
          <div key={block.id}>
            <div className="group relative flex items-start gap-1">
              <div className="flex-1 min-w-0">
                {block.type === "foundation" && <FoundationBlock content={block.content} />}
                {block.type === "reference" && (
                  <ReferenceBlock content={block.content} placeholder={block.placeholder} />
                )}
                {block.type === "reflection-prompt" && (
                  <ReflectionPromptBlock
                    blockId={block.id}
                    prompt={block.placeholder || block.content}
                    initialResponse={block.user_response || ""}
                  />
                )}
                {block.type === "external-resource" && (
                  <ExternalResourceBlock block={block} notebookId={notebookId} />
                )}
                {block.type === "practical-exercise" && (
                  <PracticalExerciseBlock block={block} />
                )}
                {block.type === "custom-text" && (
                  <CustomTextBlock block={block} onUpdate={onUpdateBlockContent} />
                )}
                {block.type === "infographic" && (
                  <InfographicBlock
                    block={block}
                    onDelete={onDeleteBlock}
                    onRegenerate={onRegenerateInfographic}
                    onContentChanged={onInfographicContentChanged}
                  />
                )}
                {block.type !== "foundation" && block.type !== "reference" &&
                  block.type !== "reflection-prompt" && block.type !== "external-resource" &&
                  block.type !== "practical-exercise" && block.type !== "custom-text" &&
                  block.type !== "infographic" && <LegacyBlock block={block} />}
              </div>
              <BlockReorderButtons
                onMoveUp={() => onMoveBlock(page.id, blockIds, idx, idx - 1)}
                onMoveDown={() => onMoveBlock(page.id, blockIds, idx, idx + 1)}
                canMoveUp={idx > 0}
                canMoveDown={idx < sortedBlocks.length - 1}
              />
            </div>
            <InsertBlockMenu
              onInsertText={() => onInsertText(page.id, block.sort_order)}
              onInsertInfographic={() => onInsertInfographic(page.id, block.sort_order)}
            />
          </div>
        ))}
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

  const handleInsertCustomText = async (pageId: string, sortOrder: number) => {
    try {
      const newBlock = await createCustomTextBlock(pageId, "", sortOrder);
      setNotebook((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          pages: prev.pages.map((p) => {
            if (p.id !== pageId) return p;
            const blocks = [...p.blocks];
            const insertIdx = blocks.findIndex((b) => b.sort_order > sortOrder);
            const block: NotebookBlockResponse = {
              id: newBlock.id,
              type: "custom-text",
              content: "",
              placeholder: "",
              sort_order: newBlock.sort_order,
            };
            if (insertIdx >= 0) {
              blocks.splice(insertIdx, 0, block);
            } else {
              blocks.push(block);
            }
            return { ...p, blocks };
          }),
        };
      });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Erro ao criar bloco";
      setErrorMsg(msg);
    }
  };

  const [infographicTopic, setInfographicTopic] = useState("");
  const [infographicSortOrder, setInfographicSortOrder] = useState(-1);
  const [infographicPageId, setInfographicPageId] = useState("");
  const [showInfographicInput, setShowInfographicInput] = useState(false);
  const [generatingInfographic, setGeneratingInfographic] = useState(false);

  const handleGenerateInfographic = async () => {
    if (!infographicTopic.trim()) return;
    setGeneratingInfographic(true);
    try {
      const result = await generateInfographic(infographicPageId, infographicTopic, infographicSortOrder);
      setNotebook((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          pages: prev.pages.map((p) => {
            if (p.id !== infographicPageId) return p;
            return { ...p, blocks: [...p.blocks, {
              id: result.block_id,
              type: "infographic",
              content: "",
              placeholder: infographicTopic,
              sort_order: infographicSortOrder + 1,
            }] };
          }),
        };
      });
      setShowInfographicInput(false);
      setInfographicTopic("");
      await reloadNotebook();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Erro ao gerar mapa mental";
      setErrorMsg(msg);
    } finally {
      setGeneratingInfographic(false);
    }
  };

  const handleUpdateBlockContent = async (blockId: string, content: string) => {
    await updateBlockContent(blockId, { content });
  };

  const handleDeleteBlock = async (blockId: string) => {
    try {
      await deleteBlock(blockId);
      await reloadNotebook();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Erro ao deletar bloco";
      setErrorMsg(msg);
    }
  };

  const handleRegenerateInfographic = async (blockId: string) => {
    const block = notebook?.pages.flatMap((p) => p.blocks).find((b) => b.id === blockId);
    if (!block) return;
    try {
      await generateInfographic(activePage?.id || "", block.placeholder || "Mapa mental", block.sort_order, true);
      await reloadNotebook();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Erro ao regerar infografico";
      setErrorMsg(msg);
    }
  };

  const handleInfographicContentChanged = async (blockId: string, data: { nodes: unknown[]; edges: unknown[] }) => {
    try {
      await updateInfographicContent(blockId, data);
    } catch {
      // erro silencioso
    }
  };

  const handleMoveBlock = async (pageId: string, blockIds: string[], fromIndex: number, toIndex: number) => {
    const reordered = [...blockIds];
    const [moved] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, moved);
    setNotebook((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        pages: prev.pages.map((p) => {
          if (p.id !== pageId) return p;
          const blocks = reordered.map((id, idx) => {
            const existing = p.blocks.find((b) => b.id === id)!;
            return { ...existing, sort_order: idx };
          });
          return { ...p, blocks };
        }),
      };
    });
    try {
      await reorderBlocks(pageId, reordered);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Erro ao reordenar";
      setErrorMsg(msg);
      await reloadNotebook();
    }
  };

  const reloadNotebook = async () => {
    const id = params.id as string;
    if (!id) return;
    try {
      const data = await getNotebook(id);
      setNotebook(data);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Erro ao recarregar";
      setErrorMsg(msg);
    }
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

                {activePage && (
                  <PageRenderer
                    page={activePage}
                    notebookId={(params.id as string) || ""}
                    onInsertText={handleInsertCustomText}
                    onInsertInfographic={(pageId, sortOrder) => {
                      setInfographicPageId(pageId);
                      setInfographicSortOrder(sortOrder);
                      setShowInfographicInput(true);
                    }}
                    onUpdateBlockContent={handleUpdateBlockContent}
                    onMoveBlock={handleMoveBlock}
                    onDeleteBlock={handleDeleteBlock}
                    onRegenerateInfographic={handleRegenerateInfographic}
                    onInfographicContentChanged={handleInfographicContentChanged}
                  />
                )}

                {showInfographicInput && (
                  <div className="fixed inset-0 z-[100] flex items-center justify-center">
                    <div className="absolute inset-0 bg-black/60" onClick={() => setShowInfographicInput(false)} />
                    <div className="relative bg-[#111] border border-[#4b607f] w-full max-w-sm p-0 z-10 shadow-[8px_8px_0px_0px_rgba(75,96,127,0.3)]">
                      <div className="flex items-center justify-between p-4 border-b border-[#4b607f]/30">
                        <h2 className="text-sm font-black uppercase tracking-tighter text-[#e8d8c9]">GERAR MAPA MENTAL</h2>
                        <button onClick={() => setShowInfographicInput(false)} className="text-[#555] hover:text-[#e8d8c9] transition-colors"><X className="h-4 w-4" /></button>
                      </div>
                      <div className="p-4 space-y-3">
                        <input
                          type="text"
                          value={infographicTopic}
                          onChange={(e) => setInfographicTopic(e.target.value)}
                          maxLength={500}
                          placeholder="Sobre o que e o mapa?"
                          className="w-full bg-[#0a0a0a] border border-[#4b607f]/30 text-[#e8d8c9] px-3 py-2 text-sm focus:outline-none focus:border-[#f3701e] transition-colors"
                          onKeyDown={(e) => { if (e.key === "Enter") handleGenerateInfographic(); }}
                        />
                        <button
                          onClick={handleGenerateInfographic}
                          disabled={generatingInfographic || !infographicTopic.trim()}
                          className="w-full bg-[#f3701e] text-[#111111] py-2.5 text-xs font-black uppercase tracking-wider hover:shadow-[4px_4px_0px_0px_rgba(243,112,30,0.4)] transition-all disabled:opacity-50"
                        >
                          {generatingInfographic ? "GERANDO VIA LM STUDIO..." : "GERAR"}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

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
