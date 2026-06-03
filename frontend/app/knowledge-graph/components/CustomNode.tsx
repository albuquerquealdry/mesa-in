"use client";

import { memo } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { BookMarked, FileText } from "lucide-react";

type NodeType = "notebook" | "page";

interface NodeData {
  label: string;
  type: NodeType;
  completion_percentage: number;
  status?: string;
}

function CustomNode(props: NodeProps) {
  const { data, selected } = props;
  const nodeData = data as unknown as NodeData;
  const label = nodeData?.label || "";
  const type = nodeData?.type || "page";
  const percentage = nodeData?.completion_percentage ?? 0;

  const isNotebook = type === "notebook";
  const Icon = isNotebook ? BookMarked : FileText;

  const opacity = isNotebook ? 1.0 : 0.5 + (percentage / 100) * 0.5;

  return (
    <div
      className="relative group cursor-pointer"
      style={{
        border: selected ? "2px solid #f3701e" : "1px solid #2a2a2a",
        backgroundColor: isNotebook ? "#f3701e" : "#111",
        boxShadow: selected
          ? "0 0 0 1px #f3701e"
          : "none",
        opacity,
        transition: "all 0.15s ease",
      }}
    >
      <Handle
        type="target"
        position={Position.Top}
        style={{
          width: 8,
          height: 8,
          background: "#f3701e",
          border: "1px solid #0a0a0a",
          borderRadius: 0,
        }}
      />
      <Handle
        type="source"
        position={Position.Bottom}
        style={{
          width: 8,
          height: 8,
          background: "#333",
          border: "1px solid #0a0a0a",
          borderRadius: 0,
        }}
      />

      <div
        className={`flex items-center gap-2.5 ${
          isNotebook ? "px-4 py-2.5" : "px-3 py-2"
        }`}
      >
        <Icon
          className="flex-shrink-0"
          size={isNotebook ? 20 : 16}
          color={isNotebook ? "#111" : "#f3701e"}
          strokeWidth={2}
        />
        <div className="flex flex-col">
          <span
            className={`font-bold uppercase tracking-wide whitespace-nowrap ${
              isNotebook ? "text-xs" : "text-[10px]"
            }`}
            style={{ color: isNotebook ? "#111" : "#e8d8c9" }}
          >
            {label.length > 35 ? label.slice(0, 35) + "..." : label}
          </span>
          {!isNotebook && (
            <span className="text-[9px] font-mono text-[#555]">
              {percentage}%
            </span>
          )}
        </div>
      </div>

      {!isNotebook && (
        <div className="h-0.5 bg-[#1e1e1e] w-full">
          <div
            className="h-full bg-[#f3701e]"
            style={{ width: `${percentage}%` }}
          />
        </div>
      )}
    </div>
  );
}

export default memo(CustomNode);
