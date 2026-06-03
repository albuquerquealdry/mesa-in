"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import {
  DndContext,
  DragOverlay,
  useDraggable,
  useDroppable,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  X,
  Loader2,
  AlertTriangle,
  Trash2,
  Repeat,
} from "lucide-react";
import {
  getWeeklyEvents,
  createCalendarEvent,
  updateCalendarEvent,
  deleteCalendarEvent,
  ApiError,
} from "@/services/api";
import type {
  CalendarEventResponse,
  CalendarEventCreate,
} from "@/services/api";

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const DAYS_PT = ["SEG", "TER", "QUA", "QUI", "SEX", "SAB", "DOM"];
const CELL_HEIGHT = 64;

const EVENT_COLORS = [
  { value: "#f3701e", label: "LARANJA" },
  { value: "#e8d8c9", label: "BEGE" },
  { value: "#4b607f", label: "AZUL" },
  { value: "#c0392b", label: "VERMELHO" },
  { value: "#27ae60", label: "VERDE" },
  { value: "#8e44ad", label: "ROXO" },
  { value: "#f1c40f", label: "AMARELO" },
  { value: "#2c3e50", label: "GRAFITE" },
];

const PATTERN_OPTIONS = [
  { value: "solid" as const, label: "LISO" },
  { value: "dashed" as const, label: "TRACEJADO" },
  { value: "dotted" as const, label: "PONTILHADO" },
];

const RECURRENCE_OPTIONS = [
  { value: "daily" as const, label: "DIARIO" },
  { value: "weekly" as const, label: "SEMANAL" },
  { value: "biweekly" as const, label: "QUINZENAL" },
  { value: "monthly" as const, label: "MENSAL" },
];

function getMonday(d: Date): Date {
  const date = new Date(d);
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1);
  date.setDate(diff);
  date.setHours(0, 0, 0, 0);
  return date;
}

function formatHour(h: number): string {
  return `${h.toString().padStart(2, "0")}:00`;
}

function toLocalISOString(date: Date): string {
  const y = date.getFullYear();
  const mo = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const h = String(date.getHours()).padStart(2, "0");
  const mi = String(date.getMinutes()).padStart(2, "0");
  const s = String(date.getSeconds()).padStart(2, "0");
  return `${y}-${mo}-${d}T${h}:${mi}:${s}`;
}

function parseEventDate(isoStr: string): Date {
  const clean = isoStr.replace(/\.000Z?$/, "").replace(/[+-]\d{2}:\d{2}$/, "");
  const [datePart, timePart] = clean.split("T");
  const [y, mo, d] = datePart.split("-").map(Number);
  const [h, mi, s] = (timePart || "00:00:00").split(":").map(Number);
  return new Date(y, mo - 1, d, h, mi, s || 0);
}

function patternStyle(color: string, pattern: string): React.CSSProperties {
  switch (pattern) {
    case "dashed":
      return {
        backgroundImage: `repeating-linear-gradient(90deg, ${color}55 0px, ${color}55 6px, transparent 6px, transparent 12px)`,
        backgroundColor: `${color}18`,
      };
    case "dotted":
      return {
        backgroundImage: `radial-gradient(circle, ${color}55 1.5px, transparent 1.5px)`,
        backgroundSize: "8px 8px",
        backgroundColor: `${color}18`,
      };
    default:
      return { backgroundColor: `${color}28` };
  }
}

interface DayData {
  date: Date;
  label: string;
  dayNum: number;
  isToday: boolean;
}

function getWeekDays(monday: Date): DayData[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return DAYS_PT.map((label, i) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + i);
    return { date, label, dayNum: date.getDate(), isToday: date.getTime() === today.getTime() };
  });
}

function EventBlock({
  event,
  onContextMenu,
  dragListeners,
  dragRef,
  isDragging,
}: {
  event: CalendarEventResponse;
  onContextMenu: (e: React.MouseEvent, event: CalendarEventResponse) => void;
  dragListeners?: Record<string, unknown>;
  dragRef?: (el: HTMLElement | null) => void;
  isDragging?: boolean;
}) {
  const start = parseEventDate(event.start_time);
  const end = parseEventDate(event.end_time);
  const durationMs = end.getTime() - start.getTime();
  const topPx = start.getHours() * CELL_HEIGHT + (start.getMinutes() / 60) * CELL_HEIGHT;
  const heightPx = Math.max((durationMs / 3600000) * CELL_HEIGHT - 2, 22);

  const bg = patternStyle(event.color, event.pattern);
  const isLight = event.color === "#e8d8c9" || event.color === "#f1c40f";

  return (
    <div
      ref={dragRef}
      style={{
        position: "absolute",
        top: topPx,
        left: 3,
        right: 3,
        height: heightPx,
        zIndex: isDragging ? 50 : 10,
        opacity: isDragging ? 0.4 : 1,
        borderLeft: `3px solid ${event.color}`,
        ...bg,
      }}
      className="px-1.5 py-0.5 cursor-grab active:cursor-grabbing hover:shadow-[4px_4px_0px_0px_rgba(243,112,30,0.25)] transition-shadow select-none overflow-hidden"
      {...(dragListeners || {})}
      onContextMenu={(e) => onContextMenu(e, event)}
    >
      <p className="text-[10px] font-bold uppercase tracking-tighter truncate leading-tight" style={{ color: isLight ? "#111" : "#e8d8c9" }}>
        {event.title}
      </p>
      {heightPx > 28 && (
        <p className="text-[8px] opacity-60 font-mono" style={{ color: isLight ? "#111" : "#e8d8c9" }}>
          {formatHour(start.getHours())}-{formatHour(end.getHours())}
        </p>
      )}
      {event.is_recurring && heightPx > 36 && (
        <Repeat className="absolute top-1 right-1 h-2.5 w-2.5 opacity-40" style={{ color: event.color }} />
      )}
    </div>
  );
}

function DayColumn({
  dayIndex,
  events,
  onCellClick,
  onContextMenu,
}: {
  dayIndex: number;
  events: CalendarEventResponse[];
  onCellClick: (dayIndex: number, hour: number) => void;
  onContextMenu: (e: React.MouseEvent, event: CalendarEventResponse) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `day-${dayIndex}`,
    data: { dayIndex },
  });

  return (
    <div
      ref={setNodeRef}
      className={`relative border-r border-[#4b607f]/10 ${isOver ? "bg-[#f3701e]/5" : ""}`}
      style={{ height: 24 * CELL_HEIGHT }}
    >
      {HOURS.map((hour) => (
        <div
          key={hour}
          className="border-b border-[#4b607f]/10 w-full cursor-pointer hover:bg-[#1a1a1a] transition-colors"
          style={{ height: CELL_HEIGHT }}
          onClick={() => onCellClick(dayIndex, hour)}
        />
      ))}
      {events.map((event) => (
        <DraggableEventBlock key={event.id} event={event} onContextMenu={onContextMenu} />
      ))}
    </div>
  );
}

function DraggableEventBlock({
  event,
  onContextMenu,
}: {
  event: CalendarEventResponse;
  onContextMenu: (e: React.MouseEvent, event: CalendarEventResponse) => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: event.id,
    data: { event },
  });

  return (
    <EventBlock
      event={event}
      onContextMenu={onContextMenu}
      dragRef={setNodeRef}
      dragListeners={{ ...listeners, ...attributes }}
      isDragging={isDragging}
    />
  );
}

function CreateEventModal({
  isOpen,
  onClose,
  onCreate,
  selectedDay,
  selectedHour,
}: {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (data: CalendarEventCreate) => void;
  selectedDay: DayData | null;
  selectedHour: number;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [eventType, setEventType] = useState<"study" | "work" | "routine">("study");
  const [startHour, setStartHour] = useState(selectedHour);
  const [endHour, setEndHour] = useState(Math.min(selectedHour + 1, 23));
  const [color, setColor] = useState("#f3701e");
  const [pattern, setPattern] = useState<"solid" | "dashed" | "dotted">("solid");
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurrenceType, setRecurrenceType] = useState<"daily" | "weekly" | "biweekly" | "monthly">("weekly");
  const [recurrenceEndDate, setRecurrenceEndDate] = useState("");

  if (!isOpen || !selectedDay) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const startDate = new Date(selectedDay.date);
    startDate.setHours(startHour, 0, 0, 0);
    const endDate = new Date(selectedDay.date);
    endDate.setHours(endHour, 0, 0, 0);
    onCreate({
      title,
      description,
      start_time: toLocalISOString(startDate),
      end_time: toLocalISOString(endDate),
      event_type: eventType,
      color,
      pattern,
      is_recurring: isRecurring,
      recurrence_type: isRecurring ? recurrenceType : "none",
      recurrence_end_date: isRecurring && recurrenceEndDate ? toLocalISOString(new Date(recurrenceEndDate + "T23:59:59")) : null,
    });
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative bg-[#111] border border-[#4b607f] w-full max-w-md p-0 z-10 shadow-[8px_8px_0px_0px_rgba(75,96,127,0.3)] max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b border-[#4b607f]/30 sticky top-0 bg-[#111] z-10">
          <h2 className="text-sm font-black uppercase tracking-tighter text-[#e8d8c9]">NOVA ATIVIDADE</h2>
          <button onClick={onClose} className="text-[#555] hover:text-[#e8d8c9] transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div>
            <label className="block text-[10px] font-mono uppercase tracking-widest text-[#555] mb-1">TITULO</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              maxLength={300}
              className="w-full bg-[#0a0a0a] border border-[#4b607f]/30 text-[#e8d8c9] px-3 py-2 text-sm focus:outline-none focus:border-[#f3701e] transition-colors"
              placeholder="Nome da atividade"
            />
          </div>
          <div>
            <label className="block text-[10px] font-mono uppercase tracking-widest text-[#555] mb-1">DESCRICAO</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={1000}
              rows={2}
              className="w-full bg-[#0a0a0a] border border-[#4b607f]/30 text-[#e8d8c9] px-3 py-2 text-sm focus:outline-none focus:border-[#f3701e] transition-colors resize-none"
              placeholder="Detalhes (opcional)"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-mono uppercase tracking-widest text-[#555] mb-1">INICIO</label>
              <select
                value={startHour}
                onChange={(e) => {
                  const h = parseInt(e.target.value);
                  setStartHour(h);
                  if (endHour <= h) setEndHour(h + 1);
                }}
                className="w-full bg-[#0a0a0a] border border-[#4b607f]/30 text-[#e8d8c9] px-3 py-2 text-sm focus:outline-none focus:border-[#f3701e] transition-colors"
              >
                {HOURS.map((h) => (<option key={h} value={h}>{formatHour(h)}</option>))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase tracking-widest text-[#555] mb-1">FIM</label>
              <select
                value={endHour}
                onChange={(e) => setEndHour(parseInt(e.target.value))}
                className="w-full bg-[#0a0a0a] border border-[#4b607f]/30 text-[#e8d8c9] px-3 py-2 text-sm focus:outline-none focus:border-[#f3701e] transition-colors"
              >
                {HOURS.filter((h) => h > startHour).map((h) => (<option key={h} value={h}>{formatHour(h)}</option>))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-mono uppercase tracking-widest text-[#555] mb-2">TIPO</label>
            <div className="flex gap-2">
              {(["study", "work", "routine"] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setEventType(type)}
                  className={`flex-1 py-2 text-[10px] font-bold uppercase tracking-wider border transition-all ${
                    eventType === type
                      ? "bg-[#f3701e] text-[#111111] border-[#f3701e]"
                      : "bg-transparent text-[#555] border-[#2a2a2a] hover:border-[#4b607f]"
                  }`}
                >
                  {type === "study" ? "ESTUDO" : type === "work" ? "TRABALHO" : "ROTINA"}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-mono uppercase tracking-widest text-[#555] mb-2">COR</label>
            <div className="flex gap-2 flex-wrap">
              {EVENT_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setColor(c.value)}
                  className={`h-7 w-7 border-2 transition-all ${color === c.value ? "border-white scale-110" : "border-transparent hover:border-[#555]"}`}
                  style={{ backgroundColor: c.value }}
                  title={c.label}
                />
              ))}
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-mono uppercase tracking-widest text-[#555] mb-2">TEXTURA</label>
            <div className="flex gap-2">
              {PATTERN_OPTIONS.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => setPattern(p.value)}
                  className={`flex-1 py-2 text-[9px] font-bold uppercase tracking-wider border transition-all ${
                    pattern === p.value ? "bg-[#4b607f] text-[#e8d8c9] border-[#4b607f]" : "bg-transparent text-[#555] border-[#2a2a2a] hover:border-[#4b607f]"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="flex items-center gap-3 mb-2">
              <label className="text-[10px] font-mono uppercase tracking-widest text-[#555]">RECORRENTE</label>
              <button
                type="button"
                onClick={() => setIsRecurring(!isRecurring)}
                className={`relative w-9 h-5 transition-colors ${isRecurring ? "bg-[#f3701e]" : "bg-[#2a2a2a]"}`}
              >
                <span className={`absolute top-[2px] w-4 h-4 bg-[#e8d8c9] transition-all ${isRecurring ? "left-[18px]" : "left-[2px]"}`} />
              </button>
              {isRecurring && <Repeat className="h-3.5 w-3.5 text-[#f3701e]" />}
            </div>
            {isRecurring && (
              <div className="space-y-3">
                <div>
                  <label className="block text-[9px] font-mono uppercase tracking-widest text-[#444] mb-1">FREQUENCIA</label>
                  <div className="flex gap-1 flex-wrap">
                    {RECURRENCE_OPTIONS.map((r) => (
                      <button
                        key={r.value}
                        type="button"
                        onClick={() => setRecurrenceType(r.value)}
                        className={`px-2 py-1.5 text-[9px] font-bold uppercase tracking-wider border transition-all ${
                          recurrenceType === r.value ? "bg-[#f3701e] text-[#111111] border-[#f3701e]" : "bg-transparent text-[#555] border-[#2a2a2a] hover:border-[#4b607f]"
                        }`}
                      >
                        {r.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-[9px] font-mono uppercase tracking-widest text-[#444] mb-1">REPETIR ATE</label>
                  <input
                    type="date"
                    value={recurrenceEndDate}
                    onChange={(e) => setRecurrenceEndDate(e.target.value)}
                    className="w-full bg-[#0a0a0a] border border-[#4b607f]/30 text-[#e8d8c9] px-3 py-2 text-sm focus:outline-none focus:border-[#f3701e] transition-colors"
                  />
                </div>
              </div>
            )}
          </div>
          <button
            type="submit"
            className="w-full bg-[#f3701e] text-[#111111] py-2.5 text-xs font-black uppercase tracking-wider hover:shadow-[4px_4px_0px_0px_rgba(243,112,30,0.4)] transition-all"
          >
            CRIAR ATIVIDADE
          </button>
        </form>
      </div>
    </div>
  );
}

function ContextMenu({
  x,
  y,
  event,
  onClose,
  onDelete,
}: {
  x: number;
  y: number;
  event: CalendarEventResponse;
  onClose: () => void;
  onDelete: (id: string) => void;
}) {
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [onClose]);
  return (
    <div ref={menuRef} className="fixed z-[90] bg-[#111] border border-[#4b607f]/30 shadow-[4px_4px_0px_0px_rgba(75,96,127,0.2)]" style={{ top: y, left: x }}>
      <div className="p-2 border-b border-[#4b607f]/20">
        <p className="text-[10px] font-bold uppercase text-[#e8d8c9] truncate max-w-[200px]">{event.title}</p>
      </div>
      <button onClick={() => { onDelete(event.id); onClose(); }} className="flex items-center gap-2 w-full px-3 py-2 text-[11px] text-red-400 hover:bg-red-400/10 transition-colors">
        <Trash2 className="h-3 w-3" /> EXCLUIR
      </button>
    </div>
  );
}

export default function CalendarPage() {
  const [monday, setMonday] = useState<Date>(getMonday(new Date()));
  const [events, setEvents] = useState<CalendarEventResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeEvent, setActiveEvent] = useState<CalendarEventResponse | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedDay, setSelectedDay] = useState<DayData | null>(null);
  const [selectedHour, setSelectedHour] = useState(9);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; event: CalendarEventResponse } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  const weekDays = getWeekDays(monday);
  const weekEnd = useMemo(() => {
    const d = new Date(monday);
    d.setDate(d.getDate() + 7);
    return d;
  }, [monday]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await getWeeklyEvents(toLocalISOString(monday), toLocalISOString(weekEnd));
        if (!cancelled) setEvents(data);
      } catch (err) {
        if (!cancelled) setError(err instanceof ApiError ? err.message : "Erro ao carregar eventos");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [monday, weekEnd]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 8 * CELL_HEIGHT;
  }, []);

  const handleCellClick = (dayIndex: number, hour: number) => {
    setSelectedDay(weekDays[dayIndex]);
    setSelectedHour(hour);
    setShowCreateModal(true);
  };

  const handleCreateEvent = async (data: CalendarEventCreate) => {
    try {
      const ev = await createCalendarEvent(data);
      setEvents((prev) => [...prev, ev]);
      setShowCreateModal(false);
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
    }
  };

  const handleDeleteEvent = async (id: string) => {
    try {
      await deleteCalendarEvent(id);
      setEvents((prev) => prev.filter((e) => e.id !== id));
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
    }
  };

  const handleContextMenu = (e: React.MouseEvent, event: CalendarEventResponse) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, event });
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveEvent(event.active.data.current?.event ?? null);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    setActiveEvent(null);
    const { active, over, delta } = event;
    if (!over || !active.data.current?.event) return;

    const dragEvent = active.data.current.event as CalendarEventResponse;
    const overId = over.id as string;
    if (!overId.startsWith("day-")) return;
    const targetDayIndex = parseInt(overId.split("-")[1]);

    const originalStart = parseEventDate(dragEvent.start_time);
    const originalEnd = parseEventDate(dragEvent.end_time);
    const durationMs = originalEnd.getTime() - originalStart.getTime();

    const originalHourDecimal = originalStart.getHours() + originalStart.getMinutes() / 60;
    const hourShift = delta.y / CELL_HEIGHT;
    const newHourDecimal = originalHourDecimal + hourShift;
    const clampedHour = Math.max(0, Math.min(23, Math.round(newHourDecimal)));

    const newStart = new Date(weekDays[targetDayIndex].date);
    newStart.setHours(clampedHour, 0, 0, 0);
    const newEnd = new Date(newStart.getTime() + durationMs);

    try {
      const updated = await updateCalendarEvent(dragEvent.id, {
        start_time: toLocalISOString(newStart),
        end_time: toLocalISOString(newEnd),
      });
      setEvents((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
    }
  };

  const getEventsForDay = (dayIndex: number): CalendarEventResponse[] => {
    const day = weekDays[dayIndex].date;
    return events.filter((ev) => {
      const s = parseEventDate(ev.start_time);
      return s.getFullYear() === day.getFullYear() && s.getMonth() === day.getMonth() && s.getDate() === day.getDate();
    });
  };

  const weekLabel = `${weekDays[0].date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })} - ${weekDays[6].date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" })}`.toUpperCase();

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex flex-col">
      <div className="p-6 pb-0">
        <header className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-xl font-black text-[#e8d8c9] tracking-tighter uppercase">CALENDARIO TATICO</h1>
            <p className="text-[10px] font-mono text-[#555] uppercase tracking-widest mt-0.5">GESTAO DE TEMPO E ATIVIDADES</p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setMonday(getMonday(new Date()))} className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider border border-[#4b607f]/30 text-[#4b607f] hover:bg-[#4b607f] hover:text-[#e8d8c9] transition-all">HOJE</button>
            <button onClick={() => { const p = new Date(monday); p.setDate(p.getDate() - 7); setMonday(p); }} className="p-1.5 border border-[#2a2a2a] text-[#555] hover:text-[#e8d8c9] hover:border-[#4b607f] transition-all"><ChevronLeft className="h-4 w-4" /></button>
            <span className="text-xs font-mono text-[#e8d8c9] min-w-[160px] text-center">{weekLabel}</span>
            <button onClick={() => { const n = new Date(monday); n.setDate(n.getDate() + 7); setMonday(n); }} className="p-1.5 border border-[#2a2a2a] text-[#555] hover:text-[#e8d8c9] hover:border-[#4b607f] transition-all"><ChevronRight className="h-4 w-4" /></button>
            <button onClick={() => { setSelectedDay(weekDays[0]); setSelectedHour(new Date().getHours()); setShowCreateModal(true); }} className="flex items-center gap-1.5 px-3 py-1.5 bg-[#f3701e] text-[#111111] text-[10px] font-bold uppercase tracking-wider hover:shadow-[4px_4px_0px_0px_rgba(243,112,30,0.4)] transition-all ml-2"><Plus className="h-3.5 w-3.5" />NOVA</button>
          </div>
        </header>
        {error && (
          <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 px-4 py-2 mb-3">
            <AlertTriangle className="h-3.5 w-3.5 text-red-400 flex-shrink-0" />
            <p className="text-[11px] text-red-400">{error}</p>
            <button onClick={() => setError(null)} className="ml-auto"><X className="h-3 w-3 text-red-400/60 hover:text-red-400" /></button>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-auto px-6 pb-6" ref={scrollRef}>
        <div className="flex">
          <div className="w-[52px] flex-shrink-0">
            <div className="h-[40px] border-b border-[#4b607f]/20" />
            {HOURS.map((hour) => (
              <div key={hour} className="border-b border-[#4b607f]/10 pr-2 text-right" style={{ height: CELL_HEIGHT }}>
                <span className="text-[9px] font-mono text-[#444] relative top-[-6px]">{formatHour(hour)}</span>
              </div>
            ))}
          </div>

          <div className="flex-1">
            <div className="grid grid-cols-7 border-l border-t border-[#4b607f]/30">
              {weekDays.map((day, i) => (
                <div key={i} className={`h-[40px] flex flex-col items-center justify-center border-b border-r border-[#4b607f]/30 ${day.isToday ? "bg-[#f3701e]/10" : ""}`}>
                  <span className="text-[9px] font-mono text-[#555] uppercase tracking-widest">{day.label}</span>
                  <span className={`text-sm font-black ${day.isToday ? "text-[#f3701e]" : "text-[#e8d8c9]"}`}>{day.dayNum}</span>
                </div>
              ))}
            </div>

            <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
              <div className="grid grid-cols-7 border-l border-[#4b607f]/20">
                {weekDays.map((_, dayIndex) => (
                  <div key={dayIndex}>
                    <DayColumn
                      dayIndex={dayIndex}
                      events={getEventsForDay(dayIndex)}
                      onCellClick={handleCellClick}
                      onContextMenu={handleContextMenu}
                    />
                  </div>
                ))}
              </div>

              <DragOverlay dropAnimation={null}>
                {activeEvent ? (
                  <div
                    className="px-2 py-1 shadow-[6px_6px_0px_0px_rgba(0,0,0,0.5)] opacity-90 pointer-events-none"
                    style={{ ...patternStyle(activeEvent.color, activeEvent.pattern), width: 140, borderLeft: `3px solid ${activeEvent.color}`, height: CELL_HEIGHT }}
                  >
                    <p className="text-[10px] font-bold uppercase tracking-tighter truncate text-[#e8d8c9]">{activeEvent.title}</p>
                    <p className="text-[8px] font-mono text-[#e8d8c9]/60">{formatHour(new Date(activeEvent.start_time).getHours())}-{formatHour(new Date(activeEvent.end_time).getHours())}</p>
                  </div>
                ) : null}
              </DragOverlay>
            </DndContext>
          </div>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-8 gap-2">
            <Loader2 className="h-4 w-4 text-[#f3701e] animate-spin" />
            <span className="text-[11px] text-[#555] font-mono">CARREGANDO...</span>
          </div>
        )}
      </div>

      <CreateEventModal
        key={`create-${showCreateModal}-${selectedDay?.date.getTime() ?? 0}-${selectedHour}`}
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreate={handleCreateEvent}
        selectedDay={selectedDay}
        selectedHour={selectedHour}
      />

      {contextMenu && <ContextMenu x={contextMenu.x} y={contextMenu.y} event={contextMenu.event} onClose={() => setContextMenu(null)} onDelete={handleDeleteEvent} />}
    </div>
  );
}
