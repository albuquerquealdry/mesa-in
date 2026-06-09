"use client"

import { useState, useEffect } from "react"

interface WeeklyStats {
  total_events: number
  completed_events: number
}

export default function WeeklyProgress() {
  const [stats, setStats] = useState<WeeklyStats>({ total_events: 0, completed_events: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    try {
      const response = await fetch("http://localhost:8000/api/v1/routine/weekly/stats")
      const data = await response.json()
      setStats(data)
    } catch (error) {
      console.error("Erro ao buscar metricas semanais:", error)
    } finally {
      setLoading(false)
    }
  }

  const percentage = stats.total_events > 0
    ? Math.round((stats.completed_events / stats.total_events) * 100)
    : 0

  const isOnTrack = percentage >= 80

  return (
    <div className="flex flex-col gap-4 p-6 bg-[#111111] border-2 border-[#4b607f] shadow-[4px_4px_0px_#f3701e]">
      <h2 className="text-[#e8d8c9] font-black tracking-tighter uppercase text-2xl">
        Progresso Semanal
      </h2>

      {loading ? (
        <p className="text-[#e8d8c9] font-mono text-sm">Carregando metricas...</p>
      ) : (
        <>
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[#4b607f] font-black tracking-tighter uppercase text-xs mb-1">
                Eventos Completados
              </p>
              <p className="text-[#e8d8c9] font-black tracking-tighter uppercase text-5xl">
                {stats.completed_events}
                <span className="text-[#4b607f] text-2xl">/{stats.total_events}</span>
              </p>
            </div>

            <div className={`text-right ${isOnTrack ? "text-[#f3701e]" : "text-[#e8d8c9]"}`}>
              <p className="font-black tracking-tighter uppercase text-5xl">
                {percentage}%
              </p>
              <p className={`font-black tracking-tighter uppercase text-xs ${isOnTrack ? "text-[#f3701e]" : "text-[#e8d8c9]"}`}>
                {isOnTrack ? "EM DIA" : "ATRASADA"}
              </p>
            </div>
          </div>

          <div className="w-full h-4 bg-[#0a0a0a] border-2 border-[#4b607f]">
            <div
              className={`h-full transition-all duration-500 ${isOnTrack ? "bg-[#f3701e]" : "bg-[#4b607f]"}`}
              style={{ width: `${percentage}%` }}
            />
          </div>

          {stats.total_events === 0 && (
            <p className="text-[#4b607f] font-mono text-sm text-center">
              Nenhum evento agendado esta semana
            </p>
          )}
        </>
      )}
    </div>
  )
}