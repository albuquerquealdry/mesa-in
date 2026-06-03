"use client";

import { useState } from "react";
import { X, Loader2 } from "lucide-react";
import { createCalendarEvent, ApiError } from "@/services/api";

interface ScheduleReadingModalProps {
  isOpen: boolean;
  onClose: () => void;
  materialTitle: string;
  materialUrl: string;
  notebookId?: string;
}

export function ScheduleReadingModal({
  isOpen,
  onClose,
  materialTitle,
  materialUrl,
  notebookId,
}: ScheduleReadingModalProps) {
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!date) return;

    setSubmitting(true);
    setError(null);

    try {
      const [startH, startM] = startTime.split(":").map(Number);
      const [endH, endM] = endTime.split(":").map(Number);
      const [y, mo, d] = date.split("-").map(Number);

      const startDate = new Date(y, mo - 1, d, startH, startM, 0);
      const endDate = new Date(y, mo - 1, d, endH, endM, 0);

      const localISO = (dt: Date) => {
        const pad = (n: number) => String(n).padStart(2, "0");
        return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}:${pad(dt.getSeconds())}`;
      };

      await createCalendarEvent({
        title: materialTitle.toUpperCase(),
        description: materialUrl,
        start_time: localISO(startDate),
        end_time: localISO(endDate),
        event_type: "study",
        related_notebook_id: notebookId || null,
      });
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Erro ao agendar");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative bg-[#111] border border-[#4b607f] w-full max-w-sm p-0 z-10 shadow-[8px_8px_0px_0px_rgba(75,96,127,0.3)]">
        <div className="flex items-center justify-between p-4 border-b border-[#4b607f]/30">
          <h2 className="text-sm font-black uppercase tracking-tighter text-[#e8d8c9]">
            AGENDAR LEITURA
          </h2>
          <button onClick={onClose} className="text-[#555] hover:text-[#e8d8c9] transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div>
            <label className="block text-[10px] font-mono uppercase tracking-widest text-[#555] mb-1">
              MATERIAL
            </label>
            <p className="text-sm text-[#e8d8c9] font-medium truncate bg-[#0a0a0a] border border-[#2a2a2a] px-3 py-2">
              {materialTitle}
            </p>
          </div>
          <div>
            <label className="block text-[10px] font-mono uppercase tracking-widest text-[#555] mb-1">
              DATA
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="w-full bg-[#0a0a0a] border border-[#4b607f]/30 text-[#e8d8c9] px-3 py-2 text-sm focus:outline-none focus:border-[#f3701e] transition-colors"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-mono uppercase tracking-widest text-[#555] mb-1">
                INICIO
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
                className="w-full bg-[#0a0a0a] border border-[#4b607f]/30 text-[#e8d8c9] px-3 py-2 text-sm focus:outline-none focus:border-[#f3701e] transition-colors"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase tracking-widest text-[#555] mb-1">
                FIM
              </label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
                className="w-full bg-[#0a0a0a] border border-[#4b607f]/30 text-[#e8d8c9] px-3 py-2 text-sm focus:outline-none focus:border-[#f3701e] transition-colors"
              />
            </div>
          </div>
          {error && (
            <p className="text-[11px] text-red-400 font-mono">{error}</p>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-[#f3701e] text-[#111111] py-2.5 text-xs font-black uppercase tracking-wider hover:shadow-[4px_4px_0px_0px_rgba(243,112,30,0.4)] transition-all disabled:opacity-50"
          >
            {submitting ? (
              <span className="flex items-center justify-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                AGENDANDO...
              </span>
            ) : (
              "CONFIRMAR"
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
