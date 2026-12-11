import { AlertCircle, Check, Copy, Loader2 } from "lucide-react";
import { useState } from "react";
import {
  HOSPITAL_TIER_PRESETS,
  SimulationParams,
  SimulationResult,
} from "../data/opdStudyData";

interface PrioritizedIntervention {
  title: string;
  horizon: string;
  targetStage: string;
  expectedMinutesSaved: number;
  implementationSteps: string;
  resourceRequirement: string;
}

interface WeeklyKpi {
  metric: string;
  currentEstimate: string;
  targetBenchmark: string;
}

interface AdvisorReport {
  executiveDiagnosis: string;
  projectedWaitReductionPct: number;
  projectedNewWaitMin: number;
  prioritizedInterventions: PrioritizedIntervention[];
  aiWorkflowBlueprint: {
    preArrivalAndTriage: string;
    dynamicQueueRouting: string;
    ancillarySynchronization: string;
  };
  weeklyKpis: WeeklyKpi[];
}

interface AiAdvisorSectionProps {
  params: SimulationParams;
  simulation: SimulationResult;
}

const CHALLENGE_PRESETS = [
  {
    label: "Monday Medicine & Ortho Surge",
    text: "General Medicine and Orthopaedics receive 70% of daily walk-ins before 10:30 AM. Registration counters backup outside the main gate and consultants start OPD after 09:45 AM.",
  },
  {
    label: "Noon Lab & X-Ray Bottleneck",
    text: "Consultations finish around noon, sending 350 patients simultaneously to 3 phlebotomy stations and 1 X-ray room, forcing repeat afternoon visits the next day.",
  },
  {
    label: "District Hospital Pharmacy Backlog",
    text: "Handwritten prescriptions cause frequent dosage clarification calls to OPD rooms, creating 40-minute queues at the two generic dispensing counters.",
  },
];

export function AiAdvisorSection({ params, simulation }: AiAdvisorSectionProps) {
  const [customChallenge, setCustomChallenge] = useState(CHALLENGE_PRESETS[0].text);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<AdvisorReport | null>(null);
  const [copied, setCopied] = useState(false);

  const tierLabel =
    HOSPITAL_TIER_PRESETS.find((t) => t.id === params.hospitalTier)?.name ??
    "Indian Outpatient Hospital";

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/opd-advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hospitalTier: tierLabel,
          dailyFootfall: params.dailyFootfall,
          activeDoctors: params.activeDoctors,
          abhaAdoptionPct: params.abhaAdoptionPct,
          staggeredSlotPct: params.staggeredSlotPct,
          aiTriageEnabled: params.aiTriageEnabled,
          diagCounters: params.diagCounters,
          totalTurnaroundMin: simulation.totalTurnaroundMin,
          totalWaitMin: simulation.totalWaitMin,
          peakUtilizationPct: simulation.peakUtilizationPct,
          primaryBottleneckStage: simulation.primaryBottleneck.label,
          customChallenge,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || "Unable to generate AI operational recommendations.");
      }

      setReport(data as AdvisorReport);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Network error while contacting AI management advisor."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopyBrief = async () => {
    if (!report) return;
    const lines = [
      `OPD Operational Turnaround Brief — ${tierLabel}`,
      `Current Wait: ${simulation.totalWaitMin} min | Projected Wait: ${report.projectedNewWaitMin} min (-${report.projectedWaitReductionPct}%)`,
      "",
      `Diagnosis: ${report.executiveDiagnosis}`,
      "",
      "Prioritized Interventions:",
      ...report.prioritizedInterventions.map(
        (item, idx) =>
          `${idx + 1}. ${item.title} [${item.horizon} · ${item.targetStage} · -${item.expectedMinutesSaved} min]: ${item.implementationSteps}`
      ),
    ].join("\n");

    try {
      await navigator.clipboard.writeText(lines);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <section id="ai-advisor" className="py-12 lg:py-16 bg-[#F8FAFC]">
      <div className="max-w-[1280px] mx-auto px-6">
        <div className="mb-8">
          <p className="text-xs font-medium text-teal-700 mb-1.5">
            AI-Assisted Management Workbench
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Generate Custom Hospital OPD Turnaround Blueprint
          </h2>
          <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
            Synthesizes your live simulator parameters with Indian healthcare operational constraints
            to produce a staged ABDM, rostering, and queue-routing action plan.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Input & Context Panel */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="font-display text-base font-semibold text-slate-900 mb-4">
              Active Simulation Context
            </h3>

            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs pb-5 border-b border-slate-200">
              <div className="col-span-2">
                <dt className="text-slate-500">Hospital Tier</dt>
                <dd className="font-semibold text-slate-900 mt-0.5">{tierLabel}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Daily Footfall</dt>
                <dd className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                  {params.dailyFootfall} pts/day
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Consultation Rooms</dt>
                <dd className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                  {params.activeDoctors} active
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Non-Clinical Wait</dt>
                <dd className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                  {simulation.totalWaitMin} min
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Primary Bottleneck</dt>
                <dd className="font-semibold text-red-700 mt-0.5">
                  {simulation.primaryBottleneck.shortLabel}
                </dd>
              </div>
            </dl>

            <div className="mt-5">
              <div className="text-xs font-semibold text-slate-700 mb-2">
                Field Challenge Presets
              </div>
              <div className="flex flex-wrap gap-1.5 mb-3">
                {CHALLENGE_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setCustomChallenge(preset.text)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                      customChallenge === preset.text
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <label
                htmlFor="opd-challenge-input"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Department Bottleneck or Constraint Details
              </label>
              <textarea
                id="opd-challenge-input"
                rows={4}
                value={customChallenge}
                onChange={(e) => setCustomChallenge(e.target.value)}
                placeholder="Describe specific department surges, staffing schedules, or counter bottlenecks..."
                className="w-full p-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-700 resize-y"
              />
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={handleGenerate}
              className="mt-4 w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Analyzing OPD Flow &amp; Generating Plan...</span>
                </>
              ) : (
                <span>Generate AI Management Plan</span>
              )}
            </button>
          </div>

          {/* Right Output Panel */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 min-h-[420px]">
            {error && (
              <div
                role="alert"
                className="p-4 rounded-lg border border-red-200 bg-red-50 text-red-900 text-sm flex items-start gap-3 mb-4"
              >
                <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">Unable to generate AI recommendations</div>
                  <p className="text-xs text-red-800 mt-1">{error}</p>
                </div>
              </div>
            )}

            {loading && (
              <div className="space-y-4 animate-pulse" aria-busy="true">
                <div className="h-5 w-48 bg-slate-200 rounded" />
                <div className="h-20 w-full bg-slate-100 rounded-lg" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="h-28 bg-slate-100 rounded-lg" />
                  <div className="h-28 bg-slate-100 rounded-lg" />
                </div>
                <div className="h-32 w-full bg-slate-100 rounded-lg" />
              </div>
            )}

            {!loading && !report && !error && (
              <div className="h-full min-h-[340px] flex flex-col items-center justify-center text-center px-6 py-10">
                <div className="max-w-md">
                  <h3 className="font-display text-lg font-semibold text-slate-900">
                    Ready to Audit Your OPD Configuration
                  </h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                    Select a field challenge preset or describe your hospital&apos;s outpatient
                    constraints on the left, then click{" "}
                    <strong className="text-slate-800">Generate AI Management Plan</strong> to
                    receive a prioritized execution blueprint.
                  </p>
                </div>
              </div>
            )}

            {!loading && report && (
              <div className="space-y-6">
                {/* Summary Header */}
                <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-200">
                  <div>
                    <div className="text-xs font-medium text-teal-700 mb-1">
                      Operational Turnaround Recommendation
                    </div>
                    <h3 className="font-display text-lg font-bold text-slate-900">
                      Executive Diagnosis &amp; Target Impact
                    </h3>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="text-[11px] text-slate-500">Projected Wait</div>
                      <div className="font-mono text-lg font-bold text-teal-700 tabular-nums">
                        {report.projectedNewWaitMin} min (-{report.projectedWaitReductionPct}%)
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyBrief}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-700" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Brief</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">
                  {report.executiveDiagnosis}
                </p>

                {/* Prioritized Interventions */}
                <div>
                  <h4 className="font-display text-sm font-semibold text-slate-900 mb-3">
                    Prioritized Operational Interventions
                  </h4>
                  <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
                    {report.prioritizedInterventions.map((item, idx) => (
                      <div key={`${item.title}-${idx}`} className="p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                          <div className="font-semibold text-sm text-slate-900">
                            0{idx + 1}. {item.title}
                          </div>
                          <div className="flex items-center gap-2 text-xs text-slate-500">
                            <span>{item.horizon}</span>
                            <span aria-hidden="true">·</span>
                            <span>{item.targetStage}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono font-semibold text-teal-700 tabular-nums">
                              -{item.expectedMinutesSaved} min
                            </span>
                          </div>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {item.implementationSteps}
                        </p>
                        <div className="text-[11px] text-slate-500 mt-2">
                          <strong className="text-slate-700">Resources:</strong>{" "}
                          {item.resourceRequirement}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* AI Workflow Blueprint */}
                <div>
                  <h4 className="font-display text-sm font-semibold text-slate-900 mb-3">
                    AI &amp; Digital Workflow Architecture
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                    <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                      <div className="font-semibold text-slate-800 mb-1">
                        Pre-Arrival &amp; Triage
                      </div>
                      <p className="text-slate-600 leading-relaxed">
                        {report.aiWorkflowBlueprint.preArrivalAndTriage}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                      <div className="font-semibold text-slate-800 mb-1">
                        Dynamic Queue Routing
                      </div>
                      <p className="text-slate-600 leading-relaxed">
                        {report.aiWorkflowBlueprint.dynamicQueueRouting}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                      <div className="font-semibold text-slate-800 mb-1">
                        Lab &amp; Pharmacy Sync
                      </div>
                      <p className="text-slate-600 leading-relaxed">
                        {report.aiWorkflowBlueprint.ancillarySynchronization}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Weekly KPIs */}
                {report.weeklyKpis && report.weeklyKpis.length > 0 && (
                  <div>
                    <h4 className="font-display text-sm font-semibold text-slate-900 mb-2">
                      Weekly Operational Governance KPIs
                    </h4>
                    <div className="border border-slate-200 rounded-lg overflow-hidden">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                            <th className="py-2.5 px-3 font-semibold">KPI Metric</th>
                            <th className="py-2.5 px-3 font-semibold text-right">Baseline</th>
                            <th className="py-2.5 px-3 font-semibold text-right">Target</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {report.weeklyKpis.map((kpi) => (
                            <tr key={kpi.metric}>
                              <td className="py-2.5 px-3 font-medium text-slate-800">
                                {kpi.metric}
                              </td>
                              <td className="py-2.5 px-3 font-mono text-slate-600 text-right tabular-nums">
                                {kpi.currentEstimate}
                              </td>
                              <td className="py-2.5 px-3 font-mono font-semibold text-teal-700 text-right tabular-nums">
                                {kpi.targetBenchmark}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
