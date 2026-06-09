"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Clock,
  Calendar,
  Zap,
  ArrowRight,
  Loader2,
  AlertTriangle,
  Mic,
} from "lucide-react";
import { getWeeklyEvents, listNotebooks, ApiError } from "@/services/api";
import type { CalendarEventResponse, NotebookListResponse } from "@/services/api";
import WeeklyProgress from "@/src/components/WeeklyProgress";

function toLocalISODateOnly(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function parseEventDate(isoStr: string): Date {
  const clean = isoStr.replace(/\.000Z?$/, "").replace(/[+-]\d{2}:\d{2}$/, "");
  const [datePart, timePart] = clean.split("T");
  const [y, mo, d] = datePart.split("-").map(Number);
  const [h, mi, s] = (timePart || "00:00:00").split(":").map(Number);
  return new Date(y, mo - 1, d, h, mi, s || 0);
}

export default function Dashboard() {
  const [todayEvents, setTodayEvents] = useState<CalendarEventResponse[]>([]);
  const [notebooks, setNotebooks] = useState<NotebookListResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [key, setKey] = useState(0);

  const refreshData = () => {
    setKey(prev => prev + 1);
  };

  const today = new Date();
  const todayStr = today.toLocaleDateString("pt-BR", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      const now = new Date();
      const todayKey = toLocalISODateOnly(now);
      setLoading(true);
      setError(null);
      try {
        const startOfWeek = new Date(now);
        const day = now.getDay();
        startOfWeek.setDate(now.getDate() - day + (day === 0 ? -6 : 1));
        startOfWeek.setHours(0, 0, 0, 0);
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(endOfWeek.getDate() + 7);

        const pad = (n: number) => String(n).padStart(2, "0");
        const localISO = (dt: Date) =>
          `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}:${pad(dt.getSeconds())}`;

        const [eventsData, notebooksData] = await Promise.all([
          getWeeklyEvents(localISO(startOfWeek), localISO(endOfWeek)),
          listNotebooks(),
        ]);

        if (cancelled) return;

        const filtered = eventsData.filter((ev) => {
          const start = parseEventDate(ev.start_time);
          return toLocalISODateOnly(start) === todayKey;
        });
        filtered.sort((a, b) => {
          const ta = parseEventDate(a.start_time).getTime();
          const tb = parseEventDate(b.start_time).getTime();
          return ta - tb;
        });

        setTodayEvents(filtered);
        setNotebooks(notebooksData);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : "Erro ao carregar dados");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => { cancelled = true; };
  }, [key]);

  const notebookMap = new Map(notebooks.map((nb) => [nb.id, nb]));

  const stats = [
    { label: "CADERNOS", value: String(notebooks.length), icon: Zap },
    { label: "ATIVIDADES HOJE", value: String(todayEvents.length), icon: Clock },
    {
      label: "HORAS AGENDADAS",
      value: (() => {
        const totalMs = todayEvents.reduce((acc, ev) => {
          const s = parseEventDate(ev.start_time);
          const e = parseEventDate(ev.end_time);
          return acc + (e.getTime() - s.getTime());
        }, 0);
        return `${Math.round(totalMs / 3600000)}h`;
      })(),
      icon: Calendar,
    },
  ];

  const isUrl = (str: string) => {
    try {
      new URL(str);
      return true;
    } catch {
      return false;
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <div className="p-8 max-w-6xl mx-auto">
        <header className="mb-10">
          <div className="flex items-center gap-2 text-[#555] mb-3">
            <Calendar className="h-3.5 w-3.5" />
            <span className="text-xs font-mono uppercase tracking-widest">{todayStr}</span>
          </div>
          <h1 className="text-2xl font-black text-[#e8d8c9] tracking-tight uppercase">
            Painel de Hoje
          </h1>
          <p className="text-[#555] mt-1 text-sm">
            Visao operacional do dia
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <Link
            href="/routine-chat"
            className="group bg-[#111111] border-2 border-[#4b607f] p-6 shadow-[4px_4px_0px_#f3701e] hover:shadow-[2px_2px_0px_#f3701e] hover:translate-y-[2px] hover:translate-x-[2px] transition-all"
          >
            <div className="flex items-center justify-between mb-4">
              <Mic className="h-8 w-8 text-[#f3701e]" />
              <ArrowRight className="h-5 w-5 text-[#4b607f] group-hover:text-[#e8d8c9] transition-colors" />
            </div>
            <h2 className="text-[#e8d8c9] font-black tracking-tighter uppercase text-xl mb-2">
              Arquiteto de Rotinas
            </h2>
            <p className="text-[#4b607f] font-mono text-sm">
              Planeje sua semana conversando por voz ou texto
            </p>
          </Link>

          <WeeklyProgress />
        </div>

        <div className="grid grid-cols-3 gap-3 mb-8">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="bg-[#111] border border-[#1e1e1e] p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[#555] text-[10px] font-mono uppercase tracking-wider mb-1">
                      {stat.label}
                    </p>
                    <p className="text-2xl font-black text-[#e8d8c9] tracking-tight">
                      {stat.value}
                    </p>
                  </div>
                  <Icon className="h-5 w-5 text-[#2a2a2a]" />
                </div>
              </div>
            );
          })}
        </div>

        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#555]" />
              <h2 className="text-sm font-bold text-[#e8d8c9] uppercase tracking-wider">
                Agenda de Hoje
              </h2>
            </div>
            <Link
              href="/calendar"
              className="text-[10px] font-mono uppercase tracking-wider text-[#4b607f] hover:text-[#e8d8c9] transition-colors"
            >
              VER SEMANA COMPLETA
            </Link>
          </div>

          {loading && (
            <div className="flex items-center gap-2 py-8">
              <Loader2 className="h-4 w-4 text-[#f3701e] animate-spin" />
              <span className="text-[11px] text-[#555] font-mono">CARREGANDO...</span>
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 px-4 py-2">
              <AlertTriangle className="h-3.5 w-3.5 text-red-400 flex-shrink-0" />
              <p className="text-[11px] text-red-400">{error}</p>
            </div>
          )}

          {!loading && !error && todayEvents.length === 0 && (
            <div className="border border-[#2a2a2a] bg-[#111] p-8 text-center">
              <p className="text-[#555] font-bold text-sm uppercase tracking-wider">
                Nenhuma atividade programada para hoje
              </p>
              <Link
                href="/calendar"
                className="inline-block mt-3 bg-[#f3701e] text-[#111111] px-4 py-2 text-[10px] font-black uppercase tracking-wider hover:shadow-[4px_4px_0px_0px_rgba(243,112,30,0.4)] transition-all"
              >
                Agendar no Calendario
              </Link>
            </div>
          )}

          {!loading && !error && todayEvents.length > 0 && (
            <div className="space-y-1">
              {todayEvents.map((ev) => {
                const start = parseEventDate(ev.start_time);
                const end = parseEventDate(ev.end_time);
                const startStr = `${String(start.getHours()).padStart(2, "0")}:${String(start.getMinutes()).padStart(2, "0")}`;
                const endStr = `${String(end.getHours()).padStart(2, "0")}:${String(end.getMinutes()).padStart(2, "0")}`;
                const hasNotebook = ev.related_notebook_id && notebookMap.has(ev.related_notebook_id);
                const hasUrl = isUrl(ev.description);
                const actionHref = hasNotebook ? `/notebooks/${ev.related_notebook_id}` : hasUrl ? ev.description : null;
                const actionLabel = hasNotebook ? "ACESSAR" : "ABRIR";

                const inner = (
                  <>
                    <div
                      className="h-9 w-1 flex-shrink-0"
                      style={{ backgroundColor: ev.color || "#f3701e" }}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-[10px] font-mono text-[#444]">{startStr} - {endStr}</span>
                        <span className="text-[10px] font-mono text-[#f3701e]/60 uppercase">[{ev.event_type}]</span>
                      </div>
                      <p className="text-sm text-[#e8d8c9] truncate">{ev.title}</p>
                    </div>
                    {actionHref && (
                      <span className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-[#555] group-hover:text-[#f3701e] transition-colors">
                        {actionLabel}
                        <ArrowRight className="h-3 w-3" />
                      </span>
                    )}
                  </>
                );

                if (actionHref && actionHref.startsWith("/")) {
                  return (
                    <Link
                      key={ev.id}
                      href={actionHref}
                      className="group flex items-center gap-4 bg-[#111] border border-[#1e1e1e] px-5 py-3.5 hover:border-[#2a2a2a] transition-colors cursor-pointer"
                    >
                      {inner}
                    </Link>
                  );
                }

                if (actionHref) {
                  return (
                    <a
                      key={ev.id}
                      href={actionHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-center gap-4 bg-[#111] border border-[#1e1e1e] px-5 py-3.5 hover:border-[#2a2a2a] transition-colors cursor-pointer"
                    >
                      {inner}
                    </a>
                  );
                }

                return (
                  <div
                    key={ev.id}
                    className="group flex items-center gap-4 bg-[#111] border border-[#1e1e1e] px-5 py-3.5 hover:border-[#2a2a2a] transition-colors"
                  >
                    {inner}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {notebooks.length > 0 && (
          <div className="mt-8">
            <div className="flex items-center gap-2 mb-4">
              <Zap className="h-4 w-4 text-[#f3701e]" />
              <h2 className="text-sm font-bold text-[#e8d8c9] uppercase tracking-wider">Cadernos Recentes</h2>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {notebooks.slice(0, 4).map((nb) => (
                <Link
                  key={nb.id}
                  href={`/notebooks/${nb.id}`}
                  className="group bg-[#111] border border-[#1e1e1e] p-5 hover:border-[#f3701e]/30 transition-colors"
                >
                  <p className="text-[#e8d8c9] font-semibold text-sm truncate">{nb.title}</p>
                  <p className="text-[10px] text-[#444] font-mono mt-1">{nb.pages_count} paginas / {nb.blocks_count} blocos</p>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
