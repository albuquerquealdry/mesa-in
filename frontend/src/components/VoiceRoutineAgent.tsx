"use client"

import { Mic, MicOff, Volume2 } from "lucide-react"
import { useState, useRef, useEffect } from "react"

interface VoiceRoutineAgentProps {
  onSessionUpdate: () => void
}

export default function VoiceRoutineAgent({ onSessionUpdate }: VoiceRoutineAgentProps) {
  const [isRecording, setIsRecording] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [transcription, setTranscription] = useState("")
  const [agentResponse, setAgentResponse] = useState("")
  const [sessionId] = useState(() => `routine-${Date.now()}`)
  const [audioContext, setAudioContext] = useState<AudioContext | null>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])

  useEffect(() => {
    return () => {
      if (audioContext) {
        audioContext.close()
      }
    }
  }, [audioContext])

  const speakResponse = (text: string) => {
    if (!audioContext) {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
      setAudioContext(ctx)
    }

    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = "pt-BR"
    utterance.rate = 1.0
    utterance.pitch = 1.0

    window.speechSynthesis.speak(utterance)
  }

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mediaRecorder = new MediaRecorder(stream)
      mediaRecorderRef.current = mediaRecorder
      audioChunksRef.current = []

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data)
        }
      }

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" })
        await processAudio(audioBlob)

        stream.getTracks().forEach(track => track.stop())
      }

      mediaRecorder.start()
      setIsRecording(true)
      setTranscription("")
      setAgentResponse("")
    } catch (error) {
      console.error("Erro ao acessar microfone:", error)
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      mediaRecorderRef.current.stop()
      setIsRecording(false)
      setIsProcessing(true)
    }
  }

  const processAudio = async (audioBlob: Blob) => {
    try {
      const reader = new FileReader()
      reader.readAsDataURL(audioBlob)
      reader.onloadend = async () => {
        const base64Audio = (reader.result as string).split(",")[1]

        const transcribeResponse = await fetch("http://localhost:8000/api/v1/routine/voice/transcribe", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            audio_base64: base64Audio,
            language: "pt-BR",
          }),
        })

        const transcribeData = await transcribeResponse.json()
        setTranscription(transcribeData.transcription)

        await sendToAgent(transcribeData.transcription)
      }
    } catch (error) {
      console.error("Erro ao processar audio:", error)
      setIsProcessing(false)
    }
  }

  const sendToAgent = async (message: string) => {
    try {
      const chatResponse = await fetch("http://localhost:8000/api/v1/routine/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message,
          session_id: sessionId,
          user_id: "default",
        }),
      })

      const chatData = await chatResponse.json()
      setAgentResponse(chatData.response)
      setIsProcessing(false)

      speakResponse(chatData.response)
      onSessionUpdate()
    } catch (error) {
      console.error("Erro ao enviar para o agente:", error)
      setIsProcessing(false)
    }
  }

  const handleToggleRecording = () => {
    if (isRecording) {
      stopRecording()
    } else {
      startRecording()
    }
  }

  return (
    <div className="flex flex-col gap-6 p-6 bg-[#111111] border-2 border-[#4b607f] shadow-[4px_4px_0px_#f3701e]">
      <h2 className="text-[#e8d8c9] font-black tracking-tighter uppercase text-2xl">
        Arquiteto de Rotinas
      </h2>

      <button
        onClick={handleToggleRecording}
        disabled={isProcessing}
        className={`
          w-full aspect-square max-w-[200px] mx-auto
          flex items-center justify-center
          border-4 border-[#e8d8c9]
          shadow-[8px_8px_0px_#f3701e]
          transition-all
          ${isRecording ? "bg-[#f3701e]" : "bg-[#f3701e]"}
          ${isProcessing ? "opacity-50 cursor-not-allowed" : "hover:shadow-[4px_4px_0px_#f3701e] hover:translate-y-[4px] hover:translate-x-[4px]"}
          ${isRecording ? "animate-pulse" : ""}
        `}
        aria-label={isRecording ? "Parar gravacao" : "Iniciar gravacao"}
      >
        {isRecording ? (
          <MicOff className="text-[#e8d8c9] w-16 h-16" />
        ) : (
          <Mic className="text-[#e8d8c9] w-16 h-16" />
        )}
      </button>

      {isRecording && (
        <p className="text-[#e8d8c9] font-mono text-center uppercase">
          Gravando...
        </p>
      )}

      {isProcessing && (
        <p className="text-[#e8d8c9] font-mono text-center uppercase animate-pulse">
          Processando...
        </p>
      )}

      {transcription && (
        <div className="bg-[#0a0a0a] border-2 border-[#4b607f] p-4">
          <div className="flex items-center gap-2 mb-2">
            <Mic className="text-[#4b607f] w-4 h-4" />
            <span className="text-[#4b607f] font-black tracking-tighter uppercase text-sm">
              Voce
            </span>
          </div>
          <p className="text-[#e8d8c9] font-mono text-sm">{transcription}</p>
        </div>
      )}

      {agentResponse && (
        <div className="bg-[#0a0a0a] border-2 border-[#4b607f] p-4">
          <div className="flex items-center gap-2 mb-2">
            <Volume2 className="text-[#f3701e] w-4 h-4" />
            <span className="text-[#f3701e] font-black tracking-tighter uppercase text-sm">
              Agente
            </span>
          </div>
          <p className="text-[#e8d8c9] font-mono text-sm">{agentResponse}</p>
        </div>
      )}
    </div>
  )
}