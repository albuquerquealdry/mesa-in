"use client"

import { useState, useRef, useEffect } from "react"
import { Mic, MicOff, Send, ArrowLeft, MessageSquare, Calendar } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"

interface Message {
  id: string
  role: "user" | "assistant"
  content: string
  timestamp: string
}

const SESSION_ID = "default"

export default function RoutineChatPage() {
  const router = useRouter()
  const [messages, setMessages] = useState<Message[]>([])
  const [isRecording, setIsRecording] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [inputText, setInputText] = useState("")
  const [eventsScheduled, setEventsScheduled] = useState(false)
  const [loading, setLoading] = useState(true)
  const recognitionRef = useRef<any>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    loadHistory()
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop()
      }
    }
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  const loadHistory = async () => {
    try {
      const resp = await fetch(`http://localhost:8000/api/v1/routine/chat/${SESSION_ID}`)
      const data = await resp.json()

      if (data.length > 0) {
        setMessages(
          data.map((m: any, i: number) => ({
            id: `msg-${i}`,
            role: m.role === "assistant" ? "assistant" : "user",
            content: m.content,
            timestamp: m.timestamp,
          }))
        )
      } else {
        setMessages([{
          id: "initial",
          role: "assistant",
          content: "Ola! Sou o Arquiteto de Rotinas. Vamos planejar sua semana juntos. Me diga seus compromissos fixos, metas de estudo e quanto tempo voce tem disponivel.",
          timestamp: new Date().toISOString(),
        }])
      }
    } catch {
      setMessages([{
        id: "initial",
        role: "assistant",
        content: "Ola! Sou o Arquiteto de Rotinas. Vamos planejar sua semana juntos.",
        timestamp: new Date().toISOString(),
      }])
    } finally {
      setLoading(false)
    }
  }

  const startRecording = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition

    if (!SpeechRecognition) {
      alert("Seu navegador nao suporta reconhecimento de voz.")
      return
    }

    const recognition = new SpeechRecognition()
    recognitionRef.current = recognition

    recognition.lang = "pt-BR"
    recognition.continuous = false
    recognition.interimResults = false

    recognition.onstart = () => setIsRecording(true)

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript
      setInputText(transcript)
      setIsRecording(false)
    }

    recognition.onerror = () => setIsRecording(false)
    recognition.onend = () => setIsRecording(false)

    recognition.start()
  }

  const stopRecording = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
    }
    setIsRecording(false)
  }

  const sendToAgent = async (message: string) => {
    if (message.trim() === "") return

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: "user",
      content: message,
      timestamp: new Date().toISOString(),
    }

    setMessages(prev => [...prev, userMessage])
    setInputText("")
    setIsProcessing(true)

    try {
      const chatResponse = await fetch("http://localhost:8000/api/v1/routine/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          session_id: SESSION_ID,
          user_id: "default",
        }),
      })

      const chatData = await chatResponse.json()

      const assistantMessage: Message = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: chatData.response,
        timestamp: new Date().toISOString(),
      }

      setMessages(prev => [...prev, assistantMessage])

      if (chatData.response.includes("[AGENDADO]")) {
        setEventsScheduled(true)
      }
    } catch {
      setMessages(prev => [...prev, {
        id: `error-${Date.now()}`,
        role: "assistant",
        content: "Erro ao processar mensagem. Tente novamente.",
        timestamp: new Date().toISOString(),
      }])
    } finally {
      setIsProcessing(false)
    }
  }

  const handleSendMessage = () => {
    sendToAgent(inputText)
  }

  const handleToggleRecording = () => {
    if (isRecording) stopRecording()
    else startRecording()
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex flex-col">
      <header className="p-6 bg-[#111111] border-b-2 border-[#4b607f]">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-2 text-[#e8d8c9] hover:text-[#f3701e] transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="font-black tracking-tighter uppercase text-sm">
              Voltar
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-[#f3701e]" />
            <h1 className="text-[#e8d8c9] font-black tracking-tighter uppercase text-lg">
              Arquiteto de Rotinas
            </h1>
          </div>

          <div className="w-20" />
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-4 md:p-6">
        <div className="max-w-3xl mx-auto space-y-4">
          {loading && (
            <p className="text-[#4b607f] font-mono text-sm text-center">
              Carregando historico...
            </p>
          )}

          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[80%] p-4 border-2 ${
                  message.role === "user"
                    ? "bg-[#f3701e] border-[#f3701e] text-[#111111]"
                    : "bg-[#111111] border-[#4b607f] text-[#e8d8c9]"
                } shadow-[4px_4px_0px_#4b607f]`}
              >
                <p className="font-mono text-sm leading-relaxed whitespace-pre-wrap">
                  {message.content}
                </p>
              </div>
            </div>
          ))}

          {isProcessing && (
            <div className="flex justify-start">
              <div className="bg-[#111111] border-2 border-[#4b607f] p-4 shadow-[4px_4px_0px_#4b607f] animate-pulse">
                <p className="text-[#e8d8c9] font-mono text-sm">
                  Processando...
                </p>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {eventsScheduled && (
        <div className="p-4 bg-[#f3701e] border-t-2 border-[#e8d8c9]">
          <div className="max-w-3xl mx-auto flex items-center justify-between">
            <p className="text-[#111111] font-black tracking-tighter uppercase text-sm">
              Eventos agendados com sucesso
            </p>
            <Link
              href="/calendar"
              className="flex items-center gap-2 bg-[#111111] text-[#f3701e] px-4 py-2 font-black tracking-tighter uppercase text-xs shadow-[2px_2px_0px_#4b607f] hover:shadow-[1px_1px_0px_#4b607f] hover:translate-y-[1px] hover:translate-x-[1px] transition-all"
            >
              <Calendar className="w-4 h-4" />
              Ver Agenda
            </Link>
          </div>
        </div>
      )}

      <div className="p-4 md:p-6 bg-[#111111] border-t-2 border-[#4b607f]">
        <div className="max-w-3xl mx-auto flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Digite ou use o microfone..."
              className="flex-1 bg-[#0a0a0a] border-2 border-[#4b607f] p-4 text-[#e8d8c9] font-mono text-sm focus:outline-none focus:border-[#f3701e] placeholder-[#4b607f]"
              disabled={isRecording || isProcessing}
            />

            <button
              onClick={handleSendMessage}
              disabled={inputText.trim() === "" || isProcessing}
              className="bg-[#f3701e] border-2 border-[#f3701e] p-4 text-[#111111] shadow-[4px_4px_0px_#4b607f] hover:shadow-[2px_2px_0px_#4b607f] hover:translate-y-[2px] hover:translate-x-[2px] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>

          <div className="flex justify-center">
            <button
              onClick={handleToggleRecording}
              disabled={isProcessing}
              className={`
                w-16 h-16 flex items-center justify-center
                border-4 border-[#e8d8c9]
                shadow-[6px_6px_0px_#4b607f]
                transition-all
                bg-[#f3701e]
                ${isProcessing ? "opacity-50 cursor-not-allowed" : "hover:shadow-[3px_3px_0px_#4b607f] hover:translate-y-[3px] hover:translate-x-[3px]"}
                ${isRecording ? "animate-pulse" : ""}
              `}
            >
              {isRecording ? (
                <MicOff className="text-[#e8d8c9] w-6 h-6" />
              ) : (
                <Mic className="text-[#e8d8c9] w-6 h-6" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}