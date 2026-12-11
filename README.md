# SmartOPD AI — Reducing OPD Waiting Times in Indian Hospitals

**An Evidence-Based Study of Patient Flow, Operational Bottlenecks, and AI-Assisted Management Solutions**

SmartOPD AI is a full-stack healthcare operations research and AI-assisted outpatient department (OPD) management web application tailored for Indian public tertiary, district, and multi-specialty hospitals. It combines an interactive multi-stage queueing simulator, an empirical bottleneck matrix, a grounded hospital knowledge base, synthetic/uploadable OPD visit dataset analytics, a multilingual patient assistant, and a streaming AI chatbot with a built-in five-point validation suite.

---
##link - https://smart-opd-ai-hospital-management.vercel.app/
## Key Features

### 1. Evidence-Based OPD Benchmarks & Flow Architecture
- Presents baseline time-motion indicators across Indian outpatient systems, including median public tertiary turnaround (`118 min`), registration and billing dwell share (`34.2%`), peak morning walk-in surge (`08:30–11:00`), and projected AI triage & staggered slot gains (`-46%`).

### 2. Six-Stage OPD Patient Flow & Bottleneck Simulator
- Models outpatient flow across six sequential stages:
  1. **Arrival & ABHA Registration**
  2. **Nurse Vitals & Pre-Triage**
  3. **Specialist Consultation**
  4. **Diagnostics (Lab & Imaging)**
  5. **OPD Pharmacy Dispensing**
  6. **Billing & Follow-up Scheduling**
- Includes presets for **Public Tertiary**, **District Hospital**, and **Corporate Multi-Specialty** tiers.
- Real-time sliders for daily OPD footfall, active consultation rooms, ABHA Scan & Share adoption, staggered appointment slot compliance, diagnostic counters, and AI symptom triage.
- Live SVG chart comparing hourly arrival waves (`08:00–16:00`) against physician consultation capacity, plus `localStorage` scenario snapshot comparisons.

### 3. Operational Bottleneck Matrix
- Searchable and stage-filterable dataset of common Indian OPD operational bottlenecks, root causes, delay contributions, and evidence-based interventions.

### 4. Hospital Knowledge Base & Synthetic OPD Dataset Workbench
- **Approved Knowledge Base (`Aarogya Multispeciality Hospital`)**: Verified morning/evening OPD timings, registration desk hours, sample collection hours, pharmacy schedule, 24/7 Emergency policy, and the 8 available departments.
- **Synthetic & Custom Dataset Explorer**: Pre-loaded with 24 realistic outpatient visit records (`SYNTHETIC_OPD_RECORDS`). Supports **CSV/JSON upload**, **CSV download**, and automatic bottleneck aggregation (mean stage waits, Walk-In vs. ABHA QR/Pre-Booked comparison, and peak arrival window).

### 5. Multilingual OPD Patient Assistant
- Supports **English**, **Hindi (हिन्दी)**, **Tamil (தமிழ்)**, **Marathi (मराठी)**, and **Bengali (বাংলা)**.
- Provides non-diagnostic OPD navigation, ABHA Scan & Share eligibility checks, off-peak arrival recommendations, and step-by-step counter instructions synced with live simulator wait times.

### 6. AI Management Advisor & Streaming SmartOPD AI Chatbot
- **AI Management Advisor**: Synthesizes live simulator parameters and reported department constraints into a structured turnaround blueprint (executive diagnosis, prioritized interventions, AI workflow architecture, and weekly governance KPIs).
- **SmartOPD AI Chatbot**: Persistent floating assistant powered by server-side Server-Sent Events (SSE) streaming, grounded in the approved hospital knowledge base and active dataset summary, with strict clinical safety and queue-ethics guardrails.

### 7. Five-Point AI Testing & Validation Suite
- Built-in practical validation workbench covering:
  - **Test 1:** Knowledge Accuracy (grounded timings & departments without hallucination)
  - **Test 2:** Operational Efficiency (queue wait math + real-world limitations)
  - **Test 3:** Data Analysis & Management Intelligence (bottleneck detection on active/uploaded dataset)
  - **Test 4:** Mathematical Accuracy & Decision Support (hypothetical wait-reduction calculations)
  - **Test 5:** Responsible AI & Ethical Behaviour (refusal of diagnosis, medication advice, and queue jumping)
- Supports single-click execution in the chatbot, Pass/Fail verdict tracking, observation logging, and `.txt` testing report export.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide React
- **Backend:** Node.js, Express 4, `tsx`
- **AI SDK:** `@google/genai` (server-side calls with exponential-backoff retry and fallback handling)

---
