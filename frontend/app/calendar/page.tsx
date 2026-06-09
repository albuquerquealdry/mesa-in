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
const CELL_HEIGHT = 72;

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
        backgroundColor: `${color}22`,
      };
    case "dotted":
      return {
        backgroundImage: `radial-gradient(circle, ${color}55 1.5px, transparent 1.5px)`,
        backgroundSize: "8px 8px",
        backgroundColor: `${color}22`,
      };
    default:
      return { backgroundColor: `${color}30` };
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

const TYPE_LABELS: Record<string, string> = {
  study: "ESTUDO",
  work: "TRABALHO",
  routine: "ROTINA",
};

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
  const heightPx = Math.max((durationMs / 3600000) * CELL_HEIGHT - 2, 28);

  const bg = patternStyle(event.color, event.pattern);
  const isLight = event.color === "#e8d8c9" || event.color === "#f1c40f";
  const textColor = isLight ? "#111111" : "#e8d8c9";
  const timeStr = `${String(start.getHours()).padStart(2, "0")}:${String(start.getMinutes()).padStart(2, "0")} - ${String(end.getHours()).padStart(2, "0")}:${String(end.getMinutes()).padStart(2, "0")}`;

  return (
    <div
      ref={dragRef}
      role="button"
      tabIndex={0}
      aria-label={`${event.title}, ${timeStr}, ${TYPE_LABELS[event.event_type] || event.event_type}`}
      style={{
        position: "absolute",
        top: topPx,
        left: 4,
        right: 4,
        height: heightPx,
        zIndex: isDragging ? 50 : 10,
        opacity: isDragging ? 0.4 : 1,
        borderLeft: `4px solid ${event.color}`,
        ...bg,
      }}
      className="px-2 py-1 cursor-grab active:cursor-grabbing hover:brightness-125 transition-all select-none overflow-hidden"
      {...(dragListeners || {})}
      onClick={(e) => onContextMenu(e, event)}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onContextMenu(e as any, event); } }}
    >
      <p className="text-[11px] font-bold uppercase tracking-tight truncate leading-tight" style={{ color: textColor }}>
        {event.title}
      </p>
      {heightPx > 34 && (
        <p className="text-[9px] font-mono mt-0.5" style={{ color: textColor, opacity: 0.7 }}>
          {timeStr}
        </p>
      )}
      {heightPx > 48 && (
        <p className="text-[8px] font-bold uppercase mt-0.5" style={{ color: event.color, opacity: 0.9 }}>
          {TYPE_LABELS[event.event_type] || event.event_type}
        </p>
      )}
      {event.is_recurring && (
        <Repeat className="absolute top-1 right-1 h-3 w-3" style={{ color: textColor, opacity: 0.5 }} aria-label="Recorrente" />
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
      className={`relative border-r border-[#4b607f]/20 ${isOver ? "bg-[#f3701e]/5" : ""}`}
      style={{ height: 24 * CELL_HEIGHT }}
    >
      {HOURS.map((hour) => (
        <div
          key={hour}
          className="border-b border-[#4b607f]/15 w-full cursor-pointer hover:bg-[#f3701e]/5 transition-colors"
          style={{ height: CELL_HEIGHT }}
          onClick={() => onCellClick(dayIndex, hour)}
          role="gridcell"
          aria-label={`${formatHour(hour)}`}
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
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTitle("");
      setDescription("");
      setEventType("study");
      setStartHour(selectedHour);
      setEndHour(Math.min(selectedHour + 1, 23));
      setColor("#f3701e");
      setPattern("solid");
      setIsRecurring(false);
      setRecurrenceType("weekly");
      setRecurrenceEndDate("");
    }
  }, [isOpen, selectedHour]);

  useEffect(() => {
    if (isOpen) {
      const onEsc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
      document.addEventListener("keydown", onEsc);
      return () => document.removeEventListener("keydown", onEsc);
    }
  }, [isOpen, onClose]);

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
    <div className="fixed inset-0 z-[100] flex items-center justify-center" role="dialog" aria-modal="true" aria-label="Criar nova atividade">
      <div className="absolute inset-0 bg-black/70" onClick={onClose} />
      <div ref={modalRef} className="relative bg-[#111111] border-2 border-[#4b607f] w-full max-w-md z-10 shadow-[8px_8px_0px_0px_#f3701e] max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b-2 border-[#4b607f]">
          <h2 className="text-sm font-black uppercase tracking-tighter text-[#e8d8c9]">NOVA ATIVIDADE</h2>
          <button onClick={onClose} className="text-[#e8d8c9]/60 hover:text-[#e8d8c9] transition-colors p-1" aria-label="Fechar">
            <X className="h-5 w-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          <div>
            <label htmlFor="event-title" className="block text-[11px] font-black uppercase tracking-wider text-[#e8d8c9] mb-2">TITULO</label>
            <input
              id="event-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              maxLength={300}
              className="w-full bg-[#0a0a0a] border-2 border-[#4b607f] text-[#e8d8c9] px-4 py-3 text-sm focus:outline-none focus:border-[#f3701e] transition-colors"
              placeholder="Nome da atividade"
              autoFocus
            />
          </div>
          <div>
            <label htmlFor="event-desc" className="block text-[11px] font-black uppercase tracking-wider text-[#e8d8c9] mb-2">DESCRICAO</label>
            <textarea
              id="event-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={1000}
              rows={2}
              className="w-full bg-[#0a0a0a] border-2 border-[#4b607f] text-[#e8d8c9] px-4 py-3 text-sm focus:outline-none focus:border-[#f3701e] transition-colors resize-none"
              placeholder="Detalhes (opcional)"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="event-start" className="block text-[11px] font-black uppercase tracking-wider text-[#e8d8c9] mb-2">INICIO</label>
              <select
                id="event-start"
                value={startHour}
                onChange={(e) => {
                  const h = parseInt(e.target.value);
                  setStartHour(h);
                  if (endHour <= h) setEndHour(h + 1);
                }}
                className="w-full bg-[#0a0a0a] border-2 border-[#4b607f] text-[#e8d8c9] px-4 py-3 text-sm focus:outline-none focus:border-[#f3701e] transition-colors"
              >
                {HOURS.map((h) => (<option key={h} value={h}>{formatHour(h)}</option>))}
              </select>
            </div>
            <div>
              <label htmlFor="event-end" className="block text-[11px] font-black uppercase tracking-wider text-[#e8d8c9] mb-2">FIM</label>
              <select
                id="event-end"
                value={endHour}
                onChange={(e) => setEndHour(parseInt(e.target.value))}
                className="w-full bg-[#0a0a0a] border-2 border-[#4b607f] text-[#e8d8c9] px-4 py-3 text-sm focus:outline-none focus:border-[#f3701e] transition-colors"
              >
                {HOURS.filter((h) => h > startHour).map((h) => (<option key={h} value={h}>{formatHour(h)}</option>))}
              </select>
            </div>
          </div>
          <fieldset>
            <legend className="block text-[11px] font-black uppercase tracking-wider text-[#e8d8c9] mb-2">TIPO</legend>
            <div className="flex gap-2">
              {(["study", "work", "routine"] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setEventType(type)}
                  className={`flex-1 py-3 text-[11px] font-black uppercase tracking-wider border-2 transition-all ${
                    eventType === type
                      ? "bg-[#f3701e] text-[#111111] border-[#f3701e]"
                      : "bg-transparent text-[#e8d8c9]/60 border-[#4b607f] hover:border-[#e8d8c9]/40"
                  }`}
                  aria-pressed={eventType === type}
                >
                  {TYPE_LABELS[type]}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="block text-[11px] font-black uppercase tracking-wider text-[#e8d8c9] mb-2">COR</legend>
            <div className="flex gap-3 flex-wrap">
              {EVENT_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setColor(c.value)}
                  className={`h-8 w-8 border-2 transition-all ${color === c.value ? "border-[#e8d8c9] scale-110" : "border-transparent hover:border-[#e8d8c9]/40"}`}
                  style={{ backgroundColor: c.value }}
                  title={c.label}
                  aria-label={`Cor ${c.label}`}
                  aria-pressed={color === c.value}
                />
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="block text-[11px] font-black uppercase tracking-wider text-[#e8d8c9] mb-2">TEXTURA</legend>
            <div className="flex gap-2">
              {PATTERN_OPTIONS.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => setPattern(p.value)}
                  className={`flex-1 py-3 text-[11px] font-black uppercase tracking-wider border-2 transition-all ${
                    pattern === p.value ? "bg-[#4b607f] text-[#e8d8c9] border-[#4b607f]" : "bg-transparent text-[#e8d8c9]/60 border-[#4b607f] hover:border-[#e8d8c9]/40"
                  }`}
                  aria-pressed={pattern === p.value}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </fieldset>
          <div>
            <div className="flex items-center gap-4 mb-3">
              <label htmlFor="recurring-toggle" className="text-[11px] font-black uppercase tracking-wider text-[#e8d8c9]">RECORRENTE</label>
              <button
                id="recurring-toggle"
                type="button"
                onClick={() => setIsRecurring(!isRecurring)}
                className={`relative w-11 h-6 transition-colors ${isRecurring ? "bg-[#f3701e]" : "bg-[#4b607f]"}`}
                role="switch"
                aria-checked={isRecurring}
              >
                <span className={`absolute top-[3px] w-[18px] h-[18px] bg-[#e8d8c9] transition-all ${isRecurring ? "left-[22px]" : "left-[3px]"}`} />
              </button>
              {isRecurring && <Repeat className="h-4 w-4 text-[#f3701e]" aria-hidden="true" />}
            </div>
            {isRecurring && (
              <div className="space-y-4 pl-0 border-l-2 border-[#4b607f] ml-2 pl-4">
                <div>
                  <span className="block text-[10px] font-black uppercase tracking-wider text-[#e8d8c9]/70 mb-2">FREQUENCIA</span>
                  <div className="flex gap-2 flex-wrap">
                    {RECURRENCE_OPTIONS.map((r) => (
                      <button
                        key={r.value}
                        type="button"
                        onClick={() => setRecurrenceType(r.value)}
                        className={`px-3 py-2 text-[10px] font-black uppercase tracking-wider border-2 transition-all ${
                          recurrenceType === r.value ? "bg-[#f3701e] text-[#111111] border-[#f3701e]" : "bg-transparent text-[#e8d8c9]/60 border-[#4b607f] hover:border-[#e8d8c9]/40"
                        }`}
                        aria-pressed={recurrenceType === r.value}
                      >
                        {r.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label htmlFor="recurrence-end" className="block text-[10px] font-black uppercase tracking-wider text-[#e8d8c9]/70 mb-2">REPETIR ATE</label>
                  <input
                    id="recurrence-end"
                    type="date"
                    value={recurrenceEndDate}
                    onChange={(e) => setRecurrenceEndDate(e.target.value)}
                    className="w-full bg-[#0a0a0a] border-2 border-[#4b607f] text-[#e8d8c9] px-4 py-3 text-sm focus:outline-none focus:border-[#f3701e] transition-colors"
                  />
                </div>
              </div>
            )}
          </div>
          <button
            type="submit"
            className="w-full bg-[#f3701e] text-[#111111] py-3 text-sm font-black uppercase tracking-wider hover:shadow-[4px_4px_0px_0px_#4b607f] hover:translate-y-[2px] hover:translate-x-[2px] transition-all"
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
  const start = parseEventDate(event.start_time);
  const end = parseEventDate(event.end_time);
  const timeStr = `${String(start.getHours()).padStart(2, "0")}:${String(start.getMinutes()).padStart(2, "0")} - ${String(end.getHours()).padStart(2, "0")}:${String(end.getMinutes()).padStart(2, "0")}`;

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) onClose();
    };
    const onEsc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("mousedown", handler);
    document.addEventListener("keydown", onEsc);
    return () => { document.removeEventListener("mousedown", handler); document.removeEventListener("keydown", onEsc); };
  }, [onClose]);

  return (
    <div ref={menuRef} className="fixed z-[90] bg-[#111111] border-2 border-[#4b607f] shadow-[4px_4px_0px_0px_#f3701e] min-w-[220px]" style={{ top: y, left: x }} role="menu">
      <div className="p-4 border-b-2 border-[#4b607f]">
        <p className="text-sm font-black uppercase tracking-tight text-[#e8d8c9]">{event.title}</p>
        <p className="text-[11px] font-mono text-[#e8d8c9]/70 mt-1">{timeStr}</p>
        <p className="text-[10px] font-black uppercase mt-1" style={{ color: event.color }}>
          {TYPE_LABELS[event.event_type] || event.event_type}
        </p>
      </div>
      <button
        onClick={() => { onDelete(event.id); onClose(); }}
        className="flex items-center gap-3 w-full px-4 py-3 text-[12px] font-bold text-[#c0392b] hover:bg-[#c0392b]/10 transition-colors"
        role="menuitem"
      >
        <Trash2 className="h-4 w-4" />
        EXCLUIR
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
    if (scrollRef.current) scrollRef.current.scrollTop = 7 * CELL_HEIGHT;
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
      <header className="p-6 pb-0">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h1 className="text-2xl font-black text-[#e8d8c9] tracking-tighter uppercase">CALENDARIO TATICO</h1>
            <p className="text-[11px] font-mono text-[#e8d8c9]/50 uppercase tracking-widest mt-1">GESTAO DE TEMPO E ATIVIDADES</p>
          </div>
          <nav className="flex items-center gap-3" aria-label="Navegacao da semana">
            <button
              onClick={() => setMonday(getMonday(new Date()))}
              className="px-4 py-2 text-[11px] font-black uppercase tracking-wider border-2 border-[#4b607f] text-[#e8d8c9] hover:bg-[#4b607f] hover:text-[#e8d8c9] transition-all"
              aria-label="Ir para semana atual"
            >
              HOJE
            </button>
            <div className="flex items-center gap-2">
              <button
                onClick={() => { const p = new Date(monday); p.setDate(p.getDate() - 7); setMonday(p); }}
                className="p-2 border-2 border-[#4b607f] text-[#e8d8c9] hover:bg-[#4b607f] transition-all"
                aria-label="Semana anterior"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <time className="text-xs font-black text-[#e8d8c9] min-w-[180px] text-center tracking-tight" dateTime={weekDays[0].date.toISOString().slice(0, 10)}>
                {weekLabel}
              </time>
              <button
                onClick={() => { const n = new Date(monday); n.setDate(n.getDate() + 7); setMonday(n); }}
                className="p-2 border-2 border-[#4b607f] text-[#e8d8c9] hover:bg-[#4b607f] transition-all"
                aria-label="Proxima semana"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            <button
              onClick={() => { setSelectedDay(weekDays[0]); setSelectedHour(new Date().getHours()); setShowCreateModal(true); }}
              className="flex items-center gap-2 px-4 py-2 bg-[#f3701e] text-[#111111] text-[11px] font-black uppercase tracking-wider hover:shadow-[4px_4px_0px_0px_#4b607f] hover:translate-y-[2px] hover:translate-x-[2px] transition-all"
              aria-label="Criar nova atividade"
            >
              <Plus className="h-4 w-4" />
              NOVA
            </button>
          </nav>
        </div>

        {error && (
          <div className="flex items-center gap-3 bg-[#c0392b]/15 border-2 border-[#c0392b]/40 px-4 py-3 mb-4" role="alert">
            <AlertTriangle className="h-4 w-4 text-[#c0392b] flex-shrink-0" aria-hidden="true" />
            <p className="text-[12px] font-bold text-[#c0392b]">{error}</p>
            <button onClick={() => setError(null)} className="ml-auto" aria-label="Fechar erro">
              <X className="h-4 w-4 text-[#c0392b]/60 hover:text-[#c0392b]" />
            </button>
          </div>
        )}
      </header>

      <div className="flex-1 overflow-auto px-6 pb-6" ref={scrollRef} role="grid" aria-label="Grade do calendario semanal">
        <div className="flex">
          <div className="w-[60px] flex-shrink-0" aria-hidden="true">
            <div className="h-[48px] border-b-2 border-[#4b607f]/30" />
            {HOURS.map((hour) => (
              <div key={hour} className="border-b border-[#4b607f]/15 pr-3 text-right" style={{ height: CELL_HEIGHT }}>
                <span className="text-[10px] font-black text-[#e8d8c9]/50 relative top-[-8px] tracking-tight">{formatHour(hour)}</span>
              </div>
            ))}
          </div>

          <div className="flex-1">
            <div className="grid grid-cols-7 border-l-2 border-t-2 border-[#4b607f]/40">
              {weekDays.map((day, i) => (
                <div
                  key={i}
                  className={`h-[48px] flex flex-col items-center justify-center border-b-2 border-r-2 border-[#4b607f]/40 ${day.isToday ? "bg-[#f3701e]/15" : "bg-[#111111]"}`}
                >
                  <span className="text-[10px] font-black text-[#e8d8c9]/60 uppercase tracking-widest">{day.label}</span>
                  <span className={`text-base font-black ${day.isToday ? "text-[#f3701e]" : "text-[#e8d8c9]"}`}>{day.dayNum}</span>
                </div>
              ))}
            </div>

            <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
              <div className="grid grid-cols-7 border-l-2 border-[#4b607f]/20">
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
                    className="px-3 py-2 shadow-[6px_6px_0px_0px_#4b607f] opacity-90 pointer-events-none"
                    style={{ ...patternStyle(activeEvent.color, activeEvent.pattern), width: 150, borderLeft: `4px solid ${activeEvent.color}`, height: CELL_HEIGHT }}
                  >
                    <p className="text-[11px] font-bold uppercase tracking-tight truncate text-[#e8d8c9]">{activeEvent.title}</p>
                    <p className="text-[9px] font-mono text-[#e8d8c9]/70">
                      {formatHour(new Date(activeEvent.start_time).getHours())}-{formatHour(new Date(activeEvent.end_time).getHours())}
                    </p>
                  </div>
                ) : null}
              </DragOverlay>
            </DndContext>
          </div>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-12 gap-3">
            <Loader2 className="h-5 w-5 text-[#f3701e] animate-spin" aria-hidden="true" />
            <span className="text-[12px] font-black text-[#e8d8c9]/60 uppercase tracking-wider">Carregando...</span>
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