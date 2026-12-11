import { useMemo, useState } from "react";
import { AiAdvisorSection } from "./components/AiAdvisorSection";
import {
  AiChatbotWidget,
  ChatbotTriggerPayload,
} from "./components/AiChatbotWidget";
import { BottleneckMatrixSection } from "./components/BottleneckMatrixSection";
import { DatasetAndKnowledgeSection } from "./components/DatasetAndKnowledgeSection";
import { HeaderBar } from "./components/HeaderBar";
import { HeroSection } from "./components/HeroSection";
import { PatientAssistantSection } from "./components/PatientAssistantSection";
import { PatientFlowSimulator } from "./components/PatientFlowSimulator";
import { TestingValidationSection } from "./components/TestingValidationSection";
import {
  HOSPITAL_TIER_PRESETS,
  SimulationParams,
  simulateOpdFlow,
} from "./data/opdStudyData";
import {
  OpdVisitRecord,
  SYNTHETIC_OPD_RECORDS,
  summarizeOpdDataset,
} from "./data/syntheticOpdDataset";

const DEFAULT_DATASET_NAME = "Aarogya Multispeciality OPD Log (Synthetic)";

export default function App() {
  const [params, setParams] = useState<SimulationParams>(
    HOSPITAL_TIER_PRESETS[0].defaults
  );
  const [datasetRecords, setDatasetRecords] = useState<OpdVisitRecord[]>(
    SYNTHETIC_OPD_RECORDS
  );
  const [datasetName, setDatasetName] = useState<string>(DEFAULT_DATASET_NAME);
  const [isCustomDataset, setIsCustomDataset] = useState(false);
  const [chatbotTrigger, setChatbotTrigger] =
    useState<ChatbotTriggerPayload | null>(null);
  const [capturedResponses, setCapturedResponses] = useState<
    Record<string, string>
  >({});

  const simulation = useMemo(() => simulateOpdFlow(params), [params]);
  const datasetSummary = useMemo(
    () => summarizeOpdDataset(datasetRecords, datasetName),
    [datasetRecords, datasetName]
  );

  const scrollTo = (selector: string) => {
    const el = document.querySelector(selector);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <HeaderBar />

      <main className="flex-1">
        <HeroSection
          onJumpToSimulator={() => scrollTo("#patient-flow")}
          onJumpToBottlenecks={() => scrollTo("#bottlenecks")}
        />

        <PatientFlowSimulator
          params={params}
          simulation={simulation}
          onChangeParams={setParams}
          onRunAiWithScenario={() => scrollTo("#ai-advisor")}
        />

        <BottleneckMatrixSection />

        <DatasetAndKnowledgeSection
          records={datasetRecords}
          datasetName={datasetName}
          isCustomDataset={isCustomDataset}
          summary={datasetSummary}
          onUploadDataset={(records, fileName) => {
            setDatasetRecords(records);
            setDatasetName(fileName);
            setIsCustomDataset(true);
          }}
          onResetDataset={() => {
            setDatasetRecords(SYNTHETIC_OPD_RECORDS);
            setDatasetName(DEFAULT_DATASET_NAME);
            setIsCustomDataset(false);
          }}
          onAnalyzeInChatbot={() =>
            setChatbotTrigger({
              id: Date.now(),
              prompt:
                "Analyse the uploaded OPD dataset, identify the biggest waiting-time bottleneck and suggest three administrative improvements.",
              testId: "test-3",
              testLabel: "Test 3: Data Analysis and Management Intelligence",
              freshChat: true,
            })
          }
        />

        <TestingValidationSection
          datasetName={datasetName}
          recordCount={datasetRecords.length}
          capturedResponses={capturedResponses}
          onRunTestInChatbot={(tc, freshChat) =>
            setChatbotTrigger({
              id: Date.now(),
              prompt: tc.question,
              testId: tc.id,
              testLabel: `${tc.code}: ${tc.category}`,
              freshChat,
            })
          }
        />

        <PatientAssistantSection params={params} simulation={simulation} />

        <AiAdvisorSection params={params} simulation={simulation} />
      </main>

      <footer className="bg-white border-t border-slate-200 py-8">
        <div className="max-w-[1280px] mx-auto px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            <span className="font-semibold text-slate-800">
              OPD Flow Study · SmartOPD AI
            </span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>
              Evidence-Based Patient Flow, Bottleneck Analysis &amp; AI Queue Management for Indian Hospitals
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <a href="#overview" className="hover:text-slate-900 transition-colors">
              Overview
            </a>
            <a href="#patient-flow" className="hover:text-slate-900 transition-colors">
              Simulator
            </a>
            <a href="#bottlenecks" className="hover:text-slate-900 transition-colors">
              Bottlenecks
            </a>
            <a href="#dataset-kb" className="hover:text-slate-900 transition-colors">
              Dataset &amp; KB
            </a>
            <a href="#validation-suite" className="hover:text-slate-900 transition-colors">
              Validation Suite
            </a>
            <a href="#patient-assistant" className="hover:text-slate-900 transition-colors">
              Patient Help
            </a>
            <a href="#ai-advisor" className="hover:text-slate-900 transition-colors">
              AI Advisor
            </a>
          </div>
        </div>
      </footer>

      <AiChatbotWidget
        params={params}
        simulation={simulation}
        datasetSummary={datasetSummary}
        externalTrigger={chatbotTrigger}
        onTestResponseCaptured={(testId, responseText) =>
          setCapturedResponses((prev) => ({ ...prev, [testId]: responseText }))
        }
      />
    </div>
  );
}
