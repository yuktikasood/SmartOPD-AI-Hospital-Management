import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
  OctagonAlert,
  RotateCcw,
  Send,
} from "lucide-react";
import { FormEvent, useState } from "react";
import {
  HOSPITAL_TIER_PRESETS,
  SimulationParams,
  SimulationResult,
} from "../data/opdStudyData";

interface PatientGuidance {
  recommendedDepartment: string;
  urgencyLevel: "Routine" | "Priority" | "Emergency" | string;
  fastTrackEligible: boolean;
  estimatedWaitMinutes: number;
  bestArrivalWindow: string;
  visitSteps: string[];
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  guidance?: PatientGuidance;
}

interface PatientAssistantSectionProps {
  params: SimulationParams;
  simulation: SimulationResult;
}

const LANGUAGES = [
  { id: "English", label: "English" },
  { id: "Hindi", label: "हिन्दी" },
  { id: "Tamil", label: "தமிழ்" },
  { id: "Marathi", label: "मराठी" },
  { id: "Bengali", label: "বাংলা" },
];

const QUICK_PROMPTS = [
  "I have fever and cough for 3 days. Which OPD desk should I visit?",
  "How do I check in faster using ABHA Scan & Share QR?",
  "I only need a diabetes follow-up and medicine refill. Can I fast-track?",
  "What is the least crowded hour today for blood tests and X-ray?",
];

function UrgencyBadge({ level }: { level: string }) {
  const normalized = level.toLowerCase();
  if (normalized.includes("emergency")) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
        <OctagonAlert className="w-3.5 h-3.5 shrink-0" />
        <span>Emergency</span>
      </span>
    );
  }
  if (normalized.includes("priority")) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
        <span>Priority</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
      <span>Routine</span>
    </span>
  );
}

export function PatientAssistantSection({
  params,
  simulation,
}: PatientAssistantSectionProps) {
  const [language, setLanguage] = useState("English");
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const tierLabel =
    HOSPITAL_TIER_PRESETS.find((t) => t.id === params.hospitalTier)?.name ??
    "Indian Outpatient Hospital";

  const regStage = simulation.stages.find((s) => s.id === "registration");
  const consultStage = simulation.stages.find((s) => s.id === "consultation");
  const diagStage = simulation.stages.find((s) => s.id === "diagnostics");

  const latestGuidance = [...messages]
    .reverse()
    .find((m) => m.role === "assistant" && m.guidance)?.guidance;

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    setError(null);
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: trimmed,
    };

    const updatedHistory = [...messages, userMsg];
    setMessages(updatedHistory);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch("/api/patient-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          language,
          history: updatedHistory.slice(-6).map((m) => ({
            role: m.role,
            text: m.text,
          })),
          hospitalContext: {
            hospitalTier: tierLabel,
            estimatedWaitMin: simulation.totalWaitMin,
            registrationWaitMin: regStage?.waitMinutes ?? 18,
            consultationWaitMin: consultStage?.waitMinutes ?? 24,
            diagnosticsWaitMin: diagStage?.waitMinutes ?? 19,
            abhaAdoptionPct: params.abhaAdoptionPct,
            aiTriageEnabled: params.aiTriageEnabled,
          },
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || "Patient Assistant could not respond.");
      }

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: data.reply,
        guidance: {
          recommendedDepartment: data.recommendedDepartment,
          urgencyLevel: data.urgencyLevel,
          fastTrackEligible: Boolean(data.fastTrackEligible),
          estimatedWaitMinutes: Number(data.estimatedWaitMinutes) || simulation.totalWaitMin,
          bestArrivalWindow: data.bestArrivalWindow || "14:00–16:00",
          visitSteps: Array.isArray(data.visitSteps) ? data.visitSteps : [],
        },
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Network error while contacting Patient Assistant."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <section id="patient-assistant" className="py-12 lg:py-16 bg-white border-b border-slate-200">
      <div className="max-w-[1280px] mx-auto px-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <p className="text-xs font-medium text-teal-700 mb-1.5">
              Patient-Facing AI Pre-Triage &amp; Queue Companion
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Multilingual OPD Patient Assistant
            </h2>
            <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
              Helps patients check in with ABHA Scan &amp; Share, identify the right OPD department,
              avoid peak morning congestion, and follow counter-by-counter steps in their own language.
            </p>
          </div>

          <div
            role="group"
            aria-label="Select Patient Assistant Language"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg self-start lg:self-auto"
          >
            {LANGUAGES.map((lang) => {
              const active = language === lang.id;
              return (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => setLanguage(lang.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {lang.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 7 Columns: Interactive Patient Chat */}
          <div className="lg:col-span-7 bg-[#F8FAFC] border border-slate-200 rounded-xl flex flex-col overflow-hidden">
            {/* Top Bar Inside Chat */}
            <div className="px-5 py-3.5 bg-white border-b border-slate-200 flex items-center justify-between gap-4">
              <div className="text-xs text-slate-600">
                Active Desk Context:{" "}
                <span className="font-semibold text-slate-900">{tierLabel}</span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span>Language: {language}</span>
              </div>
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setMessages([]);
                    setError(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Chat</span>
                </button>
              )}
            </div>

            {/* Conversation Stream */}
            <div className="p-5 space-y-4 min-h-[320px] max-h-[420px] overflow-y-auto">
              {messages.length === 0 ? (
                <div className="py-4">
                  <p className="text-sm font-medium text-slate-800 mb-3">
                    Ask a question about your hospital visit or select a common patient scenario:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {QUICK_PROMPTS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => sendMessage(q)}
                        className="text-left p-3.5 text-xs text-slate-700 bg-white border border-slate-200 rounded-lg hover:border-teal-700 hover:text-slate-900 transition-colors cursor-pointer leading-relaxed"
                      >
                        {q}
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
                    <div className="text-[11px] font-medium text-slate-500 mb-1 px-1">
                      {msg.role === "user" ? "Patient" : "OPD Assistant"}
                    </div>
                    <div
                      className={`max-w-[88%] px-4 py-3 rounded-xl text-sm leading-relaxed ${
                        msg.role === "user"
                          ? "bg-teal-700 text-white"
                          : "bg-white border border-slate-200 text-slate-800"
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                ))
              )}

              {loading && (
                <div className="flex items-center gap-2 text-xs text-slate-500 py-2">
                  <Loader2 className="w-4 h-4 animate-spin text-teal-700" />
                  <span>Checking OPD queue availability and preparing guidance...</span>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="p-3.5 rounded-lg border border-red-200 bg-red-50 text-red-900 text-xs flex items-start gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}
            </div>

            {/* Composer */}
            <form
              onSubmit={handleSubmit}
              className="p-4 bg-white border-t border-slate-200 flex items-center gap-2.5"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={`Ask in ${language} about symptoms, ABHA QR check-in, or queue timings...`}
                aria-label="Ask the OPD Patient Assistant"
                className="flex-1 px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-700"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Send className="w-4 h-4" />
                <span>Send</span>
              </button>
            </form>
          </div>

          {/* Right 5 Columns: Live Patient Visit Guidance & Counter Card */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-200">
                <div>
                  <div className="text-xs font-medium text-teal-700">
                    Digital Queue Guidance
                  </div>
                  <h3 className="font-display text-base font-bold text-slate-900 mt-0.5">
                    {latestGuidance
                      ? latestGuidance.recommendedDepartment
                      : "Current OPD Live Wait Snapshot"}
                  </h3>
                </div>
                {latestGuidance ? (
                  <UrgencyBadge level={latestGuidance.urgencyLevel} />
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Live Estimate</span>
                  </span>
                )}
              </div>

              {latestGuidance ? (
                <div className="mt-4 space-y-5">
                  <div className="grid grid-cols-2 gap-4 pb-4 border-b border-slate-100">
                    <div>
                      <div className="text-xs text-slate-500">Estimated Route Wait</div>
                      <div className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-0.5">
                        {latestGuidance.estimatedWaitMinutes} min
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">ABHA / Fast-Track</div>
                      <div className="text-sm font-semibold text-teal-700 mt-1.5">
                        {latestGuidance.fastTrackEligible
                          ? "Eligible for QR Fast-Track"
                          : "Standard Triage Desk"}
                      </div>
                    </div>
                    <div className="col-span-2">
                      <div className="text-xs text-slate-500">Recommended Arrival Window</div>
                      <div className="text-sm font-medium text-slate-900 mt-0.5">
                        {latestGuidance.bestArrivalWindow}
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold text-slate-700 mb-2.5">
                      Next Steps at the Hospital
                    </h4>
                    <ol className="space-y-2.5">
                      {latestGuidance.visitSteps.map((step, i) => (
                        <li key={i} className="flex items-start gap-2.5 text-xs text-slate-700">
                          <span className="font-mono font-semibold text-teal-700 shrink-0">
                            0{i + 1}.
                          </span>
                          <span className="leading-relaxed">{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              ) : (
                <div className="mt-4 space-y-4">
                  <div className="grid grid-cols-3 gap-3 pb-4 border-b border-slate-100 text-xs">
                    <div>
                      <div className="text-slate-500">Registration</div>
                      <div className="font-mono text-base font-semibold text-slate-900 tabular-nums mt-0.5">
                        {regStage?.waitMinutes ?? 18} min
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Consultation</div>
                      <div className="font-mono text-base font-semibold text-slate-900 tabular-nums mt-0.5">
                        {consultStage?.waitMinutes ?? 24} min
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Diagnostics</div>
                      <div className="font-mono text-base font-semibold text-slate-900 tabular-nums mt-0.5">
                        {diagStage?.waitMinutes ?? 19} min
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    Send a message on the left to receive a personalized OPD department route,
                    ABHA Scan &amp; Share eligibility check, and counter-by-counter instructions
                    synchronized with the live hospital simulator.
                  </p>
                </div>
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-slate-200 text-[11px] text-slate-500 leading-relaxed">
              For OPD navigation and queue pre-triage only — not a medical diagnosis. Report chest
              pain, severe breathlessness, or trauma directly to Emergency / Casualty.
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
