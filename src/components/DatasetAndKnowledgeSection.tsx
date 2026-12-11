import {
  AlertCircle,
  Download,
  FileSpreadsheet,
  RotateCcw,
  Upload,
} from "lucide-react";
import { ChangeEvent, useRef, useState } from "react";
import {
  AAROGYA_HOSPITAL_KB,
  DatasetSummary,
  OpdVisitRecord,
  parseUploadedDataset,
  recordsToCsv,
} from "../data/syntheticOpdDataset";

interface DatasetAndKnowledgeSectionProps {
  records: OpdVisitRecord[];
  datasetName: string;
  isCustomDataset: boolean;
  summary: DatasetSummary;
  onUploadDataset: (records: OpdVisitRecord[], fileName: string) => void;
  onResetDataset: () => void;
  onAnalyzeInChatbot: () => void;
}

export function DatasetAndKnowledgeSection({
  records,
  datasetName,
  isCustomDataset,
  summary,
  onUploadDataset,
  onResetDataset,
  onAnalyzeInChatbot,
}: DatasetAndKnowledgeSectionProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);

    try {
      const text = await file.text();
      const parsed = parseUploadedDataset(text, file.name);
      onUploadDataset(parsed, file.name);
    } catch (err: unknown) {
      setUploadError(
        err instanceof Error ? err.message : "Could not parse uploaded dataset file."
      );
    } finally {
      e.target.value = "";
    }
  };

  const handleDownloadSampleCsv = () => {
    const csv = recordsToCsv(records);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "aarogya_opd_synthetic_dataset.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section id="dataset-kb" className="py-12 lg:py-16 bg-[#F8FAFC] border-b border-slate-200">
      <div className="max-w-[1280px] mx-auto px-6">
        <div className="mb-8">
          <p className="text-xs font-medium text-teal-700 mb-1.5">
            Hospital Knowledge Base &amp; Synthetic OPD Visit Log
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            {AAROGYA_HOSPITAL_KB.hospitalName} Directory &amp; Dataset Workbench
          </h2>
          <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
            Verified hospital timings and department directory paired with a pre-loaded synthetic
            OPD visit dataset. Upload your own CSV or JSON log to compute stage bottlenecks and
            query the AI Assistant directly.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 5 Columns: Approved Hospital Knowledge Base */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
            <div className="pb-4 border-b border-slate-200">
              <div className="text-xs font-medium text-teal-700">
                Approved Hospital Knowledge Base
              </div>
              <h3 className="font-display text-base font-bold text-slate-900 mt-0.5">
                {AAROGYA_HOSPITAL_KB.hospitalName}
              </h3>
            </div>

            <dl className="mt-4 space-y-3 text-xs">
              <div className="flex flex-col sm:flex-row sm:justify-between gap-1 pb-2.5 border-b border-slate-100">
                <dt className="font-medium text-slate-500">Morning OPD</dt>
                <dd className="font-mono font-semibold text-slate-900 tabular-nums sm:text-right">
                  {AAROGYA_HOSPITAL_KB.opdTimings.morningSession}
                </dd>
              </div>
              <div className="flex flex-col sm:flex-row sm:justify-between gap-1 pb-2.5 border-b border-slate-100">
                <dt className="font-medium text-slate-500">Evening OPD</dt>
                <dd className="font-mono font-semibold text-slate-900 tabular-nums sm:text-right">
                  {AAROGYA_HOSPITAL_KB.opdTimings.eveningSession}
                </dd>
              </div>
              <div className="flex flex-col sm:flex-row sm:justify-between gap-1 pb-2.5 border-b border-slate-100">
                <dt className="font-medium text-slate-500">Registration Desk</dt>
                <dd className="text-slate-800 sm:text-right">
                  {AAROGYA_HOSPITAL_KB.opdTimings.registrationDesk}
                </dd>
              </div>
              <div className="flex flex-col sm:flex-row sm:justify-between gap-1 pb-2.5 border-b border-slate-100">
                <dt className="font-medium text-slate-500">Sample Collection</dt>
                <dd className="font-mono text-slate-800 tabular-nums sm:text-right">
                  {AAROGYA_HOSPITAL_KB.opdTimings.sampleCollection}
                </dd>
              </div>
              <div className="flex flex-col sm:flex-row sm:justify-between gap-1 pb-2.5 border-b border-slate-100">
                <dt className="font-medium text-slate-500">OPD Pharmacy</dt>
                <dd className="font-mono text-slate-800 tabular-nums sm:text-right">
                  {AAROGYA_HOSPITAL_KB.opdTimings.opdPharmacy}
                </dd>
              </div>
              <div className="flex flex-col sm:flex-row sm:justify-between gap-1 pb-2.5 border-b border-slate-100">
                <dt className="font-medium text-slate-500">Emergency &amp; Sunday</dt>
                <dd className="text-slate-800 sm:text-right">
                  {AAROGYA_HOSPITAL_KB.opdTimings.sundayPolicy}
                </dd>
              </div>
            </dl>

            <div className="mt-5">
              <div className="text-xs font-semibold text-slate-800 mb-2.5">
                Available OPD Departments ({AAROGYA_HOSPITAL_KB.availableDepartments.length})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs text-slate-700">
                {AAROGYA_HOSPITAL_KB.availableDepartments.map((dept, i) => (
                  <div
                    key={dept}
                    className="py-1.5 border-b border-slate-100 flex items-center gap-2"
                  >
                    <span className="font-mono text-teal-700 font-semibold">
                      0{i + 1}.
                    </span>
                    <span>{dept}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right 7 Columns: Synthetic / Uploaded OPD Dataset Explorer */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-teal-700">
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>{isCustomDataset ? "Uploaded Dataset" : "Pre-Loaded Synthetic Dataset"}</span>
                </div>
                <h3 className="font-display text-base font-bold text-slate-900 mt-0.5">
                  {datasetName}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.json"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload CSV / JSON</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadSampleCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download CSV</span>
                </button>
                {isCustomDataset && (
                  <button
                    type="button"
                    onClick={onResetDataset}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Synthetic</span>
                  </button>
                )}
              </div>
            </div>

            {uploadError && (
              <div
                role="alert"
                className="mt-4 p-3 rounded-lg border border-red-200 bg-red-50 text-red-900 text-xs flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                <span>{uploadError}</span>
              </div>
            )}

            {/* Computed Dataset Summary Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-b border-slate-200 text-xs">
              <div>
                <div className="text-slate-500">Visit Records</div>
                <div className="font-mono text-lg font-semibold text-slate-900 tabular-nums mt-0.5">
                  {summary.recordCount}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Mean Total Wait</div>
                <div className="font-mono text-lg font-semibold text-slate-900 tabular-nums mt-0.5">
                  {summary.avgTotalWaitMin} min
                </div>
              </div>
              <div>
                <div className="text-slate-500">Biggest Bottleneck</div>
                <div className="font-semibold text-red-700 mt-0.5">
                  {summary.biggestBottleneckStage}
                </div>
                <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                  {summary.biggestBottleneckAvgMin} min avg
                </div>
              </div>
              <div>
                <div className="text-slate-500">Walk-In vs ABHA/Booked</div>
                <div className="font-mono text-sm font-semibold text-slate-900 tabular-nums mt-1">
                  {summary.walkInAvgWaitMin}m vs {summary.abhaOrBookedAvgWaitMin}m
                </div>
              </div>
            </div>

            {/* Dataset Preview Table */}
            <div className="mt-4 border border-slate-200 rounded-lg overflow-hidden">
              <div className="max-h-[260px] overflow-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">Visit ID</th>
                      <th className="py-2.5 px-3 font-semibold">Department</th>
                      <th className="py-2.5 px-3 font-semibold">Window</th>
                      <th className="py-2.5 px-3 font-semibold">Check-In</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Reg</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Consult</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Diag</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {records.slice(0, 12).map((row) => (
                      <tr key={row.visitId} className="hover:bg-slate-50/70">
                        <td className="py-2 px-3 font-mono text-slate-700 whitespace-nowrap">
                          {row.visitId}
                        </td>
                        <td className="py-2 px-3 text-slate-900 font-medium">
                          {row.department}
                        </td>
                        <td className="py-2 px-3 font-mono text-slate-500 whitespace-nowrap">
                          {row.arrivalWindow}
                        </td>
                        <td className="py-2 px-3 text-slate-600 whitespace-nowrap">
                          {row.checkInMethod}
                        </td>
                        <td className="py-2 px-3 font-mono text-right tabular-nums text-slate-700">
                          {row.registrationWaitMin}m
                        </td>
                        <td className="py-2 px-3 font-mono text-right tabular-nums font-semibold text-slate-900">
                          {row.consultationWaitMin}m
                        </td>
                        <td className="py-2 px-3 font-mono text-right tabular-nums text-slate-700">
                          {row.diagnosticsWaitMin}m
                        </td>
                        <td className="py-2 px-3 font-mono text-right tabular-nums font-semibold text-teal-700">
                          {row.totalWaitMin}m
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {records.length > 12 && (
                <div className="px-3 py-2 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-500">
                  Showing first 12 of {records.length} records in preview. All {records.length} rows
                  are included in summary analytics and AI queries.
                </div>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                Peak congestion window: <strong className="text-slate-700">{summary.peakWindow}</strong>
              </p>
              <button
                type="button"
                onClick={onAnalyzeInChatbot}
                className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                Analyze Dataset in AI Assistant
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
