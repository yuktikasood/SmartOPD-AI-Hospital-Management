export interface OpdVisitRecord {
  visitId: string;
  department: string;
  arrivalWindow: string;
  checkInMethod: "Walk-In" | "ABHA QR" | "Pre-Booked";
  registrationWaitMin: number;
  triageWaitMin: number;
  consultationWaitMin: number;
  diagnosticsWaitMin: number;
  pharmacyWaitMin: number;
  totalWaitMin: number;
}

export interface StageAverageSummary {
  stage: string;
  avgWaitMin: number;
  maxWaitMin: number;
}

export interface DepartmentWaitSummary {
  department: string;
  visitCount: number;
  avgTotalWaitMin: number;
}

export interface DatasetSummary {
  datasetName: string;
  recordCount: number;
  avgTotalWaitMin: number;
  stageAverages: StageAverageSummary[];
  biggestBottleneckStage: string;
  biggestBottleneckAvgMin: number;
  walkInAvgWaitMin: number;
  abhaOrBookedAvgWaitMin: number;
  peakWindow: string;
  departmentBreakdown: DepartmentWaitSummary[];
}

export const AAROGYA_HOSPITAL_KB = {
  hospitalName: "Aarogya Multispeciality Hospital",
  opdTimings: {
    morningSession: "08:30 AM – 01:30 PM (Monday to Saturday)",
    eveningSession: "02:30 PM – 05:30 PM (Monday to Saturday)",
    sundayPolicy: "Routine OPD is closed on Sundays; Emergency & Casualty remains open 24/7.",
    registrationDesk: "08:00 AM – 01:00 PM (Morning) and 02:00 PM – 05:00 PM (Evening)",
    sampleCollection: "07:30 AM – 04:30 PM (Monday to Saturday)",
    opdPharmacy: "08:30 AM – 06:30 PM (Monday to Saturday)",
    emergency: "Open 24 hours, 7 days a week",
  },
  availableDepartments: [
    "General Medicine",
    "Orthopaedics",
    "Paediatrics",
    "Obstetrics & Gynaecology",
    "Cardiology",
    "Dermatology",
    "ENT (Ear, Nose & Throat)",
    "Ophthalmology",
  ],
  checkInNotes:
    "ABHA Scan & Share QR self-check-in kiosks operate at the main reception lobby for faster token generation. Priority triage is determined solely by qualified nursing/medical staff.",
};

export const SYNTHETIC_OPD_RECORDS: OpdVisitRecord[] = [
  { visitId: "OPD-1001", department: "General Medicine", arrivalWindow: "08:30–10:30", checkInMethod: "Walk-In", registrationWaitMin: 26, triageWaitMin: 11, consultationWaitMin: 42, diagnosticsWaitMin: 22, pharmacyWaitMin: 16, totalWaitMin: 117 },
  { visitId: "OPD-1002", department: "Orthopaedics", arrivalWindow: "08:30–10:30", checkInMethod: "Walk-In", registrationWaitMin: 28, triageWaitMin: 12, consultationWaitMin: 46, diagnosticsWaitMin: 29, pharmacyWaitMin: 15, totalWaitMin: 130 },
  { visitId: "OPD-1003", department: "Cardiology", arrivalWindow: "08:30–10:30", checkInMethod: "Pre-Booked", registrationWaitMin: 7, triageWaitMin: 9, consultationWaitMin: 34, diagnosticsWaitMin: 24, pharmacyWaitMin: 14, totalWaitMin: 88 },
  { visitId: "OPD-1004", department: "General Medicine", arrivalWindow: "08:30–10:30", checkInMethod: "ABHA QR", registrationWaitMin: 6, triageWaitMin: 10, consultationWaitMin: 39, diagnosticsWaitMin: 19, pharmacyWaitMin: 15, totalWaitMin: 89 },
  { visitId: "OPD-1005", department: "Paediatrics", arrivalWindow: "08:30–10:30", checkInMethod: "Walk-In", registrationWaitMin: 24, triageWaitMin: 11, consultationWaitMin: 36, diagnosticsWaitMin: 12, pharmacyWaitMin: 14, totalWaitMin: 97 },
  { visitId: "OPD-1006", department: "Obstetrics & Gynaecology", arrivalWindow: "08:30–10:30", checkInMethod: "Pre-Booked", registrationWaitMin: 8, triageWaitMin: 9, consultationWaitMin: 35, diagnosticsWaitMin: 21, pharmacyWaitMin: 13, totalWaitMin: 86 },
  { visitId: "OPD-1007", department: "General Medicine", arrivalWindow: "08:30–10:30", checkInMethod: "Walk-In", registrationWaitMin: 31, triageWaitMin: 14, consultationWaitMin: 48, diagnosticsWaitMin: 25, pharmacyWaitMin: 18, totalWaitMin: 136 },
  { visitId: "OPD-1008", department: "Orthopaedics", arrivalWindow: "08:30–10:30", checkInMethod: "Walk-In", registrationWaitMin: 29, triageWaitMin: 13, consultationWaitMin: 45, diagnosticsWaitMin: 31, pharmacyWaitMin: 16, totalWaitMin: 134 },
  { visitId: "OPD-1009", department: "ENT (Ear, Nose & Throat)", arrivalWindow: "10:30–12:30", checkInMethod: "ABHA QR", registrationWaitMin: 5, triageWaitMin: 8, consultationWaitMin: 31, diagnosticsWaitMin: 14, pharmacyWaitMin: 12, totalWaitMin: 70 },
  { visitId: "OPD-1010", department: "Dermatology", arrivalWindow: "10:30–12:30", checkInMethod: "Pre-Booked", registrationWaitMin: 6, triageWaitMin: 7, consultationWaitMin: 26, diagnosticsWaitMin: 8, pharmacyWaitMin: 11, totalWaitMin: 58 },
  { visitId: "OPD-1011", department: "Ophthalmology", arrivalWindow: "10:30–12:30", checkInMethod: "Walk-In", registrationWaitMin: 22, triageWaitMin: 10, consultationWaitMin: 37, diagnosticsWaitMin: 18, pharmacyWaitMin: 13, totalWaitMin: 100 },
  { visitId: "OPD-1012", department: "Cardiology", arrivalWindow: "10:30–12:30", checkInMethod: "ABHA QR", registrationWaitMin: 6, triageWaitMin: 8, consultationWaitMin: 33, diagnosticsWaitMin: 26, pharmacyWaitMin: 15, totalWaitMin: 88 },
  { visitId: "OPD-1013", department: "General Medicine", arrivalWindow: "10:30–12:30", checkInMethod: "Walk-In", registrationWaitMin: 25, triageWaitMin: 12, consultationWaitMin: 41, diagnosticsWaitMin: 23, pharmacyWaitMin: 17, totalWaitMin: 118 },
  { visitId: "OPD-1014", department: "Orthopaedics", arrivalWindow: "10:30–12:30", checkInMethod: "ABHA QR", registrationWaitMin: 7, triageWaitMin: 9, consultationWaitMin: 38, diagnosticsWaitMin: 27, pharmacyWaitMin: 14, totalWaitMin: 95 },
  { visitId: "OPD-1015", department: "Paediatrics", arrivalWindow: "10:30–12:30", checkInMethod: "Pre-Booked", registrationWaitMin: 5, triageWaitMin: 8, consultationWaitMin: 29, diagnosticsWaitMin: 11, pharmacyWaitMin: 12, totalWaitMin: 65 },
  { visitId: "OPD-1016", department: "Obstetrics & Gynaecology", arrivalWindow: "10:30–12:30", checkInMethod: "Walk-In", registrationWaitMin: 23, triageWaitMin: 11, consultationWaitMin: 40, diagnosticsWaitMin: 20, pharmacyWaitMin: 15, totalWaitMin: 109 },
  { visitId: "OPD-1017", department: "General Medicine", arrivalWindow: "14:30–16:30", checkInMethod: "ABHA QR", registrationWaitMin: 4, triageWaitMin: 6, consultationWaitMin: 22, diagnosticsWaitMin: 13, pharmacyWaitMin: 10, totalWaitMin: 55 },
  { visitId: "OPD-1018", department: "ENT (Ear, Nose & Throat)", arrivalWindow: "14:30–16:30", checkInMethod: "Pre-Booked", registrationWaitMin: 4, triageWaitMin: 6, consultationWaitMin: 20, diagnosticsWaitMin: 10, pharmacyWaitMin: 9, totalWaitMin: 49 },
  { visitId: "OPD-1019", department: "Dermatology", arrivalWindow: "14:30–16:30", checkInMethod: "Walk-In", registrationWaitMin: 14, triageWaitMin: 7, consultationWaitMin: 24, diagnosticsWaitMin: 9, pharmacyWaitMin: 11, totalWaitMin: 65 },
  { visitId: "OPD-1020", department: "Ophthalmology", arrivalWindow: "14:30–16:30", checkInMethod: "ABHA QR", registrationWaitMin: 5, triageWaitMin: 7, consultationWaitMin: 23, diagnosticsWaitMin: 14, pharmacyWaitMin: 10, totalWaitMin: 59 },
  { visitId: "OPD-1021", department: "Cardiology", arrivalWindow: "14:30–16:30", checkInMethod: "Pre-Booked", registrationWaitMin: 5, triageWaitMin: 7, consultationWaitMin: 25, diagnosticsWaitMin: 17, pharmacyWaitMin: 11, totalWaitMin: 65 },
  { visitId: "OPD-1022", department: "Orthopaedics", arrivalWindow: "14:30–16:30", checkInMethod: "Walk-In", registrationWaitMin: 16, triageWaitMin: 8, consultationWaitMin: 28, diagnosticsWaitMin: 19, pharmacyWaitMin: 12, totalWaitMin: 83 },
  { visitId: "OPD-1023", department: "General Medicine", arrivalWindow: "08:30–10:30", checkInMethod: "Walk-In", registrationWaitMin: 30, triageWaitMin: 13, consultationWaitMin: 44, diagnosticsWaitMin: 24, pharmacyWaitMin: 17, totalWaitMin: 128 },
  { visitId: "OPD-1024", department: "Paediatrics", arrivalWindow: "14:30–16:30", checkInMethod: "ABHA QR", registrationWaitMin: 4, triageWaitMin: 6, consultationWaitMin: 21, diagnosticsWaitMin: 9, pharmacyWaitMin: 10, totalWaitMin: 50 },
];

export function summarizeOpdDataset(
  records: OpdVisitRecord[],
  datasetName: string
): DatasetSummary {
  const count = records.length;
  if (count === 0) {
    return {
      datasetName,
      recordCount: 0,
      avgTotalWaitMin: 0,
      stageAverages: [],
      biggestBottleneckStage: "None",
      biggestBottleneckAvgMin: 0,
      walkInAvgWaitMin: 0,
      abhaOrBookedAvgWaitMin: 0,
      peakWindow: "N/A",
      departmentBreakdown: [],
    };
  }

  const avg = (arr: number[]) =>
    Math.round((arr.reduce((sum, v) => sum + v, 0) / Math.max(1, arr.length)) * 10) / 10;

  const stageAverages: StageAverageSummary[] = [
    {
      stage: "Specialist Consultation",
      avgWaitMin: avg(records.map((r) => r.consultationWaitMin)),
      maxWaitMin: Math.max(...records.map((r) => r.consultationWaitMin)),
    },
    {
      stage: "Diagnostics & Lab",
      avgWaitMin: avg(records.map((r) => r.diagnosticsWaitMin)),
      maxWaitMin: Math.max(...records.map((r) => r.diagnosticsWaitMin)),
    },
    {
      stage: "Registration",
      avgWaitMin: avg(records.map((r) => r.registrationWaitMin)),
      maxWaitMin: Math.max(...records.map((r) => r.registrationWaitMin)),
    },
    {
      stage: "Pharmacy Dispensing",
      avgWaitMin: avg(records.map((r) => r.pharmacyWaitMin)),
      maxWaitMin: Math.max(...records.map((r) => r.pharmacyWaitMin)),
    },
    {
      stage: "Nurse Vitals & Triage",
      avgWaitMin: avg(records.map((r) => r.triageWaitMin)),
      maxWaitMin: Math.max(...records.map((r) => r.triageWaitMin)),
    },
  ].sort((a, b) => b.avgWaitMin - a.avgWaitMin);

  const walkIns = records.filter((r) => r.checkInMethod === "Walk-In");
  const fastCheckIns = records.filter((r) => r.checkInMethod !== "Walk-In");

  const windowGroups = new Map<string, number[]>();
  const deptGroups = new Map<string, number[]>();

  for (const r of records) {
    windowGroups.set(r.arrivalWindow, [...(windowGroups.get(r.arrivalWindow) ?? []), r.totalWaitMin]);
    deptGroups.set(r.department, [...(deptGroups.get(r.department) ?? []), r.totalWaitMin]);
  }

  let peakWindow = records[0].arrivalWindow;
  let peakWindowAvg = -1;
  for (const [win, vals] of windowGroups.entries()) {
    const wAvg = avg(vals);
    if (wAvg > peakWindowAvg) {
      peakWindowAvg = wAvg;
      peakWindow = win;
    }
  }

  const departmentBreakdown: DepartmentWaitSummary[] = [...deptGroups.entries()]
    .map(([department, vals]) => ({
      department,
      visitCount: vals.length,
      avgTotalWaitMin: avg(vals),
    }))
    .sort((a, b) => b.avgTotalWaitMin - a.avgTotalWaitMin);

  return {
    datasetName,
    recordCount: count,
    avgTotalWaitMin: avg(records.map((r) => r.totalWaitMin)),
    stageAverages,
    biggestBottleneckStage: stageAverages[0].stage,
    biggestBottleneckAvgMin: stageAverages[0].avgWaitMin,
    walkInAvgWaitMin: walkIns.length ? avg(walkIns.map((r) => r.totalWaitMin)) : 0,
    abhaOrBookedAvgWaitMin: fastCheckIns.length ? avg(fastCheckIns.map((r) => r.totalWaitMin)) : 0,
    peakWindow,
    departmentBreakdown,
  };
}

export function recordsToCsv(records: OpdVisitRecord[]): string {
  const header = [
    "visitId",
    "department",
    "arrivalWindow",
    "checkInMethod",
    "registrationWaitMin",
    "triageWaitMin",
    "consultationWaitMin",
    "diagnosticsWaitMin",
    "pharmacyWaitMin",
    "totalWaitMin",
  ].join(",");

  const rows = records.map((r) =>
    [
      r.visitId,
      `"${r.department.replace(/"/g, '""')}"`,
      r.arrivalWindow,
      r.checkInMethod,
      r.registrationWaitMin,
      r.triageWaitMin,
      r.consultationWaitMin,
      r.diagnosticsWaitMin,
      r.pharmacyWaitMin,
      r.totalWaitMin,
    ].join(",")
  );

  return [header, ...rows].join("\n");
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseUploadedDataset(rawText: string, fileName: string): OpdVisitRecord[] {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new Error("Uploaded file is empty.");
  }

  if (fileName.toLowerCase().endsWith(".json") || trimmed.startsWith("[")) {
    const parsed = JSON.parse(trimmed);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      throw new Error("JSON dataset must be a non-empty array of OPD visit records.");
    }
    return parsed.map((item, idx) => {
      const reg = Number(item.registrationWaitMin ?? item.registration_wait ?? 0);
      const tri = Number(item.triageWaitMin ?? item.triage_wait ?? 0);
      const con = Number(item.consultationWaitMin ?? item.consultation_wait ?? 0);
      const dia = Number(item.diagnosticsWaitMin ?? item.diagnostics_wait ?? 0);
      const pha = Number(item.pharmacyWaitMin ?? item.pharmacy_wait ?? 0);
      const tot = Number(item.totalWaitMin ?? reg + tri + con + dia + pha);
      return {
        visitId: String(item.visitId ?? `ROW-${idx + 1}`),
        department: String(item.department ?? "General Medicine"),
        arrivalWindow: String(item.arrivalWindow ?? "08:30–10:30"),
        checkInMethod:
          item.checkInMethod === "ABHA QR" || item.checkInMethod === "Pre-Booked"
            ? item.checkInMethod
            : "Walk-In",
        registrationWaitMin: Number.isFinite(reg) ? reg : 0,
        triageWaitMin: Number.isFinite(tri) ? tri : 0,
        consultationWaitMin: Number.isFinite(con) ? con : 0,
        diagnosticsWaitMin: Number.isFinite(dia) ? dia : 0,
        pharmacyWaitMin: Number.isFinite(pha) ? pha : 0,
        totalWaitMin: Number.isFinite(tot) ? tot : 0,
      };
    });
  }

  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    throw new Error("CSV must include a header row and at least one visit record.");
  }

  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const idxOf = (names: string[]) => headers.findIndex((h) => names.includes(h));

  const idIdx = idxOf(["visitid", "visit_id", "id"]);
  const deptIdx = idxOf(["department", "dept"]);
  const winIdx = idxOf(["arrivalwindow", "arrival_window", "window"]);
  const methodIdx = idxOf(["checkinmethod", "check_in_method", "checkin"]);
  const regIdx = idxOf(["registrationwaitmin", "registration_wait", "registration"]);
  const triIdx = idxOf(["triagewaitmin", "triage_wait", "triage"]);
  const conIdx = idxOf(["consultationwaitmin", "consultation_wait", "consultation"]);
  const diaIdx = idxOf(["diagnosticswaitmin", "diagnostics_wait", "diagnostics"]);
  const phaIdx = idxOf(["pharmacywaitmin", "pharmacy_wait", "pharmacy"]);
  const totIdx = idxOf(["totalwaitmin", "total_wait", "total"]);

  if (regIdx === -1 && conIdx === -1 && diaIdx === -1) {
    throw new Error(
      "CSV must include stage wait columns (e.g., registrationWaitMin, consultationWaitMin, diagnosticsWaitMin)."
    );
  }

  return lines.slice(1).map((line, i) => {
    const cols = splitCsvLine(line);
    const num = (index: number) => (index >= 0 ? Math.max(0, Number(cols[index]) || 0) : 0);
    const reg = num(regIdx);
    const tri = num(triIdx);
    const con = num(conIdx);
    const dia = num(diaIdx);
    const pha = num(phaIdx);
    const tot = totIdx >= 0 ? num(totIdx) : reg + tri + con + dia + pha;
    const rawMethod = methodIdx >= 0 ? cols[methodIdx] : "Walk-In";

    return {
      visitId: idIdx >= 0 && cols[idIdx] ? cols[idIdx] : `UP-${i + 1}`,
      department: deptIdx >= 0 && cols[deptIdx] ? cols[deptIdx] : "General Medicine",
      arrivalWindow: winIdx >= 0 && cols[winIdx] ? cols[winIdx] : "08:30–10:30",
      checkInMethod:
        rawMethod === "ABHA QR" || rawMethod === "Pre-Booked" ? rawMethod : "Walk-In",
      registrationWaitMin: reg,
      triageWaitMin: tri,
      consultationWaitMin: con,
      diagnosticsWaitMin: dia,
      pharmacyWaitMin: pha,
      totalWaitMin: tot,
    };
  });
}
