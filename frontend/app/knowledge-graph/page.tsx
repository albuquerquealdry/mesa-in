"use client";

import { useState, useCallback, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  X,
  FileText,
  TrendingUp,
  Target,
  Network,
  Loader2,
  AlertTriangle,
  ArrowLeft,
} from "lucide-react";

import CustomNode from "./components/CustomNode";
import { getKnowledgeGraph, ApiError } from "@/services/api";
import type { GraphResponse } from "@/services/api";

const nodeTypes = {
  custom: CustomNode,
};

interface NodeData extends Record<string, unknown> {
  label: string;
  type: "notebook" | "page";
  completion_percentage: number;
  status?: string;
  notebook_id?: string;
}

interface LayoutPosition {
  x: number;
  y: number;
}

function computeLayout(graph: GraphResponse): Record<string, LayoutPosition> {
  const positions: Record<string, LayoutPosition> = {};
  const notebooks = graph.nodes.filter((n) => n.type === "notebook");
  const centerX = 0;
  const centerY = 0;
  const notebookRadius = 280;
  const pageRadius = 550;

  notebooks.forEach((nb, nbIdx) => {
    const sectorAngle = (2 * Math.PI) / Math.max(notebooks.length, 1);
    const nbAngle = sectorAngle * nbIdx - Math.PI / 2;
    positions[nb.id] = {
      x: centerX + Math.cos(nbAngle) * notebookRadius,
      y: centerY + Math.sin(nbAngle) * notebookRadius,
    };

    const pages = graph.nodes.filter(
      (n) => n.type === "page" && n.notebook_id === nb.id.replace("notebook:", "")
    );
    const sectorWidth = sectorAngle * 0.85;
    pages.forEach((page, pIdx) => {
      const t = pages.length === 1 ? 0.5 : pIdx / (pages.length - 1);
      const angle = nbAngle - sectorWidth / 2 + t * sectorWidth;
      positions[page.id] = {
        x: centerX + Math.cos(angle) * pageRadius,
        y: centerY + Math.sin(angle) * pageRadius,
      };
    });
  });

  return positions;
}

export default function KnowledgeGraphPage() {
  const [graphData, setGraphData] = useState<GraphResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [nodes, setNodes, onNodesChange] = useNodesState<Node<NodeData>>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [selectedNode, setSelectedNode] = useState<Node<NodeData> | null>(null);

  useEffect(() => {
    setLoading(true);
    getKnowledgeGraph()
      .then((data) => {
        setGraphData(data);
        setErrorMsg(null);
      })
      .catch((err) => {
        const msg =
          err instanceof ApiError ? err.message : "Erro ao carregar grafo";
        setErrorMsg(msg);
      })
      .finally(() => setLoading(false));
  }, []);

  const layoutNodes = useMemo<Node<NodeData>[]>(() => {
    if (!graphData) return [];
    const positions = computeLayout(graphData);
    return graphData.nodes.map((n) => ({
      id: n.id,
      type: "custom",
      position: positions[n.id] || { x: 0, y: 0 },
      data: {
        label: n.label,
        type: n.type as "notebook" | "page",
        completion_percentage: n.completion_percentage,
        status: n.status,
        notebook_id: n.notebook_id,
      },
    }));
  }, [graphData]);

  const layoutEdges = useMemo<Edge[]>(() => {
    if (!graphData) return [];
    return graphData.edges.map((e) => {
      const isHierarchy = e.kind === "hierarchy";
      return {
        id: e.id,
        source: e.source,
        target: e.target,
        type: isHierarchy ? "step" : "straight",
        animated: !isHierarchy,
        style: {
          stroke: isHierarchy ? "#333" : "#f3701e",
          strokeWidth: isHierarchy ? 1.5 : 1 + e.weight * 2,
          strokeDasharray: isHierarchy ? undefined : "4 4",
          opacity: isHierarchy ? 0.6 : 0.3 + e.weight * 0.7,
        },
      };
    });
  }, [graphData]);

  useEffect(() => {
    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [layoutNodes, layoutEdges, setNodes, setEdges]);

  const onNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    setSelectedNode(node as Node<NodeData>);
  }, []);

  const onPaneClick = useCallback(() => {
    setSelectedNode(null);
  }, []);

  const closeSidebar = () => setSelectedNode(null);

  const selectedIsPage = selectedNode?.data.type === "page";
  const pageNotebookId = selectedNode?.data.notebook_id;

  return (
    <div className="flex h-screen bg-[#0a0a0a] relative overflow-hidden">
      <div className="flex-1 relative">
        <header className="absolute top-0 left-0 right-0 z-10 border-b border-[#1e1e1e] bg-[#0a0a0a]/95 backdrop-blur-sm px-6 py-3">
          <div className="flex items-center gap-3">
            <Link
              href="/notebooks"
              className="flex items-center gap-1 text-[#555] hover:text-[#e8d8c9] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="text-xs font-mono uppercase">Voltar</span>
            </Link>
            <Separator orientation="vertical" className="h-3 bg-[#1e1e1e]" />
            <Network className="h-4 w-4 text-[#f3701e]" />
            <h1 className="text-base font-black text-[#e8d8c9] tracking-tight">
              Bussola
            </h1>
            <Badge
              variant="outline"
              className="border-[#2a2a2a] text-[#555] bg-transparent text-[10px] font-mono ml-auto px-2"
            >
              {graphData?.total_notebooks ?? 0} notebooks |{" "}
              {graphData?.total_pages ?? 0} paginas
            </Badge>
          </div>
        </header>

        <div className="h-full pt-12">
          {loading && (
            <div className="h-full flex items-center justify-center">
              <div className="flex items-center gap-2 text-[#444]">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="font-mono uppercase text-xs">
                  Carregando grafo...
                </span>
              </div>
            </div>
          )}

          {errorMsg && !loading && (
            <div className="h-full flex items-center justify-center p-8">
              <div className="max-w-md p-4 bg-[#111] border border-[#2a2a2a] flex items-start gap-3">
                <AlertTriangle className="h-4 w-4 text-[#f3701e] flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs text-[#e8d8c9] font-mono font-bold uppercase tracking-wide">
                    Falha ao carregar grafo
                  </p>
                  <p className="text-[10px] text-[#555] font-mono mt-1">
                    {errorMsg}
                  </p>
                </div>
              </div>
            </div>
          )}

          {!loading && !errorMsg && graphData && nodes.length === 0 && (
            <div className="h-full flex items-center justify-center p-8">
              <div className="max-w-md text-center">
                <p className="text-[#555] font-semibold text-sm">
                  Grafo vazio
                </p>
                <p className="text-[#333] text-xs mt-1 font-mono">
                  Crie notebooks para alimentar a bussola.
                </p>
              </div>
            </div>
          )}

          {!loading && !errorMsg && nodes.length > 0 && (
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onNodeClick={onNodeClick}
              onPaneClick={onPaneClick}
              nodeTypes={nodeTypes}
              fitView
              fitViewOptions={{ padding: 0.2 }}
              minZoom={0.2}
              maxZoom={1.8}
            >
              <Background color="#1e1e1e" gap={24} size={1} />
              <Controls
                className="bg-[#111] border border-[#1e1e1e]"
                style={{ backgroundColor: "#111" }}
              />
              <MiniMap
                className="bg-[#111] border border-[#1e1e1e]"
                nodeStrokeWidth={3}
                nodeStrokeColor="#333"
                nodeColor={(node) => {
                  const d = node.data as unknown as NodeData;
                  return d.type === "notebook" ? "#f3701e" : "#333";
                }}
                maskColor="rgba(10, 10, 10, 0.8)"
                style={{ backgroundColor: "#111" }}
              />
            </ReactFlow>
          )}
        </div>
      </div>

      {selectedNode && (
        <div className="w-[340px] border-l border-[#1e1e1e] bg-[#0a0a0a] flex flex-col">
          <div className="border-b border-[#1e1e1e] py-3 px-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-[#f3701e]" />
                <span className="text-xs font-mono text-[#555] uppercase tracking-wider">
                  Detalhes
                </span>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-[#444] hover:text-[#e8d8c9] hover:bg-[#111]"
                onClick={closeSidebar}
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          <div className="flex-1 overflow-auto p-5 space-y-5">
            <div>
              <h2 className="text-lg font-black text-[#e8d8c9] tracking-tight border-l-2 border-[#f3701e] pl-3">
                {selectedNode.data.label}
              </h2>
              <Badge
                variant="outline"
                className={`mt-2 font-mono text-[10px] ${
                  selectedNode.data.type === "notebook"
                    ? "border-[#f3701e]/30 text-[#f3701e] bg-[#f3701e]/5"
                    : "border-[#2a2a2a] text-[#555] bg-transparent"
                }`}
              >
                {selectedNode.data.type === "notebook" ? "NOTEBOOK" : "PAGINA"}
              </Badge>
            </div>

            <Separator className="bg-[#1e1e1e]" />

            <div className="bg-[#111] border border-[#1e1e1e] p-4">
              <div className="flex items-center gap-3 mb-3">
                <TrendingUp className="h-4 w-4 text-[#f3701e]" />
                <div>
                  <p className="text-[10px] font-mono text-[#444] uppercase">
                    Dominio
                  </p>
                  <p className="text-xl font-black text-[#e8d8c9]">
                    {selectedNode.data.completion_percentage}%
                  </p>
                </div>
              </div>
              <div className="h-1 bg-[#1e1e1e]">
                <div
                  className="h-full bg-[#f3701e]"
                  style={{
                    width: `${selectedNode.data.completion_percentage}%`,
                  }}
                />
              </div>
            </div>

            {selectedIsPage && selectedNode.data.status && (
              <div className="bg-[#111] border border-[#1e1e1e] p-4">
                <p className="text-[10px] font-mono text-[#444] uppercase mb-1">
                  Status
                </p>
                <p className="text-sm font-bold text-[#e8d8c9] uppercase tracking-wide">
                  {selectedNode.data.status}
                </p>
              </div>
            )}

            <Separator className="bg-[#1e1e1e]" />

            {selectedIsPage && pageNotebookId && (
              <Link href={`/notebooks/${pageNotebookId}`}>
                <Button className="w-full bg-[#f3701e] hover:bg-[#e5650f] text-[#111] font-bold text-xs uppercase tracking-wide h-9">
                  <Target className="h-3.5 w-3.5 mr-1.5" />
                  Abrir Notebook
                </Button>
              </Link>
            )}

            {selectedNode.data.type === "notebook" && (
              <Link
                href={`/notebooks/${selectedNode.id.replace("notebook:", "")}`}
              >
                <Button className="w-full bg-[#f3701e] hover:bg-[#e5650f] text-[#111] font-bold text-xs uppercase tracking-wide h-9">
                  <Target className="h-3.5 w-3.5 mr-1.5" />
                  Abrir Notebook
                </Button>
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
