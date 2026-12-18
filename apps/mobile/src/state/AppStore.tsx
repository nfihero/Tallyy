import {
  calculateJobTotals,
  type EvidenceItem,
  type JobConfig,
  type JobTotals,
  type LineItem,
  type Payment,
  type TaxMode
} from "@tally/ledger";
import React, { createContext, useContext, useMemo, useState } from "react";
import { readLocalFlag, writeLocalFlag } from "../db/session";

export type PlanTier = "trial" | "pro" | "free";

export interface BusinessProfile {
  businessName: string;
  phone: string;
  trade: string;
  customTrade: string;
  hourlyDollars: number;
  licenses: string[];
  venmo: string;
  zelle: string;
  cashApp: string;
  /** Optional user-authored thank-you note on Pro bills (never default warranty language) */
  footerNote: string;
  defaultTaxMode: TaxMode;
  defaultTaxRateBps: number;
}

export interface JobRecord {
  config: JobConfig;
  statusNote: string;
  evidence: EvidenceItem[];
  lineItems: LineItem[];
  payments: Payment[];
}

export interface ClientSummary {
  id: string;
  name: string;
  phone: string;
  address: string;
  jobCount: number;
  lifetimeBilledCents: number;
  activeJobId?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "agent";
  mediaTag?: string;
  text: string;
  actionSummary?: string;
}

interface AppStoreValue {
  isAuthenticated: boolean;
  planTier: PlanTier;
  isProActive: boolean;
  trialDaysLeft: number;
  profile: BusinessProfile;
  jobs: JobRecord[];
  clients: ClientSummary[];
  chatByJobId: Record<string, ChatMessage[]>;
  signIn: (provider: string, emailOrPhone?: string) => void;
  completeOnboarding: () => void;
  signOut: () => void;
  deleteAccount: () => void;
  setPlanTier: (tier: PlanTier) => void;
  updateProfile: (patch: Partial<BusinessProfile>) => void;
  setHourlyRate: (dollars: number) => void;
  addLicense: (raw: string) => void;
  removeLicense: (index: number) => void;
  createJob: (input: {
    title: string;
    clientName: string;
    clientPhone?: string;
    clientAddress?: string;
  }) => string;
  upsertLineItem: (
    jobId: string,
    item: {
      id?: string;
      section: LineItem["section"];
      description: string;
      quantity: number;
      unit: LineItem["unit"];
      costCents: number;
      taxable: boolean;
    }
  ) => void;
  deleteLineItem: (jobId: string, lineItemId: string) => void;
  recordPayment: (
    jobId: string,
    input: {
      amountCents: number;
      method: Payment["method"];
      paymentType: Payment["paymentType"];
      note?: string;
    }
  ) => void;
  getJobTotals: (jobId: string) => JobTotals | null;
  monthlyMetrics: {
    billedCents: number;
    materialsCostCents: number;
    netTakeHomeCents: number;
    marginPct: number;
  };
  setReceiptMarkup: (jobId: string, evidenceId: string, markupPct: number) => void;
  setReceiptTransparentProof: (jobId: string, evidenceId: string, transparentProof: boolean) => void;
  toggleLineItemExcluded: (jobId: string, lineItemId: string) => void;
  addLaborEntry: (jobId: string, description: string, hours: number, rateCents?: number) => void;
  addMaterialEntry: (jobId: string, description: string, costCents: number) => void;
  sendAgentMessage: (jobId: string, text: string, mediaTag?: string) => void;
}

const MILLER_JOB_ID = "11111111-1111-4111-8111-111111111111";
const JOHNSON_JOB_ID = "11111111-1111-4111-8111-222222222222";
const PATEL_JOB_ID = "11111111-1111-4111-8111-333333333333";
const HD_EVIDENCE_ID = "22222222-2222-4222-8222-111111111111";

const INITIAL_PROFILE: BusinessProfile = {
  businessName: "Mike's Craft & Repair",
  phone: "(415) 555-0194",
  trade: "Handyman",
  customTrade: "",
  hourlyDollars: 55,
  licenses: ["CA-904812"],
  venmo: "@mikescraft",
  zelle: "mike@craftrepair.com",
  cashApp: "$mikescraft",
  footerNote: "Thank you for your business!",
  defaultTaxMode: "materials_only",
  defaultTaxRateBps: 825
};

const INITIAL_JOBS: JobRecord[] = [
  {
    config: {
      id: MILLER_JOB_ID,
      lensType: "job_materials",
      title: "Miller Deck Repair",
      clientName: "Sarah Miller",
      status: "draft",
      taxRateBps: 825,
      taxMode: "materials_only",
      discountCents: 0
    },
    statusNote: "1 AI check",
    evidence: [
      {
        id: HD_EVIDENCE_ID,
        jobId: MILLER_JOB_ID,
        type: "receipt_photo",
        storageKey: "receipts/hd-4092.jpg",
        localUri: null,
        status: "ready",
        vendor: "The Home Depot #4092",
        evidenceDate: "2026-11-20",
        printedSubtotalCents: 12450,
        printedTaxCents: 1027,
        printedTotalCents: 13477,
        pricingMode: "transparent_fee",
        markupPct: 15,
        privacyLocked: false
      }
    ],
    lineItems: [
      {
        id: "33333333-3333-4333-8333-111111111111",
        jobId: MILLER_JOB_ID,
        evidenceId: null,
        section: "labor",
        description: "Deck joist replacement & ledger flashing",
        rawDescription: null,
        itemDate: "2026-11-20",
        quantity: 4,
        unit: "hr",
        costCents: 5500,
        markupPct: 0,
        overrideUnitCents: null,
        taxable: true,
        excluded: false,
        showProofToClient: true,
        confidenceScore: 1,
        bboxNorm: null,
        sortOrder: 0
      },
      {
        id: "33333333-3333-4333-8333-222222222222",
        jobId: MILLER_JOB_ID,
        evidenceId: HD_EVIDENCE_ID,
        section: "materials",
        description: "Simpson Hurricane Tie Brackets (10-Pack)",
        rawDescription: "SIMP H2.5A HURR TIE 10PK",
        itemDate: "2026-11-20",
        quantity: 2,
        unit: "ea",
        costCents: 2499,
        markupPct: 15,
        overrideUnitCents: null,
        taxable: true,
        excluded: false,
        showProofToClient: true,
        confidenceScore: 0.98,
        bboxNorm: null,
        sortOrder: 1
      },
      {
        id: "33333333-3333-4333-8333-333333333333",
        jobId: MILLER_JOB_ID,
        evidenceId: HD_EVIDENCE_ID,
        section: "materials",
        description: "2x8x12 Pressure-Treated Pine Joist",
        rawDescription: "2X8-12FT PT #2 PRIME",
        itemDate: "2026-11-20",
        quantity: 2,
        unit: "ea",
        costCents: 1977,
        markupPct: 15,
        overrideUnitCents: null,
        taxable: true,
        excluded: false,
        showProofToClient: true,
        confidenceScore: 0.95,
        bboxNorm: null,
        sortOrder: 2
      },
      {
        id: "33333333-3333-4333-8333-444444444444",
        jobId: MILLER_JOB_ID,
        evidenceId: HD_EVIDENCE_ID,
        section: "materials",
        description: "3-Inch Exterior Structural Screws (Box)",
        rawDescription: "GRK R4 #9X3-1/8 100CT",
        itemDate: "2026-11-20",
        quantity: 1,
        unit: "ea",
        costCents: 3498,
        markupPct: 15,
        overrideUnitCents: null,
        taxable: true,
        excluded: false,
        showProofToClient: true,
        confidenceScore: 0.72,
        bboxNorm: null,
        sortOrder: 3
      },
      {
        id: "33333333-3333-4333-8333-555555555555",
        jobId: MILLER_JOB_ID,
        evidenceId: HD_EVIDENCE_ID,
        section: "materials",
        description: "Gatorade Frost 28oz (Personal)",
        rawDescription: "GATORADE 28OZ",
        itemDate: "2026-11-20",
        quantity: 1,
        unit: "ea",
        costCents: 349,
        markupPct: 0,
        overrideUnitCents: null,
        taxable: true,
        excluded: true,
        showProofToClient: false,
        confidenceScore: 0.99,
        bboxNorm: null,
        sortOrder: 4
      }
    ],
    payments: [
      {
        id: "66666666-6666-4666-8666-111111111111",
        jobId: MILLER_JOB_ID,
        amountCents: 15000,
        paymentType: "deposit",
        method: "zelle",
        paidAt: "2026-11-19T15:00:00Z",
        note: "Materials deposit"
      }
    ]
  },
  {
    config: {
      id: JOHNSON_JOB_ID,
      lensType: "job_materials",
      title: "Johnson Water Heater",
      clientName: "David Johnson",
      status: "sent",
      taxRateBps: 825,
      taxMode: "materials_only",
      discountCents: 0
    },
    statusNote: "Viewed 14m ago",
    evidence: [],
    lineItems: [
      {
        id: "44444444-4444-4444-8444-111111111111",
        jobId: JOHNSON_JOB_ID,
        evidenceId: null,
        section: "labor",
        description: "Water heater flush, anode rod & valve install",
        rawDescription: null,
        itemDate: "2026-11-18",
        quantity: 4,
        unit: "hr",
        costCents: 11000,
        markupPct: 0,
        overrideUnitCents: null,
        taxable: false,
        excluded: false,
        showProofToClient: false,
        confidenceScore: 1,
        bboxNorm: null,
        sortOrder: 0
      },
      {
        id: "44444444-4444-4444-8444-222222222222",
        jobId: JOHNSON_JOB_ID,
        evidenceId: null,
        section: "materials",
        description: "Brass Ball Valve & Braided Supply Lines",
        rawDescription: null,
        itemDate: "2026-11-18",
        quantity: 1,
        unit: "flat",
        costCents: 18000,
        markupPct: 0,
        overrideUnitCents: null,
        taxable: false,
        excluded: false,
        showProofToClient: false,
        confidenceScore: 1,
        bboxNorm: null,
        sortOrder: 1
      }
    ],
    payments: []
  },
  {
    config: {
      id: PATEL_JOB_ID,
      lensType: "job_materials",
      title: "Patel Cedar Fence Gate",
      clientName: "Priya Patel",
      status: "paid",
      taxRateBps: 0,
      taxMode: "none",
      discountCents: 0
    },
    statusNote: "Paid via Venmo",
    evidence: [],
    lineItems: [
      {
        id: "55555555-5555-4555-8555-111111111111",
        jobId: PATEL_JOB_ID,
        evidenceId: null,
        section: "labor",
        description: "Custom cedar gate framing & latch install",
        rawDescription: null,
        itemDate: "2026-11-14",
        quantity: 1,
        unit: "flat",
        costCents: 37000,
        markupPct: 0,
        overrideUnitCents: null,
        taxable: false,
        excluded: false,
        showProofToClient: false,
        confidenceScore: 1,
        bboxNorm: null,
        sortOrder: 0
      },
      {
        id: "55555555-5555-4555-8555-222222222222",
        jobId: PATEL_JOB_ID,
        evidenceId: null,
        section: "materials",
        description: "Cedar Pickets & Heavy-Duty Hinges",
        rawDescription: null,
        itemDate: "2026-11-14",
        quantity: 1,
        unit: "flat",
        costCents: 11500,
        markupPct: 0,
        overrideUnitCents: null,
        taxable: false,
        excluded: false,
        showProofToClient: false,
        confidenceScore: 1,
        bboxNorm: null,
        sortOrder: 1
      }
    ],
    payments: [
      {
        id: "66666666-6666-4666-8666-222222222222",
        jobId: PATEL_JOB_ID,
        amountCents: 48500,
        paymentType: "full",
        method: "venmo",
        paidAt: "2026-11-15T18:20:00Z",
        note: "Paid in full"
      }
    ]
  }
];

const INITIAL_CLIENTS: ClientSummary[] = [
  {
    id: "c1",
    name: "Sarah Miller",
    phone: "(415) 555-0821",
    address: "412 Oak St",
    jobCount: 2,
    lifetimeBilledCents: 118500,
    activeJobId: MILLER_JOB_ID
  },
  {
    id: "c2",
    name: "David Johnson",
    phone: "(415) 555-0344",
    address: "89 Pine Ave",
    jobCount: 1,
    lifetimeBilledCents: 62000,
    activeJobId: JOHNSON_JOB_ID
  },
  {
    id: "c3",
    name: "Priya Patel",
    phone: "(415) 555-0679",
    address: "204 Cedar Ln",
    jobCount: 3,
    lifetimeBilledCents: 194000,
    activeJobId: PATEL_JOB_ID
  }
];

const AppStoreContext = createContext<AppStoreValue | null>(null);

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(
    () => readLocalFlag("is_authenticated") === "1"
  );
  const [planTier, setPlanTierState] = useState<PlanTier>(() => {
    const saved = readLocalFlag("plan_tier");
    return saved === "pro" || saved === "free" || saved === "trial" ? saved : "trial";
  });
  const setPlanTier = (tier: PlanTier) => {
    writeLocalFlag("plan_tier", tier);
    setPlanTierState(tier);
  };
  const [trialDaysLeft] = useState(5);
  const [profile, setProfile] = useState<BusinessProfile>(INITIAL_PROFILE);
  const [jobs, setJobs] = useState<JobRecord[]>(INITIAL_JOBS);
  const [clients, setClients] = useState<ClientSummary[]>(INITIAL_CLIENTS);
  const [chatByJobId, setChatByJobId] = useState<Record<string, ChatMessage[]>>({
    [MILLER_JOB_ID]: [
      {
        id: "m0",
        role: "agent",
        text: "I scanned Home Depot #4092 ($134.77) and auto-excluded Gatorade ($3.49). Ask a question, snap another receipt, or speak a voice note right here."
      }
    ]
  });

  const isProActive = planTier === "pro" || planTier === "trial";

  const computeTotalsForJob = (job: JobRecord): JobTotals => {
    const evidenceMap: Record<string, EvidenceItem> = {};
    for (const ev of job.evidence) evidenceMap[ev.id] = ev;
    return calculateJobTotals(job.config, job.lineItems, job.payments, evidenceMap);
  };

  const getJobTotals = (jobId: string): JobTotals | null => {
    const job = jobs.find((j) => j.config.id === jobId);
    return job ? computeTotalsForJob(job) : null;
  };

  const monthlyMetrics = useMemo(() => {
    let billedCents = 0;
    let materialsCostCents = 0;
    let netTakeHomeCents = 0;

    for (const job of jobs) {
      const totals = computeTotalsForJob(job);
      billedCents += Math.max(0, totals.subtotalCents - totals.discountCents);
      materialsCostCents += totals.internalMaterialsCostCents;
      netTakeHomeCents += totals.internalNetRevenueCents;
    }

    const marginPct = billedCents > 0 ? Math.round((netTakeHomeCents / billedCents) * 100) : 0;
    return { billedCents, materialsCostCents, netTakeHomeCents, marginPct };
  }, [jobs]);

  const updateProfile = (patch: Partial<BusinessProfile>) => {
    setProfile((prev) => {
      const next = { ...prev, ...patch };
      if (patch.defaultTaxMode) {
        setJobs((prevJobs) =>
          prevJobs.map((j) =>
            j.config.id === MILLER_JOB_ID
              ? { ...j, config: { ...j.config, taxMode: patch.defaultTaxMode! } }
              : j
          )
        );
      }
      return next;
    });
  };

  const setHourlyRate = (dollars: number) => {
    const safe = Math.max(0, Math.round(dollars));
    setProfile((prev) => ({ ...prev, hourlyDollars: safe }));
    setJobs((prevJobs) =>
      prevJobs.map((j) =>
        j.config.id === MILLER_JOB_ID
          ? {
              ...j,
              lineItems: j.lineItems.map((li) =>
                li.id === "33333333-3333-4333-8333-111111111111"
                  ? { ...li, costCents: safe * 100 }
                  : li
              )
            }
          : j
      )
    );
  };

  const addLicense = (raw: string) => {
    const cleaned = raw.replace(/,+$/, "").trim();
    if (!cleaned) return;
    setProfile((prev) =>
      prev.licenses.includes(cleaned)
        ? prev
        : { ...prev, licenses: [...prev.licenses, cleaned] }
    );
  };

  const removeLicense = (index: number) => {
    setProfile((prev) => ({
      ...prev,
      licenses: prev.licenses.filter((_, i) => i !== index)
    }));
  };

  const setReceiptMarkup = (jobId: string, evidenceId: string, markupPct: number) => {
    const safePct = Math.min(500, Math.max(0, Math.round(markupPct * 10) / 10));
    setJobs((prevJobs) =>
      prevJobs.map((j) => {
        if (j.config.id !== jobId) return j;
        return {
          ...j,
          evidence: j.evidence.map((ev) => {
            if (ev.id !== evidenceId) return ev;
            const nextMode =
              safePct === 0
                ? "pass_through"
                : ev.privacyLocked
                  ? "markup"
                  : "transparent_fee";
            return { ...ev, markupPct: safePct, pricingMode: nextMode };
          }),
          lineItems: j.lineItems.map((li) =>
            li.evidenceId === evidenceId ? { ...li, markupPct: safePct } : li
          )
        };
      })
    );
  };

  const setReceiptTransparentProof = (
    jobId: string,
    evidenceId: string,
    transparentProof: boolean
  ) => {
    setJobs((prevJobs) =>
      prevJobs.map((j) => {
        if (j.config.id !== jobId) return j;
        return {
          ...j,
          evidence: j.evidence.map((ev) => {
            if (ev.id !== evidenceId) return ev;
            const privacyLocked = !transparentProof;
            const pricingMode =
              ev.markupPct === 0
                ? "pass_through"
                : transparentProof
                  ? "transparent_fee"
                  : "markup";
            return { ...ev, privacyLocked, pricingMode };
          })
        };
      })
    );
  };

  const toggleLineItemExcluded = (jobId: string, lineItemId: string) => {
    setJobs((prevJobs) =>
      prevJobs.map((j) => {
        if (j.config.id !== jobId) return j;
        return {
          ...j,
          lineItems: j.lineItems.map((li) =>
            li.id === lineItemId ? { ...li, excluded: !li.excluded } : li
          )
        };
      })
    );
  };

  const addLaborEntry = (jobId: string, description: string, hours: number, rateCents?: number) => {
    const unitRate = rateCents ?? profile.hourlyDollars * 100;
    const newItem: LineItem = {
      id: `99999999-9999-4999-8999-${String(Date.now()).slice(-12)}`,
      jobId,
      evidenceId: null,
      section: "labor",
      description,
      rawDescription: null,
      itemDate: new Date().toISOString().slice(0, 10),
      quantity: hours,
      unit: "hr",
      costCents: unitRate,
      markupPct: 0,
      overrideUnitCents: null,
      taxable: true,
      excluded: false,
      showProofToClient: false,
      confidenceScore: 1,
      bboxNorm: null,
      sortOrder: 99
    };
    setJobs((prev) =>
      prev.map((j) =>
        j.config.id === jobId ? { ...j, lineItems: [...j.lineItems, newItem] } : j
      )
    );
  };

  const addMaterialEntry = (jobId: string, description: string, costCents: number) => {
    const newItem: LineItem = {
      id: `88888888-8888-4888-8888-${String(Date.now()).slice(-12)}`,
      jobId,
      evidenceId: null,
      section: "materials",
      description,
      rawDescription: null,
      itemDate: new Date().toISOString().slice(0, 10),
      quantity: 1,
      unit: "ea",
      costCents,
      markupPct: 0,
      overrideUnitCents: null,
      taxable: true,
      excluded: false,
      showProofToClient: false,
      confidenceScore: 0.96,
      bboxNorm: null,
      sortOrder: 99
    };
    setJobs((prev) =>
      prev.map((j) =>
        j.config.id === jobId ? { ...j, lineItems: [...j.lineItems, newItem] } : j
      )
    );
  };

  const sendAgentMessage = (jobId: string, text: string, mediaTag?: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: "user",
      mediaTag,
      text: trimmed
    };

    const lower = trimmed.toLowerCase();
    let reply = "Updated the job ledger deterministically. Check Live Bill to verify the new total.";
    let actionSummary: string | undefined;

    if (lower.includes("%") || lower.includes("markup")) {
      const match = lower.match(/(\d+(?:\.\d+)?)\s*%/);
      const pct = match ? Number(match[1]) : 15;
      setReceiptMarkup(jobId, HD_EVIDENCE_ID, pct);
      reply = `Updated Home Depot markup to ${pct}%. It appears transparently as a Materials Markup Fee (${pct}%) on the customer's bill.`;
      actionSummary = `Markup Fee set to ${pct}% (Disclosed on Bill)`;
    } else if (lower.includes("jake") || lower.includes("voice") || lower.includes("helper")) {
      addLaborEntry(jobId, "Helper labor — Jake (cleanup)", 2, 4500);
      reply = "Logged 2 hrs for Jake at $45/hr (+$90.00) under Labor.";
      actionSummary = "Added Helper Labor (+$90.00)";
    } else if (lower.includes("sealant") || mediaTag?.includes("Receipt")) {
      addMaterialEntry(jobId, "Exterior Wood Sealant (1 Gallon)", 4250);
      reply = "Extracted 1x Exterior Wood Sealant ($42.50) and added it to Materials.";
      actionSummary = "Added Wood Sealant ($42.50)";
    } else {
      const totals = getJobTotals(jobId);
      if (totals) {
        reply = `Current deterministic subtotal is $${(totals.subtotalCents / 100).toFixed(2)}, tax $${(totals.taxCents / 100).toFixed(2)}, balance due $${(totals.balanceDueCents / 100).toFixed(2)}.`;
      }
    }

    const agentMsg: ChatMessage = {
      id: `a_${Date.now() + 1}`,
      role: "agent",
      text: reply,
      actionSummary
    };

    setChatByJobId((prev) => ({
      ...prev,
      [jobId]: [...(prev[jobId] ?? []), userMsg, agentMsg]
    }));
  };

  const createJob = (input: {
    title: string;
    clientName: string;
    clientPhone?: string;
    clientAddress?: string;
  }): string => {
    const newJobId = `77777777-7777-4777-8777-${String(Date.now()).slice(-12)}`;
    const newJob: JobRecord = {
      config: {
        id: newJobId,
        lensType: "job_materials",
        title: input.title.trim(),
        clientName: input.clientName.trim(),
        status: "draft",
        taxRateBps: profile.defaultTaxRateBps,
        taxMode: profile.defaultTaxMode,
        discountCents: 0
      },
      statusNote: "Draft",
      evidence: [],
      lineItems: [],
      payments: []
    };
    setJobs((prev) => [newJob, ...prev]);

    setClients((prev) => {
      const existing = prev.find(
        (c) => c.name.toLowerCase() === input.clientName.trim().toLowerCase()
      );
      if (existing) {
        return prev.map((c) =>
          c.id === existing.id ? { ...c, jobCount: c.jobCount + 1, activeJobId: newJobId } : c
        );
      }
      return [
        {
          id: `c_${Date.now()}`,
          name: input.clientName.trim(),
          phone: input.clientPhone?.trim() || "No phone yet",
          address: input.clientAddress?.trim() || "Address optional",
          jobCount: 1,
          lifetimeBilledCents: 0,
          activeJobId: newJobId
        },
        ...prev
      ];
    });

    setChatByJobId((prev) => ({
      ...prev,
      [newJobId]: [
        {
          id: `m_${Date.now()}`,
          role: "agent",
          text: `Ready for ${input.title.trim()}. Snap a receipt, record a voice note, or type an item to build ${input.clientName.trim()}'s bill.`
        }
      ]
    }));

    return newJobId;
  };

  const upsertLineItem = (
    jobId: string,
    input: {
      id?: string;
      section: LineItem["section"];
      description: string;
      quantity: number;
      unit: LineItem["unit"];
      costCents: number;
      taxable: boolean;
    }
  ) => {
    setJobs((prev) =>
      prev.map((j) => {
        if (j.config.id !== jobId) return j;
        if (input.id) {
          return {
            ...j,
            lineItems: j.lineItems.map((li) =>
              li.id === input.id
                ? {
                    ...li,
                    section: input.section,
                    description: input.description.trim(),
                    quantity: input.quantity,
                    unit: input.unit,
                    costCents: input.costCents,
                    taxable: input.taxable
                  }
                : li
            )
          };
        }
        const created: LineItem = {
          id: `66666666-6666-4666-8666-${String(Date.now()).slice(-12)}`,
          jobId,
          evidenceId: null,
          section: input.section,
          description: input.description.trim(),
          rawDescription: null,
          itemDate: new Date().toISOString().slice(0, 10),
          quantity: input.quantity,
          unit: input.unit,
          costCents: input.costCents,
          markupPct: 0,
          overrideUnitCents: null,
          taxable: input.taxable,
          excluded: false,
          showProofToClient: false,
          confidenceScore: 1,
          bboxNorm: null,
          sortOrder: j.lineItems.length
        };
        return { ...j, lineItems: [...j.lineItems, created] };
      })
    );
  };

  const deleteLineItem = (jobId: string, lineItemId: string) => {
    setJobs((prev) =>
      prev.map((j) =>
        j.config.id === jobId
          ? { ...j, lineItems: j.lineItems.filter((li) => li.id !== lineItemId) }
          : j
      )
    );
  };

  const recordPayment = (
    jobId: string,
    input: {
      amountCents: number;
      method: Payment["method"];
      paymentType: Payment["paymentType"];
      note?: string;
    }
  ) => {
    if (input.amountCents <= 0) return;
    setJobs((prev) =>
      prev.map((j) => {
        if (j.config.id !== jobId) return j;
        const nextPayments: Payment[] = [
          ...j.payments,
          {
            id: `55555555-5555-4555-8555-${String(Date.now()).slice(-12)}`,
            jobId,
            amountCents: input.amountCents,
            paymentType: input.paymentType,
            method: input.method,
            paidAt: new Date().toISOString(),
            note: input.note?.trim() || null
          }
        ];
        const evidenceMap: Record<string, EvidenceItem> = {};
        for (const ev of j.evidence) evidenceMap[ev.id] = ev;
        const totals = calculateJobTotals(j.config, j.lineItems, nextPayments, evidenceMap);
        const nextStatus = totals.balanceDueCents === 0 ? "paid" : "partial";
        const methodLabel = input.method.replace("_", " ");
        const statusNote =
          nextStatus === "paid" ? `Paid via ${methodLabel}` : `Partial (${methodLabel})`;
        return {
          ...j,
          config: { ...j.config, status: nextStatus },
          statusNote,
          payments: nextPayments
        };
      })
    );
  };

  const deleteAccount = () => {
    writeLocalFlag("is_authenticated", "0");
    writeLocalFlag("plan_tier", "trial");
    setProfile(INITIAL_PROFILE);
    setJobs(INITIAL_JOBS);
    setClients(INITIAL_CLIENTS);
    setPlanTierState("trial");
    setIsAuthenticated(false);
  };

  const value: AppStoreValue = {
    isAuthenticated,
    planTier,
    isProActive,
    trialDaysLeft,
    profile,
    jobs,
    clients,
    chatByJobId,
    signIn: (_provider, emailOrPhone) => {
      if (emailOrPhone && emailOrPhone.includes("@")) {
        setProfile((prev) => ({ ...prev, zelle: emailOrPhone }));
      }
    },
    completeOnboarding: () => {
      setPlanTier("trial");
      writeLocalFlag("is_authenticated", "1");
      setIsAuthenticated(true);
    },
    signOut: () => {
      writeLocalFlag("is_authenticated", "0");
      setIsAuthenticated(false);
    },
    deleteAccount,
    setPlanTier,
    updateProfile,
    setHourlyRate,
    addLicense,
    removeLicense,
    createJob,
    upsertLineItem,
    deleteLineItem,
    recordPayment,
    getJobTotals,
    monthlyMetrics,
    setReceiptMarkup,
    setReceiptTransparentProof,
    toggleLineItemExcluded,
    addLaborEntry,
    addMaterialEntry,
    sendAgentMessage
  };

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>;
}

export function useAppStore(): AppStoreValue {
  const ctx = useContext(AppStoreContext);
  if (!ctx) throw new Error("useAppStore must be used inside AppStoreProvider");
  return ctx;
}
