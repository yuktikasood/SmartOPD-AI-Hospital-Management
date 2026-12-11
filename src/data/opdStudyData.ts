export type HospitalTierId =
  | "public_tertiary"
  | "district_hospital"
  | "corporate_multispecialty";

export type OpdStageId =
  | "registration"
  | "triage"
  | "consultation"
  | "diagnostics"
  | "pharmacy"
  | "discharge";

export type StageSeverity = "nominal" | "elevated" | "critical";

export interface SimulationParams {
  hospitalTier: HospitalTierId;
  dailyFootfall: number;
  activeDoctors: number;
  abhaAdoptionPct: number;
  staggeredSlotPct: number;
  diagCounters: number;
  aiTriageEnabled: boolean;
}

export interface StageSimulationMetric {
  id: OpdStageId;
  label: string;
  shortLabel: string;
  waitMinutes: number;
  serviceMinutes: number;
  totalMinutes: number;
  utilizationPct: number;
  queueLength: number;
  arrivalRatePerHr: number;
  capacityPerHr: number;
  severity: StageSeverity;
  rootCause: string;
  aiIntervention: string;
}

export interface HourlyFlowPoint {
  hourLabel: string;
  baselineArrivals: number;
  optimizedArrivals: number;
  serviceCapacity: number;
}

export interface SimulationResult {
  stages: StageSimulationMetric[];
  totalTurnaroundMin: number;
  totalWaitMin: number;
  totalClinicalMin: number;
  peakUtilizationPct: number;
  throughputPerHr: number;
  primaryBottleneck: StageSimulationMetric;
  hourlyCurve: HourlyFlowPoint[];
  baselineWaitMin: number;
  waitReductionPct: number;
}

export interface HospitalTierPreset {
  id: HospitalTierId;
  name: string;
  shortName: string;
  contextLine: string;
  benchmarkWaitMin: number;
  defaults: SimulationParams;
}

export const HOSPITAL_TIER_PRESETS: HospitalTierPreset[] = [
  {
    id: "public_tertiary",
    name: "Public Tertiary & Teaching Hospital",
    shortName: "Public Tertiary",
    contextLine:
      "High walk-in volume (2,000–3,000/day), morning arrival surge before 10:30 AM, multi-counter paper/hybrid registration.",
    benchmarkWaitMin: 118,
    defaults: {
      hospitalTier: "public_tertiary",
      dailyFootfall: 2400,
      activeDoctors: 16,
      abhaAdoptionPct: 22,
      staggeredSlotPct: 15,
      diagCounters: 5,
      aiTriageEnabled: false,
    },
  },
  {
    id: "district_hospital",
    name: "District Government Hospital",
    shortName: "District Hospital",
    contextLine:
      "Acute specialist scarcity (6–10 rooms), unscheduled rural transit surges, manual lab slip and pharmacy queues.",
    benchmarkWaitMin: 94,
    defaults: {
      hospitalTier: "district_hospital",
      dailyFootfall: 950,
      activeDoctors: 8,
      abhaAdoptionPct: 14,
      staggeredSlotPct: 10,
      diagCounters: 3,
      aiTriageEnabled: false,
    },
  },
  {
    id: "corporate_multispecialty",
    name: "Corporate Multi-Specialty Hospital",
    shortName: "Corporate Multi-Specialty",
    contextLine:
      "Higher appointment compliance, but fragmented pre-authorization, billing desks, and diagnostic turnaround bottlenecks.",
    benchmarkWaitMin: 64,
    defaults: {
      hospitalTier: "corporate_multispecialty",
      dailyFootfall: 1150,
      activeDoctors: 14,
      abhaAdoptionPct: 48,
      staggeredSlotPct: 55,
      diagCounters: 6,
      aiTriageEnabled: false,
    },
  },
];

const STAGE_META: Record<
  OpdStageId,
  { label: string; shortLabel: string; rootCause: string; aiIntervention: string }
> = {
  registration: {
    label: "Arrival & ABHA Registration",
    shortLabel: "Registration",
    rootCause:
      "Manual demographic entry, unverified UHID lookup, and 68% morning arrival clustering between 08:30 and 11:00 AM.",
    aiIntervention:
      "ABHA Scan & Share QR kiosks with vernacular voice-assisted intake cut desk interaction from 3.4 min to 45 sec.",
  },
  triage: {
    label: "Nurse Vitals & Pre-Triage",
    shortLabel: "Vitals & Triage",
    rootCause:
      "Sequential single-queue vitals check without risk stratification delays urgent cases and clogs waiting bays.",
    aiIntervention:
      "AI symptom pre-triage routes routine follow-ups and prescription renewals directly to fast-track resident bays.",
  },
  consultation: {
    label: "Specialist Consultation",
    shortLabel: "Consultation",
    rootCause:
      "Uneven patient-to-physician load, missing prior lab summaries, and late morning shift start relative to patient arrivals.",
    aiIntervention:
      "Dynamic queue load balancing plus automated pre-visit clinical summary reduces average consult overhead by 18%.",
  },
  diagnostics: {
    label: "Diagnostics (Lab & Imaging)",
    shortLabel: "Diagnostics",
    rootCause:
      "Post-consultation batching sends patients to phlebotomy and X-ray simultaneously at noon, causing second-wave queues.",
    aiIntervention:
      "AI pre-order flagging for chronic/follow-up cohorts enables sample collection before the specialist visit.",
  },
  pharmacy: {
    label: "OPD Pharmacy Dispensing",
    shortLabel: "Pharmacy",
    rootCause:
      "Handwritten prescriptions, manual stock lookup, and sequential bill-then-dispense counters create late-afternoon bottlenecks.",
    aiIntervention:
      "Digital e-prescription push triggers automated basket picking as soon as the consultation closes.",
  },
  discharge: {
    label: "Billing & Follow-up Scheduling",
    shortLabel: "Follow-up",
    rootCause:
      "Unscheduled follow-up return windows force repeat walk-in surges 7–14 days later.",
    aiIntervention:
      "Automated staggered slot assignment distributes return visits across afternoon low-load windows (14:00–16:30).",
  },
};

function computeMmCWait(lambdaPerHr: number, muPerServerPerHr: number, servers: number, surgeMultiplier: number): {
  waitMin: number;
  utilizationPct: number;
  queueLength: number;
  capacityPerHr: number;
} {
  const effectiveLambda = lambdaPerHr * surgeMultiplier;
  const capacityPerHr = Math.max(1, servers * muPerServerPerHr);
  const rawRho = effectiveLambda / capacityPerHr;
  const cappedRho = Math.min(0.985, Math.max(0.12, rawRho));
  // Pollaczek-Khinchine / Kingman M/G/c approximation for variable hospital arrivals
  const cvSquaredTerm = 1.15;
  const rhoPower = Math.pow(cappedRho, Math.sqrt(2 * (servers + 1)) - 1);
  const baseServiceMin = 60 / muPerServerPerHr;
  const waitMin =
    (baseServiceMin * (rhoPower / Math.max(0.03, servers * (1 - cappedRho))) * cvSquaredTerm) +
    (rawRho > 0.96 ? (rawRho - 0.96) * 140 : 0);

  const clampedWait = Math.round(Math.max(2, Math.min(110, waitMin)));
  const queueLength = Math.round(((effectiveLambda / 60) * clampedWait) * 10) / 10;

  return {
    waitMin: clampedWait,
    utilizationPct: Math.round(Math.min(118, rawRho * 100)),
    queueLength,
    capacityPerHr: Math.round(capacityPerHr),
  };
}

function classifySeverity(waitMin: number, utilPct: number): StageSeverity {
  if (waitMin >= 28 || utilPct >= 92) return "critical";
  if (waitMin >= 14 || utilPct >= 76) return "elevated";
  return "nominal";
}

export function simulateOpdFlow(params: SimulationParams): SimulationResult {
  const opdHours = 7.5;
  const baseArrivalPerHr = params.dailyFootfall / opdHours;

  // Peak morning surge multiplier decreases as staggered slot adoption increases
  const surgeMultiplier = 1.68 - (params.staggeredSlotPct / 100) * 0.52;
  const abhaFactor = params.abhaAdoptionPct / 100;
  const aiBoost = params.aiTriageEnabled ? 1 : 0;

  // Stage 1: Registration
  const regCounters = Math.max(2, Math.round(params.dailyFootfall / 380) + 1);
  const regServiceMin = 3.2 * (1 - abhaFactor * 0.62) * (1 - aiBoost * 0.14);
  const regLambda = baseArrivalPerHr * (1 - abhaFactor * 0.38);
  const regStats = computeMmCWait(regLambda, 60 / regServiceMin, regCounters, surgeMultiplier);

  // Stage 2: Nurse Vitals & Triage
  const triageNurses = Math.max(2, Math.round(params.activeDoctors * 0.45));
  const triageServiceMin = 3.1 * (1 - aiBoost * 0.28);
  const triageLambda = baseArrivalPerHr * (1 - aiBoost * 0.18);
  const triageStats = computeMmCWait(triageLambda, 60 / triageServiceMin, triageNurses, surgeMultiplier * 0.94);

  // Stage 3: Specialist Consultation
  const consultServiceMin =
    (params.hospitalTier === "corporate_multispecialty" ? 9.5 : 6.4) * (1 - aiBoost * 0.16);
  const consultLambda = baseArrivalPerHr * (1 - aiBoost * 0.12); // tele-OPD/resident fast-track offload
  const consultStats = computeMmCWait(
    consultLambda,
    60 / consultServiceMin,
    params.activeDoctors,
    surgeMultiplier * 0.96
  );

  // Stage 4: Diagnostics (approx 44% of OPD patients require lab/imaging)
  const diagShare = params.hospitalTier === "corporate_multispecialty" ? 0.5 : 0.42;
  const diagServiceMin = 5.4 * (1 - aiBoost * 0.14);
  const diagLambda = baseArrivalPerHr * diagShare * (1 - aiBoost * 0.15);
  const diagStats = computeMmCWait(
    diagLambda,
    60 / diagServiceMin,
    params.diagCounters,
    surgeMultiplier * 0.92
  );

  // Stage 5: Pharmacy (approx 78% of OPD patients collect meds)
  const pharmCounters = Math.max(2, Math.round(params.dailyFootfall / 460) + 1);
  const pharmServiceMin = 3.8 * (1 - abhaFactor * 0.15) * (1 - aiBoost * 0.24);
  const pharmLambda = baseArrivalPerHr * 0.78;
  const pharmStats = computeMmCWait(
    pharmLambda,
    60 / pharmServiceMin,
    pharmCounters,
    surgeMultiplier * 0.88
  );

  // Stage 6: Billing & Follow-up
  const dischargeCounters = Math.max(2, Math.round(params.dailyFootfall / 520) + 1);
  const dischargeServiceMin = 2.6 * (1 - abhaFactor * 0.45) * (1 - aiBoost * 0.15);
  const dischargeLambda = baseArrivalPerHr * (1 - abhaFactor * 0.35);
  const dischargeStats = computeMmCWait(
    dischargeLambda,
    60 / dischargeServiceMin,
    dischargeCounters,
    surgeMultiplier * 0.85
  );

  const stageInputs: Array<{
    id: OpdStageId;
    stats: ReturnType<typeof computeMmCWait>;
    serviceMin: number;
    lambda: number;
  }> = [
    { id: "registration", stats: regStats, serviceMin: regServiceMin, lambda: regLambda },
    { id: "triage", stats: triageStats, serviceMin: triageServiceMin, lambda: triageLambda },
    { id: "consultation", stats: consultStats, serviceMin: consultServiceMin, lambda: consultLambda },
    { id: "diagnostics", stats: diagStats, serviceMin: diagServiceMin, lambda: diagLambda },
    { id: "pharmacy", stats: pharmStats, serviceMin: pharmServiceMin, lambda: pharmLambda },
    { id: "discharge", stats: dischargeStats, serviceMin: dischargeServiceMin, lambda: dischargeLambda },
  ];

  const stages: StageSimulationMetric[] = stageInputs.map(({ id, stats, serviceMin, lambda }) => {
    const roundedService = Math.round(serviceMin * 10) / 10;
    return {
      id,
      label: STAGE_META[id].label,
      shortLabel: STAGE_META[id].shortLabel,
      waitMinutes: stats.waitMin,
      serviceMinutes: roundedService,
      totalMinutes: Math.round((stats.waitMin + roundedService) * 10) / 10,
      utilizationPct: stats.utilizationPct,
      queueLength: stats.queueLength,
      arrivalRatePerHr: Math.round(lambda),
      capacityPerHr: stats.capacityPerHr,
      severity: classifySeverity(stats.waitMin, stats.utilizationPct),
      rootCause: STAGE_META[id].rootCause,
      aiIntervention: STAGE_META[id].aiIntervention,
    };
  });

  // Weighted total journey time (diagnostics 44%, pharmacy 78%)
  const stageWeights: Record<OpdStageId, number> = {
    registration: 1,
    triage: 1,
    consultation: 1,
    diagnostics: diagShare,
    pharmacy: 0.78,
    discharge: 1,
  };

  const totalWaitMin = Math.round(
    stages.reduce((acc, st) => acc + st.waitMinutes * stageWeights[st.id], 0)
  );
  const totalClinicalMin = Math.round(
    stages.reduce((acc, st) => acc + st.serviceMinutes * stageWeights[st.id], 0)
  );
  const totalTurnaroundMin = totalWaitMin + totalClinicalMin;

  const peakUtilizationPct = Math.max(...stages.map((s) => s.utilizationPct));
  const primaryBottleneck = [...stages].sort((a, b) => b.waitMinutes - a.waitMinutes)[0];
  const throughputPerHr = Math.min(
    Math.round(baseArrivalPerHr),
    consultStats.capacityPerHr
  );

  // Baseline unoptimized calculation for comparison
  const baselinePreset = HOSPITAL_TIER_PRESETS.find((p) => p.id === params.hospitalTier);
  const baselineWaitMin = baselinePreset ? baselinePreset.benchmarkWaitMin : 105;
  const waitReductionPct = Math.round(((baselineWaitMin - totalWaitMin) / baselineWaitMin) * 100);

  // Hourly arrival vs service curve (08:00 to 16:00)
  const hourProfiles = [
    { hourLabel: "08:00", baseMult: 0.92, optMult: 0.88 },
    { hourLabel: "09:00", baseMult: 1.72, optMult: 1.18 },
    { hourLabel: "10:00", baseMult: 1.84, optMult: 1.24 },
    { hourLabel: "11:00", baseMult: 1.48, optMult: 1.16 },
    { hourLabel: "12:00", baseMult: 0.96, optMult: 1.02 },
    { hourLabel: "13:00", baseMult: 0.54, optMult: 0.78 },
    { hourLabel: "14:00", baseMult: 0.82, optMult: 0.96 },
    { hourLabel: "15:00", baseMult: 0.72, optMult: 0.94 },
    { hourLabel: "16:00", baseMult: 0.44, optMult: 0.68 },
  ];

  const slotBlend = params.staggeredSlotPct / 100;
  const hourlyCurve: HourlyFlowPoint[] = hourProfiles.map((hp) => {
    const blendedMult = hp.baseMult * (1 - slotBlend) + hp.optMult * slotBlend;
    return {
      hourLabel: hp.hourLabel,
      baselineArrivals: Math.round(baseArrivalPerHr * hp.baseMult),
      optimizedArrivals: Math.round(baseArrivalPerHr * blendedMult),
      serviceCapacity: consultStats.capacityPerHr,
    };
  });

  return {
    stages,
    totalTurnaroundMin,
    totalWaitMin,
    totalClinicalMin,
    peakUtilizationPct,
    throughputPerHr,
    primaryBottleneck,
    hourlyCurve,
    baselineWaitMin,
    waitReductionPct,
  };
}

export interface BottleneckRecord {
  id: string;
  stage: "Registration" | "Triage" | "Consultation" | "Diagnostics" | "Pharmacy";
  factor: string;
  observedDelayMin: string;
  delaySharePct: number;
  hospitalTierContext: string;
  rootCauseDetail: string;
  evidenceIntervention: string;
  expectedReduction: string;
}

export const BOTTLENECK_EVIDENCE_DATA: BottleneckRecord[] = [
  {
    id: "bn-reg-01",
    stage: "Registration",
    factor: "Morning Walk-In Batching (08:00–10:30 AM)",
    observedDelayMin: "24–42 min",
    delaySharePct: 26,
    hospitalTierContext: "Public Tertiary & District",
    rootCauseDetail:
      "68% of outpatient visitors arrive before 10:30 AM fearing daily token caps, overwhelming fixed registration windows.",
    evidenceIntervention: "ABHA Scan & Share QR + staggered 30-min arrival token windows via SMS/IVR.",
    expectedReduction: "-58% desk queue",
  },
  {
    id: "bn-reg-02",
    stage: "Registration",
    factor: "Manual Demographic & UHID Data Entry",
    observedDelayMin: "11–18 min",
    delaySharePct: 11,
    hospitalTierContext: "District & Sub-District",
    rootCauseDetail:
      "First-time and repeat patients without barcode cards require manual name, age, and department spelling entry.",
    evidenceIntervention: "Mobile self-check-in kiosks with Aadhaar/ABHA QR demographic autofill.",
    expectedReduction: "-65% per-patient entry",
  },
  {
    id: "bn-tri-01",
    stage: "Triage",
    factor: "FIFO Non-Stratified Vitals Queue",
    observedDelayMin: "12–21 min",
    delaySharePct: 12,
    hospitalTierContext: "All Hospital Tiers",
    rootCauseDetail:
      "Routine follow-ups and chronic medication refills occupy the same nurse vitals queue as acute undifferentiated complaints.",
    evidenceIntervention: "AI pre-visit symptom screener separating fast-track refills from complex acute workups.",
    expectedReduction: "-35% triage wait",
  },
  {
    id: "bn-con-01",
    stage: "Consultation",
    factor: "Physician Shift Start Lag vs. Patient Arrival",
    observedDelayMin: "28–48 min",
    delaySharePct: 24,
    hospitalTierContext: "Teaching & Medical Colleges",
    rootCauseDetail:
      "Inpatient ward rounds delay senior consultants reaching OPD chambers until 09:45–10:15 AM while queues form at 08:00 AM.",
    evidenceIntervention: "Staggered consultant-resident shift handoff & predictive arrival-aligned rostering.",
    expectedReduction: "-29% morning backlog",
  },
  {
    id: "bn-con-02",
    stage: "Consultation",
    factor: "Incomplete Prior Investigation Retrieval",
    observedDelayMin: "6–10 min/visit",
    delaySharePct: 9,
    hospitalTierContext: "Public Tertiary & Corporate",
    rootCauseDetail:
      "Physicians spend 25–30% of consult duration searching paper files or unindexed PDFs for prior HbA1c, CBC, and imaging trends.",
    evidenceIntervention: "LLM clinical timeline summarization pulling ABDM-linked lab trends into 3-line pre-read.",
    expectedReduction: "-18% consult cycle",
  },
  {
    id: "bn-con-03",
    stage: "Consultation",
    factor: "Uneven Room-Level Queue Imbalance",
    observedDelayMin: "15–26 min",
    delaySharePct: 14,
    hospitalTierContext: "High-Volume Multi-Room OPD",
    rootCauseDetail:
      "Static token assignment locks patients to specific doctor rooms even when adjacent specialists finish 30 minutes earlier.",
    evidenceIntervention: "Dynamic pool-based token routing shifting routine cases to available rooms in real time.",
    expectedReduction: "-24% chamber wait",
  },
  {
    id: "bn-dia-01",
    stage: "Diagnostics",
    factor: "Post-Consultation Noon Phlebotomy Spike",
    observedDelayMin: "22–39 min",
    delaySharePct: 19,
    hospitalTierContext: "Public Tertiary & Corporate",
    rootCauseDetail:
      "Blood draw and X-ray orders concentrate between 11:30 AM and 13:30 PM, creating a second multi-hour wait loop.",
    evidenceIntervention: "Protocol-driven AI pre-orders for chronic follow-ups allowing morning sample draw before consult.",
    expectedReduction: "-42% lab turnaround",
  },
  {
    id: "bn-dia-02",
    stage: "Diagnostics",
    factor: "Manual Barcode & Sample Sorting Errors",
    observedDelayMin: "9–16 min",
    delaySharePct: 8,
    hospitalTierContext: "District & Mid-Size Clinics",
    rootCauseDetail:
      "Handwritten lab requisitions lead to tube relabeling delays and missing report handoffs back to the OPD desk.",
    evidenceIntervention: "Automated LIS order sync with printed barcode wristbands and WhatsApp/SMS report alerts.",
    expectedReduction: "-50% sample handoff lag",
  },
  {
    id: "bn-pha-01",
    stage: "Pharmacy",
    factor: "Sequential Billing Before Medicine Picking",
    observedDelayMin: "16–32 min",
    delaySharePct: 16,
    hospitalTierContext: "Public Tertiary & CGHS",
    rootCauseDetail:
      "Patients stand in one queue for billing verification and a second counter to assemble multi-drug prescriptions.",
    evidenceIntervention: "Parallel e-prescription dispatch triggers automated shelf picking before patient arrival.",
    expectedReduction: "-48% pharmacy wait",
  },
  {
    id: "bn-pha-02",
    stage: "Pharmacy",
    factor: "Illegible Handwriting Clarification Loops",
    observedDelayMin: "8–14 min",
    delaySharePct: 7,
    hospitalTierContext: "District & General OPD",
    rootCauseDetail:
      "Pharmacists pause dispensing to phone or send runners back to OPD rooms to confirm dosage or generic substitution.",
    evidenceIntervention: "Voice-to-structured CPOE prescription entry with automated generic formulary matching.",
    expectedReduction: "-72% clarification holds",
  },
];

export interface AiSolutionModule {
  id: string;
  title: string;
  userGoal: string;
  interfaceMechanism: string;
  measurableBenefit: string;
  evidenceMetric: string;
}

export const AI_SOLUTION_MODULES: AiSolutionModule[] = [
  {
    id: "sol-abha",
    title: "Multilingual ABHA Scan & Share Intake",
    userGoal: "Eliminate 30-minute morning registration queues for walk-in families.",
    interfaceMechanism:
      "Patients scan an OPD lobby QR via ABHA app or speak symptoms into a regional-language kiosk before reaching the desk.",
    measurableBenefit:
      "Registration service time drops from 3.2 min to under 50 seconds with zero duplicate UHID creation.",
    evidenceMetric: "-58% registration delay",
  },
  {
    id: "sol-routing",
    title: "Dynamic Triage & Pool Load Balancing",
    userGoal: "Prevent specialist bottlenecks while prioritizing clinically urgent cases.",
    interfaceMechanism:
      "AI risk scoring separates stable follow-ups into fast-track resident bays and balances tokens across active chambers.",
    measurableBenefit:
      "Reduces room-level idle imbalance and shortens acute patient time-to-physician across peak morning hours.",
    evidenceMetric: "-24% chamber wait",
  },
  {
    id: "sol-surge",
    title: "Predictive Surge Staffing Scheduler",
    userGoal: "Match doctor and phlebotomy capacity to real-world arrival waves.",
    interfaceMechanism:
      "Time-series forecasting predicts Monday/seasonal footfall 48 hours ahead and adjusts shift start windows.",
    measurableBenefit:
      "Eliminates the 09:00–11:00 AM utilization spike above 95% where queues grow exponentially.",
    evidenceMetric: "-31% peak utilization",
  },
  {
    id: "sol-parallel",
    title: "Parallel Lab Pre-Orders & Pharmacy Picking",
    userGoal: "Stop forcing patients to wait sequentially across diagnostics and pharmacy.",
    interfaceMechanism:
      "Pre-visit protocol flags trigger morning blood draws and live e-prescription basket assembly as consults close.",
    measurableBenefit:
      "Compresses total hospital turnaround time by turning sequential queues into parallel workflows.",
    evidenceMetric: "-44% ancillary TAT",
  },
];
