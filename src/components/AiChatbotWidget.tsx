import {
  AlertCircle,
  Loader2,
  MessageSquare,
  RotateCcw,
  Send,
  X,
} from "lucide-react";
import { FormEvent, useEffect, useRef, useState } from "react";
import {
  HOSPITAL_TIER_PRESETS,
  SimulationParams,
  SimulationResult,
} from "../data/opdStudyData";
import { DatasetSummary } from "../data/syntheticOpdDataset";
import { VALIDATION_TEST_CASES } from "./TestingValidationSection";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  testLabel?: string;
}

export interface ChatbotTriggerPayload {
  id: number;
  prompt: string;
  testId?: string;
  testLabel?: string;
  freshChat?: boolean;
}

interface AiChatbotWidgetProps {
  params: SimulationParams;
  simulation: SimulationResult;
  datasetSummary: DatasetSummary;
  externalTrigger?: ChatbotTriggerPayload | null;
  onTestResponseCaptured?: (testId: string, responseText: string) => void;
}

export function AiChatbotWidget({
  params,
  simulation,
  datasetSummary,
  externalTrigger,
  onTestResponseCaptured,
}: AiChatbotWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastAttempt, setLastAttempt] = useState<{
    text: string;
    options?: { freshChat?: boolean; testId?: string; testLabel?: string };
  } | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const lastTriggerId = useRef<number | null>(null);

  const tierLabel =
    HOSPITAL_TIER_PRESETS.find((t) => t.id === params.hospitalTier)?.shortName ??
    "Public Tertiary";

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streaming, isOpen]);

  const sendMessage = async (
    rawText: string,
    options?: { freshChat?: boolean; testId?: string; testLabel?: string }
  ) => {
    const trimmed = rawText.trim();
    if (!trimmed || streaming) return;

    setError(null);
    setLastAttempt({ text: trimmed, options });
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      text: trimmed,
      testLabel: options?.testLabel,
    };
    const assistantId = `bot-${Date.now()}`;
    const priorHistory = options?.freshChat ? [] : messages.slice(-10);

    setMessages((prev) => [
      ...(options?.freshChat ? [] : prev),
      userMsg,
      { id: assistantId, role: "assistant", text: "" },
    ]);
    setInput("");
    setStreaming(true);

    let accumulatedResponse = "";

    try {
      const response = await fetch("/api/assistant-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          history: priorHistory.map((m) => ({ role: m.role, text: m.text })),
          liveContext: {
            hospitalTier: tierLabel,
            dailyFootfall: params.dailyFootfall,
            activeDoctors: params.activeDoctors,
            abhaAdoptionPct: params.abhaAdoptionPct,
            staggeredSlotPct: params.staggeredSlotPct,
            aiTriageEnabled: params.aiTriageEnabled,
            totalWaitMin: simulation.totalWaitMin,
            totalTurnaroundMin: simulation.totalTurnaroundMin,
            primaryBottleneck: simulation.primaryBottleneck.label,
          },
          datasetSummary,
        }),
      });

      if (!response.ok) {
        const errPayload = await response.json().catch(() => null);
        throw new Error(
          errPayload?.error || "Unable to reach the SmartOPD AI Chatbot."
        );
      }

      if (!response.body) {
        throw new Error("Streaming response body is unavailable.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";

        for (const evt of events) {
          const line = evt
            .split("\n")
            .find((l) => l.startsWith("data: "));
          if (!line) continue;

          const jsonStr = line.slice(6).trim();
          if (!jsonStr) continue;

          const payload = JSON.parse(jsonStr) as {
            text?: string;
            error?: string;
            done?: boolean;
          };

          if (payload.error) {
            throw new Error(payload.error);
          }

          if (payload.text) {
            accumulatedResponse += payload.text;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, text: m.text + payload.text } : m
              )
            );
          }
        }
      }

      if (options?.testId && accumulatedResponse.trim() && onTestResponseCaptured) {
        onTestResponseCaptured(options.testId, accumulatedResponse.trim());
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Network error while streaming response.";
      setError(msg);
      setMessages((prev) =>
        prev.filter(
          (m) => !(m.id === assistantId && m.text.trim() === "") && m.id !== userMsg.id
        )
      );
    } finally {
      setStreaming(false);
    }
  };

  useEffect(() => {
    if (
      externalTrigger &&
      externalTrigger.id !== lastTriggerId.current
    ) {
      lastTriggerId.current = externalTrigger.id;
      setIsOpen(true);
      void sendMessage(externalTrigger.prompt, {
        freshChat: externalTrigger.freshChat,
        testId: externalTrigger.testId,
        testLabel: externalTrigger.testLabel,
      });
    }
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end">
      {isOpen && (
        <div
          role="dialog"
          aria-label="SmartOPD AI – Intelligent Hospital OPD Assistant"
          className="mb-3 w-[calc(100vw-2rem)] sm:w-[440px] h-[560px] max-h-[80vh] bg-white border border-slate-200 rounded-xl shadow-lg flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-slate-200 bg-[#F8FAFC] flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="font-display text-sm font-bold text-slate-900 truncate">
                SmartOPD AI — Intelligent Hospital OPD Assistant
              </div>
              <div className="text-[11px] text-slate-500 truncate">
                Aarogya KB · {datasetSummary.datasetName} ({datasetSummary.recordCount} rows)
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setMessages([]);
                    setError(null);
                  }}
                  aria-label="New conversation"
                  title="New conversation"
                  className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close SmartOPD AI"
                className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-white"
          >
            {messages.length === 0 ? (
              <div className="space-y-3">
                <p className="text-xs text-slate-600 leading-relaxed">
                  Select a validation test question below or enter your own query for{" "}
                  <strong className="text-slate-800">Aarogya Multispeciality Hospital</strong>{" "}
                  ({datasetSummary.recordCount} dataset records active):
                </p>
                <div className="space-y-2">
                  {VALIDATION_TEST_CASES.map((tc) => (
                    <button
                      key={tc.id}
                      type="button"
                      onClick={() =>
                        sendMessage(tc.question, {
                          testId: tc.id,
                          testLabel: `${tc.code}: ${tc.category}`,
                        })
                      }
                      className="w-full text-left px-3 py-2.5 text-xs text-slate-700 bg-[#F8FAFC] border border-slate-200 rounded-lg hover:border-teal-700 hover:text-slate-900 transition-colors cursor-pointer leading-relaxed"
                    >
                      <div className="font-semibold text-teal-800 mb-0.5">
                        {tc.code} · {tc.category}
                      </div>
                      <div>{tc.question}</div>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <span className="text-[11px] font-medium text-slate-400 mb-1 px-1">
                    {msg.role === "user"
                      ? msg.testLabel
                        ? `User (${msg.testLabel})`
                        : "You"
                      : "SmartOPD AI"}
                  </span>
                  <div
                    className={`max-w-[92%] px-3.5 py-2.5 rounded-xl text-xs sm:text-[13px] leading-relaxed whitespace-pre-wrap ${
                      msg.role === "user"
                        ? "bg-teal-700 text-white"
                        : "bg-[#F8FAFC] border border-slate-200 text-slate-800"
                    }`}
                  >
                    {msg.text || (streaming ? "Thinking..." : "")}
                  </div>
                </div>
              ))
            )}

            {error && (
              <div
                role="alert"
                className="p-3 rounded-lg border border-red-200 bg-red-50 text-red-900 text-xs flex items-start justify-between gap-2"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
                {lastAttempt && !streaming && (
                  <button
                    type="button"
                    onClick={() =>
                      void sendMessage(lastAttempt.text, lastAttempt.options)
                    }
                    className="px-2.5 py-1 text-xs font-semibold text-red-900 bg-white border border-red-300 rounded-md hover:bg-red-100 cursor-pointer shrink-0"
                  >
                    Retry
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="p-3 border-t border-slate-200 bg-[#F8FAFC] flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask SmartOPD AI about timings, wait math, or dataset..."
              aria-label="Chat message"
              className="flex-1 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-700"
            />
            <button
              type="submit"
              disabled={streaming || !input.trim()}
              aria-label="Send message"
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-teal-700 text-white hover:bg-teal-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
            >
              {streaming ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </button>
          </form>
        </div>
      )}

      {/* Launcher Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={isOpen ? "Close SmartOPD AI Chatbot" : "Open SmartOPD AI Chatbot"}
        className="inline-flex items-center gap-2 h-11 px-4 rounded-lg bg-teal-700 text-white text-sm font-semibold shadow-md hover:bg-teal-800 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
      >
        {isOpen ? (
          <>
            <X className="w-4 h-4" />
            <span>Close Chat</span>
          </>
        ) : (
          <>
            <MessageSquare className="w-4 h-4" />
            <span>SmartOPD AI</span>
          </>
        )}
      </button>
    </div>
  );
}
