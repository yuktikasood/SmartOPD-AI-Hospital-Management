import { ArrowRight, ChevronDown, ChevronUp, MonitorCheck, Search } from "lucide-react";
import { Fragment, useMemo, useState } from "react";
import {
  AI_SOLUTION_MODULES,
  BOTTLENECK_EVIDENCE_DATA,
  BottleneckRecord,
} from "../data/opdStudyData";

type StageFilter = "All" | BottleneckRecord["stage"];

const STAGE_FILTERS: StageFilter[] = [
  "All",
  "Registration",
  "Triage",
  "Consultation",
  "Diagnostics",
  "Pharmacy",
];

export function BottleneckMatrixSection() {
  const [stageFilter, setStageFilter] = useState<StageFilter>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedRowId, setExpandedRowId] = useState<string | null>(
    BOTTLENECK_EVIDENCE_DATA[0].id
  );
  const [kioskImgError, setKioskImgError] = useState(false);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return BOTTLENECK_EVIDENCE_DATA.filter((row) => {
      const matchesStage = stageFilter === "All" || row.stage === stageFilter;
      const matchesQuery =
        !q ||
        row.factor.toLowerCase().includes(q) ||
        row.rootCauseDetail.toLowerCase().includes(q) ||
        row.evidenceIntervention.toLowerCase().includes(q) ||
        row.hospitalTierContext.toLowerCase().includes(q);
      return matchesStage && matchesQuery;
    });
  }, [stageFilter, searchQuery]);

  return (
    <section id="bottlenecks" className="py-12 lg:py-16 bg-white border-b border-slate-200">
      <div className="max-w-[1280px] mx-auto px-6">
        {/* Part A: Mechanism-to-Outcome AI Interventions + Documentary Kiosk Visual */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch mb-14 pb-12 border-b border-slate-200">
          <div className="lg:col-span-5">
            <div className="h-full min-h-[260px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100 relative">
              {!kioskImgError ? (
                <img
                  src="/src/assets/images/opd_digital_checkin_kiosk_1796972141607.jpg"
                  alt="Indian hospital outpatient registration desk and digital QR self-check-in kiosks"
                  referrerPolicy="no-referrer"
                  onError={() => setKioskImgError(true)}
                  className="w-full h-full object-cover lg:h-full"
                />
              ) : (
                <div className="w-full h-full min-h-[260px] bg-slate-100 flex flex-col items-center justify-center p-6 text-center">
                  <MonitorCheck className="w-9 h-9 text-teal-700 mb-2" />
                  <p className="font-display font-semibold text-slate-800">
                    Digital Self-Check-In &amp; ABHA Desk
                  </p>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/40 to-transparent p-5">
                <p className="text-xs font-medium text-teal-200">
                  ABDM Scan &amp; Share Integration
                </p>
                <p className="text-sm font-medium text-white mt-0.5">
                  Self-check-in kiosks paired with bilingual assistance eliminate paper slip friction
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-between">
            <div className="mb-6">
              <p className="text-xs font-medium text-teal-700 mb-1.5">
                AI-Assisted Management Solutions
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                How Digital &amp; AI Workflows Compress Non-Clinical Dwell Time
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {AI_SOLUTION_MODULES.map((sol) => (
                <div
                  key={sol.id}
                  className="p-4 rounded-xl border border-slate-200 bg-[#F8FAFC] flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <h3 className="font-display text-sm font-semibold text-slate-900">
                        {sol.title}
                      </h3>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed mb-3">
                      {sol.interfaceMechanism}
                    </p>
                  </div>
                  <div className="pt-2.5 border-t border-slate-200 flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-600 flex items-center gap-1 min-w-0 truncate">
                      <ArrowRight className="w-3 h-3 text-teal-700 shrink-0" />
                      <span className="truncate">{sol.userGoal}</span>
                    </span>
                    <span className="font-mono font-semibold text-teal-700 whitespace-nowrap shrink-0 tabular-nums">
                      {sol.evidenceMetric}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Part B: Filterable Empirical Bottleneck Matrix */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-medium text-teal-700 mb-1.5">
              Empirical Bottleneck Audit
            </p>
            <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
              Operational Bottleneck Matrix Across Indian OPDs
            </h2>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search bottleneck or hospital tier..."
              aria-label="Search operational bottlenecks"
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-700"
            />
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg mb-5 w-fit">
          {STAGE_FILTERS.map((stage) => {
            const active = stageFilter === stage;
            return (
              <button
                key={stage}
                type="button"
                onClick={() => setStageFilter(stage)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {stage === "All" ? "All Stages" : stage}
              </button>
            );
          })}
        </div>

        {/* High-Density Data Table */}
        <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Operational Bottleneck</th>
                  <th className="py-3 px-4">Stage</th>
                  <th className="py-3 px-4">Hospital Context</th>
                  <th className="py-3 px-4 text-right">Delay Range</th>
                  <th className="py-3 px-4 text-right">Wait Share</th>
                  <th className="py-3 px-4 text-right">Projected Gain</th>
                  <th className="py-3 px-4 w-10">
                    <span className="sr-only">Expand</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredRecords.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 px-4 text-center text-slate-500">
                      No operational bottlenecks match your search filter.{" "}
                      <button
                        type="button"
                        onClick={() => {
                          setStageFilter("All");
                          setSearchQuery("");
                        }}
                        className="text-teal-700 font-semibold hover:underline cursor-pointer"
                      >
                        Reset filters
                      </button>
                    </td>
                  </tr>
                ) : (
                  filteredRecords.map((row) => {
                    const isOpen = expandedRowId === row.id;
                    return (
                      <Fragment key={row.id}>
                        <tr
                          onClick={() => setExpandedRowId(isOpen ? null : row.id)}
                          className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                        >
                          <td className="py-3.5 px-4 font-medium text-slate-900">
                            {row.factor}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                            {row.stage}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-500">
                            {row.hospitalTierContext}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-xs text-slate-800 text-right tabular-nums whitespace-nowrap">
                            {row.observedDelayMin}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-xs text-slate-700 text-right tabular-nums whitespace-nowrap">
                            {row.delaySharePct}%
                          </td>
                          <td className="py-3.5 px-4 font-mono text-xs font-semibold text-teal-700 text-right tabular-nums whitespace-nowrap">
                            {row.expectedReduction}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <button
                              type="button"
                              aria-label={isOpen ? `Collapse ${row.factor}` : `Expand ${row.factor}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                setExpandedRowId(isOpen ? null : row.id);
                              }}
                              className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
                            >
                              {isOpen ? (
                                <ChevronUp className="w-4 h-4" />
                              ) : (
                                <ChevronDown className="w-4 h-4" />
                              )}
                            </button>
                          </td>
                        </tr>
                        {isOpen && (
                          <tr key={`${row.id}-detail`} className="bg-slate-50/80">
                            <td colSpan={7} className="px-4 py-4 border-t border-slate-100">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                                <div>
                                  <div className="font-semibold text-slate-700 mb-1">
                                    Root Operational Mechanism
                                  </div>
                                  <p className="text-slate-600 leading-relaxed">
                                    {row.rootCauseDetail}
                                  </p>
                                </div>
                                <div>
                                  <div className="font-semibold text-teal-800 mb-1">
                                    Evidence-Based Intervention
                                  </div>
                                  <p className="text-slate-700 leading-relaxed">
                                    {row.evidenceIntervention}
                                  </p>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
