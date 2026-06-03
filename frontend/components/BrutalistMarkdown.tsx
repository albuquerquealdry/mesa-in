"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Components } from "react-markdown";

interface BrutalistMarkdownProps {
  content: string;
  className?: string;
}

const components: Components = {
  h1: ({ children }) => (
    <h1 className="text-sm font-black uppercase tracking-tight text-[#e8d8c9] border-l-2 border-[#f3701e] pl-2 mt-3 mb-2 first:mt-0">
      {children}
    </h1>
  ),
  h2: ({ children }) => (
    <h2 className="text-xs font-black uppercase tracking-tight text-[#e8d8c9] border-l-2 border-[#f3701e] pl-2 mt-3 mb-2 first:mt-0">
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className="text-xs font-bold uppercase tracking-wide text-[#f3701e] mt-2 mb-1">
      {children}
    </h3>
  ),
  h4: ({ children }) => (
    <h4 className="text-[10px] font-bold uppercase tracking-wide text-[#e8d8c9] mt-2 mb-1">
      {children}
    </h4>
  ),
  p: ({ children }) => (
    <p className="text-xs text-[#e8d8c9]/80 leading-relaxed my-1">{children}</p>
  ),
  strong: ({ children }) => (
    <strong className="text-[#f3701e] font-bold">{children}</strong>
  ),
  em: ({ children }) => <em className="text-[#e8d8c9] italic">{children}</em>,
  ul: ({ children }) => (
    <ul className="my-2 ml-1 space-y-0.5 list-none">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="my-2 ml-1 space-y-0.5 list-none">{children}</ol>
  ),
  li: ({ children }) => (
    <li className="flex items-start gap-2 text-xs text-[#e8d8c9]/80">
      <span className="mt-1.5 h-1 w-1 bg-[#f3701e] flex-shrink-0" />
      <div className="flex-1 min-w-0">{children}</div>
    </li>
  ),
  a: ({ children, href }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-[#f3701e] underline decoration-1 underline-offset-2 hover:text-[#e8d8c9] transition-colors"
    >
      {children}
    </a>
  ),
  code: ({ className, children, ...props }) => {
    const isInline = !className?.includes("language-");
    if (isInline) {
      return (
        <code
          className="bg-[#1e1e1e] text-[#f3701e] font-mono text-[10px] px-1 py-0.5 border border-[#2a2a2a]"
          {...props}
        >
          {children}
        </code>
      );
    }
    return (
      <code className="font-mono text-[10px] text-[#e8d8c9]" {...props}>
        {children}
      </code>
    );
  },
  pre: ({ children }) => (
    <pre className="bg-[#0a0a0a] border border-[#1e1e1e] p-3 my-2 font-mono text-[10px] text-[#e8d8c9] overflow-x-auto">
      {children}
    </pre>
  ),
  blockquote: ({ children }) => (
    <blockquote className="border-l-2 border-[#f3701e] pl-3 my-2 text-[#e8d8c9]/50 italic">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="border-t border-[#1e1e1e] my-3" />,
  table: ({ children }) => (
    <div className="overflow-x-auto my-2">
      <table className="border border-[#1e1e1e] text-[10px] text-[#e8d8c9] font-mono">
        {children}
      </table>
    </div>
  ),
  thead: ({ children }) => (
    <thead className="bg-[#111] border-b border-[#1e1e1e]">
      {children}
    </thead>
  ),
  th: ({ children }) => (
    <th className="border border-[#1e1e1e] px-2 py-1 text-left uppercase tracking-wide text-[#f3701e] font-bold">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="border border-[#1e1e1e] px-2 py-1">{children}</td>
  ),
};

export function BrutalistMarkdown({ content, className = "" }: BrutalistMarkdownProps) {
  return (
    <div className={`brutalist-markdown ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={components}
        skipHtml={true}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
