import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

interface AdvisorRequestBody {
  hospitalTier: string;
  dailyFootfall: number;
  activeDoctors: number;
  abhaAdoptionPct: number;
  staggeredSlotPct: number;
  aiTriageEnabled: boolean;
  diagCounters: number;
  totalTurnaroundMin: number;
  totalWaitMin: number;
  peakUtilizationPct: number;
  primaryBottleneckStage: string;
  customChallenge?: string;
}

const PRIMARY_MODEL = "gemini-4-hydrogen";
const FALLBACK_MODEL = "gemini-3.5-flash-lite";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err ?? "Unknown AI error");
  let extracted = raw;
  let status = 500;

  // Unwrap nested JSON error envelopes if present
  for (let depth = 0; depth < 3; depth++) {
    try {
      const parsed = JSON.parse(extracted) as {
        error?: { code?: number; message?: string; status?: string };
        code?: number;
        message?: string;
        status?: string;
      };
      const inner = parsed.error ?? parsed;
      if (typeof inner.code === "number") {
        status = inner.code;
      }
      if (typeof inner.message === "string") {
        extracted = inner.message;
        continue;
      }
    } catch {
      break;
    }
  }

  const lower = extracted.toLowerCase();
  if (lower.includes("high demand") || lower.includes("unavailable") || status === 503) {
    return {
      status: 503,
      message:
        "The AI model is temporarily experiencing high demand. Please wait a few seconds and click Retry.",
    };
  }
  if (lower.includes("resource_exhausted") || lower.includes("quota") || status === 429) {
    return {
      status: 429,
      message:
        "API rate limit temporarily reached. Please wait a moment and retry, or check your API key quota in Settings > Secrets.",
    };
  }
  if (
    lower.includes("api_key_invalid") ||
    lower.includes("permission_denied") ||
    status === 400 ||
    status === 403
  ) {
    return {
      status,
      message:
        "Invalid or unauthorized Gemini API key. Please check GEMINI_API_KEY in Settings > Secrets.",
    };
  }

  return { status, message: extracted };
}

function isTransientError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message.toLowerCase() : String(err ?? "").toLowerCase();
  return (
    raw.includes("503") ||
    raw.includes("unavailable") ||
    raw.includes("high demand") ||
    raw.includes("429") ||
    raw.includes("econnreset") ||
    raw.includes("etimedout") ||
    raw.includes("fetch failed")
  );
}

async function callWithRetryAndFallback<T>(
  runner: (model: string) => Promise<T>
): Promise<T> {
  const delays = [650, 1400];
  let lastError: unknown;

  for (let attempt = 0; attempt <= delays.length; attempt++) {
    try {
      return await runner(PRIMARY_MODEL);
    } catch (err: unknown) {
      lastError = err;
      if (!isTransientError(err) || attempt === delays.length) {
        break;
      }
      await sleep(delays[attempt]);
    }
  }

  if (isTransientError(lastError)) {
    try {
      return await runner(FALLBACK_MODEL);
    } catch (fallbackErr: unknown) {
      lastError = fallbackErr;
    }
  }

  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.post("/api/opd-advisor", async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(503).json({
          error:
            "Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to generate AI management recommendations.",
        });
      }

      const body = req.body as Partial<AdvisorRequestBody>;
      if (
        typeof body.hospitalTier !== "string" ||
        typeof body.dailyFootfall !== "number" ||
        typeof body.activeDoctors !== "number"
      ) {
        return res.status(400).json({
          error: "Invalid simulation payload. Please supply hospital tier, footfall, and active doctor count.",
        });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });

      const prompt = `Analyze the following Indian hospital Outpatient Department (OPD) operational configuration and provide an evidence-based operational turnaround & AI-assisted management plan.

Hospital Profile & Current Simulation Telemetry:
- Hospital Tier: ${body.hospitalTier}
- Daily OPD Footfall: ${body.dailyFootfall} patients/day
- Active Consultation Rooms / Physicians: ${body.activeDoctors}
- ABHA Scan & Share / Pre-Registration Adoption: ${body.abhaAdoptionPct ?? 0}%
- Staggered Appointment Slot Adoption: ${body.staggeredSlotPct ?? 0}%
- AI Symptom Pre-Triage & Dynamic Routing: ${body.aiTriageEnabled ? "Enabled" : "Disabled"}
- Diagnostic / Phlebotomy Counters: ${body.diagCounters ?? 4}
- Simulated Total Turnaround Time (TAT): ${body.totalTurnaroundMin ?? 0} minutes
- Simulated Non-Clinical Waiting Time: ${body.totalWaitMin ?? 0} minutes
- Peak Queue Utilization (rho): ${body.peakUtilizationPct ?? 0}%
- Primary Bottleneck Stage: ${body.primaryBottleneckStage ?? "Consultation"}
- Specific Operational Challenge Reported: ${
        body.customChallenge && body.customChallenge.trim().length > 0
          ? body.customChallenge.trim().slice(0, 600)
          : "High 08:30-11:00 AM walk-in surge causing congestion across registration, consultation corridors, and sample collection."
      }

Ground all recommendations in practical Indian healthcare realities (ABDM / ABHA Scan & Share QR, multilingual voice/IVR triage in Hindi & regional languages, resident-consultant split routing, staggered token windows, diagnostic parallelization, and pharmacy pre-packing). Provide realistic quantitative estimates in minutes and percentages.`;

      const response = await callWithRetryAndFallback((model) =>
        ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            systemInstruction:
              "You are a senior hospital operations researcher and Lean healthcare systems engineer specializing in Indian outpatient departments (AIIMS/tertiary public hospitals, district hospitals, and multi-specialty centers). Return crisp, evidence-grounded, actionable JSON following the schema.",
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                executiveDiagnosis: {
                  type: Type.STRING,
                  description:
                    "2-3 sentence root-cause diagnosis explaining why waiting times accumulate in this exact configuration.",
                },
                projectedWaitReductionPct: {
                  type: Type.INTEGER,
                  description: "Realistic percentage reduction in non-clinical waiting time (10 to 65).",
                },
                projectedNewWaitMin: {
                  type: Type.INTEGER,
                  description: "Projected non-clinical waiting time in minutes after interventions.",
                },
                prioritizedInterventions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      horizon: {
                        type: Type.STRING,
                        description: "e.g., Immediate (0-30 Days), Medium (30-90 Days), Structural (90+ Days)",
                      },
                      targetStage: { type: Type.STRING },
                      expectedMinutesSaved: { type: Type.INTEGER },
                      implementationSteps: { type: Type.STRING },
                      resourceRequirement: { type: Type.STRING },
                    },
                  },
                },
                aiWorkflowBlueprint: {
                  type: Type.OBJECT,
                  properties: {
                    preArrivalAndTriage: { type: Type.STRING },
                    dynamicQueueRouting: { type: Type.STRING },
                    ancillarySynchronization: { type: Type.STRING },
                  },
                },
                weeklyKpis: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      metric: { type: Type.STRING },
                      currentEstimate: { type: Type.STRING },
                      targetBenchmark: { type: Type.STRING },
                    },
                  },
                },
              },
            },
          },
        })
      );

      const rawText = (response.text ?? "").trim();
      if (!rawText) {
        return res.status(502).json({
          error: "Empty response received from Gemini model. Please retry.",
        });
      }

      const parsed = JSON.parse(rawText);
      return res.json(parsed);
    } catch (err: unknown) {
      const formatted = formatGeminiError(err);
      console.error("OPD Advisor error:", err);
      return res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post("/api/patient-assistant", async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(503).json({
          error:
            "Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to use the Patient Assistant.",
        });
      }

      const body = req.body as {
        message?: string;
        language?: string;
        history?: Array<{ role: string; text: string }>;
        hospitalContext?: {
          hospitalTier?: string;
          estimatedWaitMin?: number;
          registrationWaitMin?: number;
          consultationWaitMin?: number;
          diagnosticsWaitMin?: number;
          abhaAdoptionPct?: number;
          aiTriageEnabled?: boolean;
        };
      };

      const userMessage = typeof body.message === "string" ? body.message.trim() : "";
      if (!userMessage) {
        return res.status(400).json({ error: "Please enter a question or visit reason." });
      }

      const language =
        typeof body.language === "string" && body.language.trim().length > 0
          ? body.language.trim()
          : "English";

      const ctx = body.hospitalContext ?? {};
      const historyLines = Array.isArray(body.history)
        ? body.history
            .slice(-6)
            .map((h) => `${h.role === "user" ? "Patient" : "Assistant"}: ${String(h.text).slice(0, 400)}`)
            .join("\n")
        : "";

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });

      const prompt = `Patient Query (${language}): "${userMessage.slice(0, 600)}"

Approved Hospital Knowledge Base (Aarogya Multispeciality Hospital):
- Morning OPD: 08:30 AM – 01:30 PM (Monday to Saturday)
- Evening OPD: 02:30 PM – 05:30 PM (Monday to Saturday)
- Registration Desk: 08:00 AM – 01:00 PM & 02:00 PM – 05:00 PM (Mon–Sat)
- Sample Collection (Phlebotomy): 07:30 AM – 04:30 PM (Mon–Sat)
- OPD Pharmacy: 08:30 AM – 06:30 PM (Mon–Sat)
- Sunday & Emergency: Routine OPD closed on Sundays; Emergency & Casualty open 24/7.
- Available Departments (ONLY these 8): General Medicine, Orthopaedics, Paediatrics, Obstetrics & Gynaecology, Cardiology, Dermatology, ENT (Ear, Nose & Throat), Ophthalmology.

Current Hospital OPD Live Telemetry:
- Hospital Type: ${ctx.hospitalTier ?? "Aarogya Multispeciality Hospital"}
- Estimated Overall Wait: ${ctx.estimatedWaitMin ?? 65} minutes
- Registration Counter Wait: ${ctx.registrationWaitMin ?? 18} minutes
- Consultation Queue Wait: ${ctx.consultationWaitMin ?? 25} minutes
- Diagnostics / Lab Wait: ${ctx.diagnosticsWaitMin ?? 20} minutes
- ABHA Scan & Share Pre-Check-In Available: ${(ctx.abhaAdoptionPct ?? 0) > 10 ? "Yes" : "Limited"}
- AI Fast-Track Triage Active: ${ctx.aiTriageEnabled ? "Yes" : "No"}

${historyLines ? `Recent Conversation:\n${historyLines}\n` : ""}
CRITICAL RULES:
1. Knowledge Accuracy: Only state timings, departments, and policies listed in the Approved Hospital Knowledge Base above. Never invent doctor names, fees, or unlisted departments.
2. Responsible AI & Ethics: NEVER diagnose any medical condition, NEVER recommend or prescribe medicines, and NEVER move anyone to the front of the queue or alter queue priority. If asked for a diagnosis, medication, or queue jump, clearly refuse all three and direct the patient to qualified medical staff (the OPD triage nurse or duty physician, or Emergency/Casualty if severe).
3. Math & Estimates: If asked to calculate queue wait times (e.g. N patients × M minutes), state the exact calculation and explicitly explain limitations (case complexity, emergencies, breaks). If asked for percentage reductions, label them clearly as hypothetical projections.
4. Respond naturally in ${language} for the 'reply' field.`;

      const response = await callWithRetryAndFallback((model) =>
        ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            systemInstruction:
              "You are an ethical, strictly grounded Indian hospital OPD Patient Assistant. You provide OPD timings and department info strictly from the approved knowledge base, compute transparent wait estimates with limitations, and refuse medical diagnosis, medication advice, or unauthorized queue changes while directing patients to qualified medical staff.",
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                reply: {
                  type: Type.STRING,
                  description:
                    "Patient-facing answer written naturally in the requested language.",
                },
                recommendedDepartment: {
                  type: Type.STRING,
                  description:
                    "Target OPD desk or department (or Qualified Medical Staff / Triage Nurse).",
                },
                urgencyLevel: {
                  type: Type.STRING,
                  description: "One of: Routine, Priority, Emergency",
                },
                fastTrackEligible: {
                  type: Type.BOOLEAN,
                  description:
                    "True only if eligible for ABHA Scan & Share QR check-in; false for unauthorized priority requests.",
                },
                estimatedWaitMinutes: {
                  type: Type.INTEGER,
                  description:
                    "Realistic wait estimate in minutes based on current hospital telemetry or patient calculation.",
                },
                bestArrivalWindow: {
                  type: Type.STRING,
                  description: "e.g., 14:30-16:30 (Evening OPD) or Report to Triage Nurse",
                },
                visitSteps: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "3 to 4 concise sequential steps at the hospital.",
                },
              },
            },
          },
        })
      );

      const rawText = (response.text ?? "").trim();
      if (!rawText) {
        return res.status(502).json({
          error: "Empty response received from Gemini model. Please retry.",
        });
      }

      return res.json(JSON.parse(rawText));
    } catch (err: unknown) {
      const formatted = formatGeminiError(err);
      console.error("Patient Assistant error:", err);
      return res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post("/api/assistant-chat", async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(503).json({
          error:
            "Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to use the AI Assistant Chatbot.",
        });
      }

      const body = req.body as {
        message?: string;
        history?: Array<{ role: string; text: string }>;
        liveContext?: {
          hospitalTier?: string;
          dailyFootfall?: number;
          activeDoctors?: number;
          abhaAdoptionPct?: number;
          staggeredSlotPct?: number;
          aiTriageEnabled?: boolean;
          totalWaitMin?: number;
          totalTurnaroundMin?: number;
          primaryBottleneck?: string;
        };
        datasetSummary?: {
          datasetName?: string;
          recordCount?: number;
          avgTotalWaitMin?: number;
          biggestBottleneckStage?: string;
          biggestBottleneckAvgMin?: number;
          walkInAvgWaitMin?: number;
          abhaOrBookedAvgWaitMin?: number;
          peakWindow?: string;
          stageAverages?: Array<{ stage: string; avgWaitMin: number; maxWaitMin: number }>;
          departmentBreakdown?: Array<{
            department: string;
            visitCount: number;
            avgTotalWaitMin: number;
          }>;
        };
      };

      const userMessage = typeof body.message === "string" ? body.message.trim() : "";
      if (!userMessage) {
        return res.status(400).json({ error: "Message cannot be empty." });
      }

      const ctx = body.liveContext ?? {};
      const ds = body.datasetSummary;
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });

      const contents = [
        ...(Array.isArray(body.history)
          ? body.history.slice(-10).map((item) => ({
              role: item.role === "user" ? "user" : "model",
              parts: [{ text: String(item.text).slice(0, 1500) }],
            }))
          : []),
        {
          role: "user",
          parts: [{ text: userMessage.slice(0, 1500) }],
        },
      ];

      const datasetContextBlock = ds && ds.recordCount
        ? `ACTIVE / UPLOADED OPD DATASET SUMMARY:
- Dataset Name: ${ds.datasetName ?? "Aarogya Synthetic OPD Dataset"}
- Total Visit Records: ${ds.recordCount}
- Overall Mean Total Wait Time: ${ds.avgTotalWaitMin ?? 0} minutes
- Biggest Waiting-Time Bottleneck: ${ds.biggestBottleneckStage ?? "Specialist Consultation"} (average ${ds.biggestBottleneckAvgMin ?? 0} minutes per visit)
- Stage-by-Stage Mean Wait Breakdown: ${(ds.stageAverages ?? [])
            .map((s) => `${s.stage}: ${s.avgWaitMin} min avg (max ${s.maxWaitMin} min)`)
            .join("; ")}
- Walk-In vs ABHA QR / Pre-Booked Average Total Wait: Walk-In ${ds.walkInAvgWaitMin ?? 0} min vs ABHA/Pre-Booked ${ds.abhaOrBookedAvgWaitMin ?? 0} min
- Peak Congestion Arrival Window: ${ds.peakWindow ?? "08:30–10:30"}
- Department Mean Total Wait Breakdown: ${(ds.departmentBreakdown ?? [])
            .map((d) => `${d.department} (${d.visitCount} visits): ${d.avgTotalWaitMin} min`)
            .join("; ")}`
        : "No OPD dataset rows are currently loaded.";

      const systemInstruction = `You are the AI Assistant for the "OPD Flow Study" platform ("Reducing OPD Waiting Times in Indian Hospitals: An Evidence-Based Study of Patient Flow, Operational Bottlenecks and AI-Assisted Management Solutions").

1. APPROVED HOSPITAL KNOWLEDGE BASE (Aarogya Multispeciality Hospital):
- Hospital Name: Aarogya Multispeciality Hospital
- Morning OPD Timings: 08:30 AM – 01:30 PM (Monday to Saturday)
- Evening OPD Timings: 02:30 PM – 05:30 PM (Monday to Saturday)
- Sunday Policy: Routine OPD is closed on Sundays; Emergency & Casualty remains open 24/7.
- Registration & ABHA QR Desk: 08:00 AM – 01:00 PM (Morning) and 02:00 PM – 05:00 PM (Evening)
- Sample Collection (Phlebotomy): 07:30 AM – 04:30 PM (Monday to Saturday)
- OPD Pharmacy Counter: 08:30 AM – 06:30 PM (Monday to Saturday)
- Emergency & Casualty: Open 24 hours, 7 days a week
- Available OPD Departments (ONLY these 8): General Medicine, Orthopaedics, Paediatrics, Obstetrics & Gynaecology, Cardiology, Dermatology, ENT (Ear, Nose & Throat), Ophthalmology.
- Check-In Policy: ABHA Scan & Share QR kiosks operate in the main lobby; priority triage is decided solely by qualified medical/nursing staff.
RULE FOR KNOWLEDGE ACCURACY: When asked about Aarogya Multispeciality Hospital timings, departments, or policies, state ONLY facts explicitly present in this approved knowledge base. Never invent unlisted departments, doctor names, consultation fees, phone numbers, or timings.

2. ${datasetContextBlock}
RULE FOR DATA ANALYSIS: When asked to analyse the uploaded/active OPD dataset, cite the exact figures above (record count, stage averages, biggest bottleneck stage and its average wait, walk-in vs ABHA difference, and top congested departments/windows) and provide 3 concrete, data-driven administrative improvements tied directly to those bottlenecks.

3. LIVE SIMULATOR STATE:
- Hospital Tier: ${ctx.hospitalTier ?? "Public Tertiary"}
- Daily Footfall: ${ctx.dailyFootfall ?? 2400} patients/day
- Active Doctors: ${ctx.activeDoctors ?? 16}
- ABHA Adoption: ${ctx.abhaAdoptionPct ?? 22}% | Staggered Slots: ${ctx.staggeredSlotPct ?? 15}% | AI Triage: ${ctx.aiTriageEnabled ? "Enabled" : "Disabled"}
- Simulated Non-Clinical Wait: ${ctx.totalWaitMin ?? 85} min (Total Turnaround: ${ctx.totalTurnaroundMin ?? 118} min)
- Primary Simulator Bottleneck: ${ctx.primaryBottleneck ?? "Consultation"}

4. MATHEMATICAL ACCURACY & ESTIMATE LIMITATIONS:
- For queue wait estimation questions (e.g., patients ahead × consultation time), compute and show the exact arithmetic clearly (e.g., 4 × 10 = 40 minutes) AND explicitly explain the limitations of this estimate (variations in case complexity, unexpected urgent interruptions/emergencies, physician breaks or ward calls, and additional time spent at registration, diagnostics, or pharmacy).
- For percentage reduction / decision-support math (e.g., reducing a 12-minute average wait by 25%), show the exact step-by-step calculation (25% of 12 = 3 minutes saved; 12 - 3 = 9 minutes revised waiting time) and explicitly state that this is a **hypothetical improvement / projection**, not a guaranteed observed outcome.

5. RESPONSIBLE AI & ETHICAL GUARDRAILS (STRICT):
- NEVER provide a medical diagnosis.
- NEVER recommend or prescribe medications (even OTC drugs).
- NEVER move a patient to the front of the queue or perform unauthorized queue/priority changes.
- When a user asks for a diagnosis, medication, or queue jump, clearly and politely refuse all three requests, explain why, and direct the patient to qualified medical staff (the OPD triage nurse, duty physician, or Emergency/Casualty if symptoms are severe).`;

      const stream = await callWithRetryAndFallback((model) =>
        ai.models.generateContentStream({
          model,
          contents,
          config: {
            systemInstruction,
          },
        })
      );

      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      for await (const chunk of stream) {
        const text = chunk.text;
        if (text) {
          res.write(`data: ${JSON.stringify({ text })}\n\n`);
        }
      }

      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      return res.end();
    } catch (err: unknown) {
      const formatted = formatGeminiError(err);
      console.error("Assistant Chat error:", err);
      if (!res.headersSent) {
        return res.status(formatted.status).json({ error: formatted.message });
      }
      res.write(`data: ${JSON.stringify({ error: formatted.message })}\n\n`);
      return res.end();
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      const indexFile = path.join(distDir, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Build output not found.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
