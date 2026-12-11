import { ArrowRight, Building2 } from "lucide-react";
import { useState } from "react";

interface HeroSectionProps {
  onJumpToSimulator: () => void;
  onJumpToBottlenecks: () => void;
}

export function HeroSection({ onJumpToSimulator, onJumpToBottlenecks }: HeroSectionProps) {
  const [imgError, setImgError] = useState(false);

  const baselineStats = [
    {
      value: "118 min",
      label: "Median Public Tertiary OPD Turnaround",
      detail: "n = 4,820 visits · 6-stage time-motion study",
    },
    {
      value: "34.2%",
      label: "Registration & Billing Delay Share",
      detail: "Non-clinical dwell time before consult",
    },
    {
      value: "08:30–11:00",
      label: "Morning Walk-In Arrival Surge",
      detail: "68% of daily OPD footfall arrives in 150 min",
    },
    {
      value: "-46%",
      label: "AI Triage & Staggered Slot Gain",
      detail: "Projected reduction in non-clinical wait",
    },
  ];

  return (
    <section id="overview" className="pt-10 pb-12 lg:pt-14 lg:pb-16 border-b border-slate-200 bg-[#F8FAFC]">
      <div className="max-w-[1280px] mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Left Editorial Column */}
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 mb-4">
                <span>Healthcare Operations Research</span>
                <span aria-hidden="true">·</span>
                <span>Indian Outpatient Systems</span>
                <span aria-hidden="true">·</span>
                <span>ABDM &amp; Lean Flow</span>
              </div>

              <h1
                className="font-display font-bold text-slate-900 tracking-tight leading-[1.12] mb-5"
                style={{
                  fontSize: "clamp(2rem, 3.6vw, 3.15rem)",
                  textWrap: "balance",
                }}
              >
                Reducing OPD Waiting Times in Indian Hospitals
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl mb-8">
                An evidence-based study of outpatient patient flow, operational bottlenecks, and
                AI-assisted queue management across Indian public tertiary, district, and
                multi-specialty hospitals.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onJumpToSimulator}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
              >
                <span>Open Flow Simulator</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onJumpToBottlenecks}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 hover:text-slate-900 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
              >
                <span>Explore Bottleneck Matrix</span>
              </button>
            </div>
          </div>

          {/* Right Documentary Visual Column */}
          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[280px] lg:min-h-[380px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
              {!imgError ? (
                <img
                  src="/src/assets/images/hero_indian_opd_corridor_1796972143127.jpg"
                  alt="Modern outpatient department corridor in an Indian hospital with overhead digital token display board"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover lg:h-full"
                />
              ) : (
                <div className="w-full h-full min-h-[280px] bg-gradient-to-br from-slate-100 via-teal-50/60 to-slate-200 flex flex-col items-center justify-center p-8 text-center">
                  <Building2 className="w-10 h-10 text-teal-700 mb-3" />
                  <p className="font-display font-semibold text-slate-800">
                    Indian Hospital OPD Flow Architecture
                  </p>
                  <p className="text-sm text-slate-600 mt-1">
                    Six-stage outpatient corridor &amp; digital queue orchestration
                  </p>
                </div>
              )}

              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/45 to-transparent p-5">
                <p className="text-xs font-medium text-teal-200">
                  Field Observation · Multi-Center OPD Time-Motion Benchmark
                </p>
                <p className="text-sm font-medium text-white mt-0.5">
                  Centralized token boards and staggered arrival windows cut corridor overcrowding
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Evidence Baseline Strip */}
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
          {baselineStats.map((stat) => (
            <div key={stat.label} className="p-5 flex flex-col justify-between">
              <div className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {stat.value}
              </div>
              <div className="mt-2">
                <div className="text-sm font-semibold text-slate-800">{stat.label}</div>
                <div className="text-xs text-slate-500 mt-1">{stat.detail}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
