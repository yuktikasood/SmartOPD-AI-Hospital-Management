import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  OctagonAlert,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  HOSPITAL_TIER_PRESETS,
  HospitalTierId,
  OpdStageId,
  SimulationParams,
  SimulationResult,
  StageSeverity,
  simulateOpdFlow,
} from "../data/opdStudyData";

interface SavedScenario {
  id: string;
  label: string;
  params: SimulationParams;
  totalWaitMin: number;
  totalTurnaroundMin: number;
  savedAt: string;
}

interface PatientFlowSimulatorProps {
  params: SimulationParams;
  simulation: SimulationResult;
  onChangeParams: (next: SimulationParams) => void;
  onRunAiWithScenario: () => void;
}

const STORAGE_KEY = "opd_flow_saved_scenarios_v1";

function SeverityTag({ severity }: { severity: StageSeverity }) {
  if (severity === "critical") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 whitespace-nowrap">
        <OctagonAlert className="w-3.5 h-3.5 shrink-0" />
        <span>Critical</span>
      </span>
    );
  }
  if (severity === "elevated") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
        <span>Elevated</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 whitespace-nowrap">
      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
      <span>Nominal</span>
    </span>
  );
}

export function PatientFlowSimulator({
  params,
  simulation,
  onChangeParams,
  onRunAiWithScenario,
}: PatientFlowSimulatorProps) {
  const [selectedStageId, setSelectedStageId] = useState<OpdStageId>(
    simulation.primaryBottleneck.id
  );
  const [showBaselineCurve, setShowBaselineCurve] = useState(true);
  const [savedScenarios, setSavedScenarios] = useState<SavedScenario[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return JSON.parse(raw) as SavedScenario[];
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedScenarios));
    } catch {
      // ignore storage errors
    }
  }, [savedScenarios]);

  const activeTierPreset = useMemo(
    () =>
      HOSPITAL_TIER_PRESETS.find((t) => t.id === params.hospitalTier) ??
      HOSPITAL_TIER_PRESETS[0],
    [params.hospitalTier]
  );

  const selectedStage = useMemo(
    () =>
      simulation.stages.find((s) => s.id === selectedStageId) ??
      simulation.primaryBottleneck,
    [simulation, selectedStageId]
  );

  const handleTierSwitch = (tierId: HospitalTierId) => {
    const preset = HOSPITAL_TIER_PRESETS.find((t) => t.id === tierId);
    if (preset) {
      onChangeParams({ ...preset.defaults });
      const nextSim = simulateOpdFlow(preset.defaults);
      setSelectedStageId(nextSim.primaryBottleneck.id);
    }
  };

  const handleReset = () => {
    onChangeParams({ ...activeTierPreset.defaults });
  };

  const handleSaveScenario = () => {
    const newEntry: SavedScenario = {
      id: `${Date.now()}`,
      label: `${activeTierPreset.shortName} · ${params.dailyFootfall}/day${
        params.aiTriageEnabled ? " · AI On" : ""
      }`,
      params: { ...params },
      totalWaitMin: simulation.totalWaitMin,
      totalTurnaroundMin: simulation.totalTurnaroundMin,
      savedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    setSavedScenarios((prev) => [newEntry, ...prev].slice(0, 4));
  };

  const handleDeleteScenario = (id: string) => {
    setSavedScenarios((prev) => prev.filter((item) => item.id !== id));
  };

  // SVG Chart dimensions & polyline helper
  const chartWidth = 680;
  const chartHeight = 220;
  const padLeft = 46;
  const padRight = 18;
  const padTop = 16;
  const padBottom = 32;
  const plotW = chartWidth - padLeft - padRight;
  const plotH = chartHeight - padTop - padBottom;

  const maxY = useMemo(() => {
    const allValues = simulation.hourlyCurve.flatMap((pt) => [
      pt.baselineArrivals,
      pt.optimizedArrivals,
      pt.serviceCapacity,
    ]);
    return Math.max(100, Math.ceil((Math.max(...allValues) * 1.12) / 50) * 50);
  }, [simulation.hourlyCurve]);

  const toPoint = (index: number, value: number) => {
    const x =
      padLeft + (index / Math.max(1, simulation.hourlyCurve.length - 1)) * plotW;
    const y = padTop + plotH - (value / maxY) * plotH;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  };

  const baselinePolyline = simulation.hourlyCurve
    .map((pt, i) => toPoint(i, pt.baselineArrivals))
    .join(" ");
  const optimizedPolyline = simulation.hourlyCurve
    .map((pt, i) => toPoint(i, pt.optimizedArrivals))
    .join(" ");
  const capacityY =
    padTop + plotH - (simulation.hourlyCurve[0].serviceCapacity / maxY) * plotH;

  return (
    <section id="patient-flow" className="py-12 lg:py-16 bg-[#F8FAFC] border-b border-slate-200">
      <div className="max-w-[1280px] mx-auto px-6">
        {/* Section Header + Hospital Tier Switcher */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <p className="text-xs font-medium text-teal-700 mb-1.5">
              Interactive Queueing Model (M/G/c Approximation)
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Six-Stage OPD Patient Flow &amp; Bottleneck Simulator
            </h2>
            <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
              {activeTierPreset.contextLine}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Hospital Tier Presets"
            className="inline-flex items-center p-1 bg-slate-200/75 rounded-lg self-start lg:self-auto"
          >
            {HOSPITAL_TIER_PRESETS.map((tier) => {
              const isActive = tier.id === params.hospitalTier;
              return (
                <button
                  key={tier.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleTierSwitch(tier.id)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {tier.shortName}
                </button>
              );
            })}
          </div>
        </div>

        {/* Two-Zone Sandbox Layout: Left Interactive Stage (65%) + Right Control Deck (35%) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Zone: Interactive 6-Stage Pipeline + Stage Detail + Arrival Wave Chart */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            {/* 6-Stage Pipeline */}
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-900">
                    Outpatient Journey Pipeline
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Select any stage to inspect arrival rate, queue depth, and AI bottleneck relief
                  </p>
                </div>
                <div className="text-xs text-slate-600">
                  Primary Bottleneck:{" "}
                  <span className="font-semibold text-slate-900">
                    {simulation.primaryBottleneck.shortLabel}
                  </span>{" "}
                  <span className="font-mono tabular-nums text-red-700 font-semibold">
                    ({simulation.primaryBottleneck.waitMinutes} min wait)
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
                {simulation.stages.map((stage, idx) => {
                  const isSelected = stage.id === selectedStage.id;
                  const borderColor = isSelected
                    ? "border-teal-700 ring-1 ring-teal-700 bg-teal-50/35"
                    : "border-slate-200 bg-white hover:border-slate-300";

                  return (
                    <button
                      key={stage.id}
                      type="button"
                      onClick={() => setSelectedStageId(stage.id)}
                      className={`text-left p-3.5 rounded-lg border transition-colors duration-150 cursor-pointer flex flex-col justify-between min-h-[126px] ${borderColor}`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1 text-[11px] font-mono text-slate-500 mb-1.5">
                          <span>0{idx + 1}</span>
                          <span className="tabular-nums">{stage.utilizationPct}% util</span>
                        </div>
                        <div className="text-sm font-semibold text-slate-900 leading-snug">
                          {stage.shortLabel}
                        </div>
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-slate-100">
                        <div className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                          {stage.waitMinutes} min
                        </div>
                        <div className="mt-1">
                          <SeverityTag severity={stage.severity} />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Selected Stage Empirical Inspector */}
              <div className="mt-6 pt-5 border-t border-slate-200 grid grid-cols-1 md:grid-cols-12 gap-6">
                <div className="md:col-span-5">
                  <div className="flex items-center gap-3 mb-2">
                    <h4 className="font-display text-base font-semibold text-slate-900">
                      {selectedStage.label}
                    </h4>
                    <SeverityTag severity={selectedStage.severity} />
                  </div>
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs mt-3">
                    <div>
                      <dt className="text-slate-500">Wait / Service</dt>
                      <dd className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                        {selectedStage.waitMinutes}m / {selectedStage.serviceMinutes}m
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Queue Depth (Lq)</dt>
                      <dd className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                        {selectedStage.queueLength} patients
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Arrival Rate (λ)</dt>
                      <dd className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                        {selectedStage.arrivalRatePerHr} pts/hr
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Service Cap (cμ)</dt>
                      <dd className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                        {selectedStage.capacityPerHr} pts/hr
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="text-xs font-semibold text-slate-700 mb-1">
                      Observed Bottleneck Cause
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {selectedStage.rootCause}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-lg bg-teal-50/50 border border-teal-200">
                    <div className="text-xs font-semibold text-teal-900 mb-1">
                      AI-Assisted Operational Fix
                    </div>
                    <p className="text-xs text-teal-900/85 leading-relaxed">
                      {selectedStage.aiIntervention}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Hourly Arrival Wave vs Consultation Service Capacity Chart */}
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-900">
                    Hourly Arrival Wave vs. Consultation Capacity
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Patients arriving per hour (08:00–16:00) against active physician throughput
                  </p>
                </div>

                <div className="flex items-center gap-4 text-xs">
                  <button
                    type="button"
                    onClick={() => setShowBaselineCurve((prev) => !prev)}
                    className={`px-3 py-1.5 rounded-md border font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      showBaselineCurve
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    {showBaselineCurve ? "Showing Unstaggered Baseline" : "Show Baseline Wave"}
                  </button>
                </div>
              </div>

              <div className="w-full overflow-x-auto">
                <svg
                  viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                  className="w-full h-auto min-w-[520px]"
                  role="img"
                  aria-label="Hourly OPD arrival surge versus doctor service capacity"
                >
                  {/* Grid lines */}
                  {[0.25, 0.5, 0.75, 1].map((frac) => {
                    const y = padTop + plotH - frac * plotH;
                    const labelVal = Math.round(maxY * frac);
                    return (
                      <g key={frac}>
                        <line
                          x1={padLeft}
                          y1={y}
                          x2={chartWidth - padRight}
                          y2={y}
                          stroke="#E2E8F0"
                          strokeWidth="1"
                        />
                        <text
                          x={padLeft - 8}
                          y={y + 4}
                          textAnchor="end"
                          className="fill-slate-400 text-[10px] font-mono"
                        >
                          {labelVal}
                        </text>
                      </g>
                    );
                  })}

                  {/* Service Capacity Horizontal Threshold */}
                  <line
                    x1={padLeft}
                    y1={capacityY}
                    x2={chartWidth - padRight}
                    y2={capacityY}
                    stroke="#0284C7"
                    strokeWidth="2"
                    strokeDasharray="6 4"
                  />
                  <text
                    x={chartWidth - padRight}
                    y={Math.max(14, capacityY - 6)}
                    textAnchor="end"
                    className="fill-sky-700 text-[10px] font-mono font-semibold"
                  >
                    Service Capacity ({simulation.hourlyCurve[0].serviceCapacity} pts/hr)
                  </text>

                  {/* Baseline Unstaggered Curve */}
                  {showBaselineCurve && (
                    <polyline
                      fill="none"
                      stroke="#94A3B8"
                      strokeWidth="2"
                      strokeDasharray="4 4"
                      points={baselinePolyline}
                    />
                  )}

                  {/* Current Simulated Curve */}
                  <polyline
                    fill="none"
                    stroke="#0F766E"
                    strokeWidth="2.5"
                    points={optimizedPolyline}
                  />

                  {/* Data Points & X Axis Labels */}
                  {simulation.hourlyCurve.map((pt, i) => {
                    const x =
                      padLeft +
                      (i / Math.max(1, simulation.hourlyCurve.length - 1)) * plotW;
                    const yOpt = padTop + plotH - (pt.optimizedArrivals / maxY) * plotH;
                    const isOverCapacity = pt.optimizedArrivals > pt.serviceCapacity;
                    return (
                      <g key={pt.hourLabel}>
                        <circle
                          cx={x}
                          cy={yOpt}
                          r="4"
                          fill={isOverCapacity ? "#DC2626" : "#0F766E"}
                          stroke="#FFFFFF"
                          strokeWidth="1.5"
                        />
                        <text
                          x={x}
                          y={chartHeight - 10}
                          textAnchor="middle"
                          className="fill-slate-500 text-[10px] font-mono"
                        >
                          {pt.hourLabel}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-6 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <span className="w-4 h-0.5 bg-teal-700 inline-block" />
                  <span>Simulated Arrival Rate (pts/hr)</span>
                </div>
                {showBaselineCurve && (
                  <div className="flex items-center gap-2">
                    <span className="w-4 h-0.5 border-t-2 border-dashed border-slate-400 inline-block" />
                    <span>Unstaggered Walk-In Baseline</span>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <span className="w-4 h-0.5 border-t-2 border-dashed border-sky-600 inline-block" />
                  <span>Physician Consultation Capacity</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Zone: Control & Concept Deck (35%) */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            {/* Live Readout Panel */}
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between gap-3 mb-4">
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Simulated OPD Performance
                </h3>
                <span className="font-mono text-xs font-semibold text-teal-700 tabular-nums">
                  {simulation.waitReductionPct >= 0
                    ? `-${simulation.waitReductionPct}% vs benchmark`
                    : `+${Math.abs(simulation.waitReductionPct)}% vs benchmark`}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 pb-5 border-b border-slate-200">
                <div>
                  <div className="text-xs text-slate-500">Non-Clinical Wait</div>
                  <div className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-0.5">
                    {simulation.totalWaitMin} min
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Total Turnaround</div>
                  <div className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-0.5">
                    {simulation.totalTurnaroundMin} min
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Peak Utilization (ρ)</div>
                  <div
                    className={`font-mono text-lg font-semibold tabular-nums mt-0.5 ${
                      simulation.peakUtilizationPct >= 92
                        ? "text-red-700"
                        : simulation.peakUtilizationPct >= 76
                        ? "text-amber-700"
                        : "text-emerald-700"
                    }`}
                  >
                    {simulation.peakUtilizationPct}%
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Throughput</div>
                  <div className="font-mono text-lg font-semibold text-slate-900 tabular-nums mt-0.5">
                    {simulation.throughputPerHr} pts/hr
                  </div>
                </div>
              </div>

              {/* Parameter Sliders */}
              <div className="mt-5 flex flex-col gap-4">
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <label htmlFor="slider-footfall" className="font-medium text-slate-700">
                      Daily OPD Footfall
                    </label>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {params.dailyFootfall} patients/day
                    </span>
                  </div>
                  <input
                    id="slider-footfall"
                    type="range"
                    min={400}
                    max={3200}
                    step={50}
                    value={params.dailyFootfall}
                    onChange={(e) =>
                      onChangeParams({ ...params, dailyFootfall: Number(e.target.value) })
                    }
                    className="w-full accent-teal-700 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <label htmlFor="slider-doctors" className="font-medium text-slate-700">
                      Active Consultation Rooms
                    </label>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {params.activeDoctors} doctors
                    </span>
                  </div>
                  <input
                    id="slider-doctors"
                    type="range"
                    min={4}
                    max={28}
                    step={1}
                    value={params.activeDoctors}
                    onChange={(e) =>
                      onChangeParams({ ...params, activeDoctors: Number(e.target.value) })
                    }
                    className="w-full accent-teal-700 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <label htmlFor="slider-abha" className="font-medium text-slate-700">
                      ABHA Scan &amp; Share Pre-Registration
                    </label>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {params.abhaAdoptionPct}%
                    </span>
                  </div>
                  <input
                    id="slider-abha"
                    type="range"
                    min={0}
                    max={90}
                    step={5}
                    value={params.abhaAdoptionPct}
                    onChange={(e) =>
                      onChangeParams({ ...params, abhaAdoptionPct: Number(e.target.value) })
                    }
                    className="w-full accent-teal-700 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <label htmlFor="slider-slots" className="font-medium text-slate-700">
                      Staggered Appointment Slots
                    </label>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {params.staggeredSlotPct}%
                    </span>
                  </div>
                  <input
                    id="slider-slots"
                    type="range"
                    min={0}
                    max={85}
                    step={5}
                    value={params.staggeredSlotPct}
                    onChange={(e) =>
                      onChangeParams({ ...params, staggeredSlotPct: Number(e.target.value) })
                    }
                    className="w-full accent-teal-700 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <label htmlFor="slider-diag" className="font-medium text-slate-700">
                      Diagnostic Collection Counters
                    </label>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {params.diagCounters} counters
                    </span>
                  </div>
                  <input
                    id="slider-diag"
                    type="range"
                    min={2}
                    max={12}
                    step={1}
                    value={params.diagCounters}
                    onChange={(e) =>
                      onChangeParams({ ...params, diagCounters: Number(e.target.value) })
                    }
                    className="w-full accent-teal-700 cursor-pointer"
                  />
                </div>

                <div className="pt-2 flex items-center justify-between gap-3 border-t border-slate-100">
                  <div>
                    <div className="text-xs font-semibold text-slate-800">
                      AI Symptom Triage &amp; Routing
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Fast-tracks refills &amp; balances rooms
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={params.aiTriageEnabled}
                    onClick={() =>
                      onChangeParams({
                        ...params,
                        aiTriageEnabled: !params.aiTriageEnabled,
                      })
                    }
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      params.aiTriageEnabled
                        ? "bg-teal-700 text-white border-teal-700"
                        : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    {params.aiTriageEnabled ? "Enabled" : "Disabled"}
                  </button>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-5 pt-4 border-t border-slate-200 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onRunAiWithScenario}
                  className="flex-1 px-4 py-2.5 text-xs font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Analyze With AI Advisor
                </button>
                <button
                  type="button"
                  onClick={handleSaveScenario}
                  title="Save scenario snapshot"
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>Save</span>
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  title="Reset to tier defaults"
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </div>
            </div>

            {/* Saved Scenarios Benchmark Card */}
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-display text-sm font-semibold text-slate-900">
                  Saved Scenario Snapshots
                </h4>
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  {savedScenarios.length}/4
                </span>
              </div>

              {savedScenarios.length === 0 ? (
                <p className="text-xs text-slate-500 leading-relaxed">
                  Adjust hospital parameters above and select <strong className="text-slate-700">Save</strong> to
                  compare multiple OPD interventions side by side.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {savedScenarios.map((item) => (
                    <li
                      key={item.id}
                      className="py-2.5 flex items-center justify-between gap-2 text-xs"
                    >
                      <button
                        type="button"
                        onClick={() => onChangeParams({ ...item.params })}
                        className="text-left hover:text-teal-700 transition-colors cursor-pointer min-w-0"
                      >
                        <div className="font-medium text-slate-800 truncate">{item.label}</div>
                        <div className="text-slate-500 font-mono tabular-nums">
                          Wait: {item.totalWaitMin}m · TAT: {item.totalTurnaroundMin}m · {item.savedAt}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteScenario(item.id)}
                        aria-label={`Remove ${item.label}`}
                        className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
