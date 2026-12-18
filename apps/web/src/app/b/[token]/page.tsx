import {
  calculateJobTotals,
  type EvidenceItem,
  type JobConfig,
  type LineItem,
  type Payment
} from "@tally/ledger";
import { ClientBillView } from "../../../components/client-bill-view";

export default async function ClientBillPage({
  params,
  searchParams
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ tier?: string; locked?: string }>;
}) {
  const { token } = await params;
  const query = await searchParams;

  const planTier: "free" | "pro" = query.tier === "free" ? "free" : "pro";
  const hideStoreSlip = query.locked === "1";

  // Demo job payload — Gate 1/3 connects this directly to Supabase lookup by share_token
  const JOB_ID = "11111111-1111-4111-8111-111111111111";
  const HD_EV_ID = "22222222-2222-4222-8222-111111111111";

  const job: JobConfig = {
    id: JOB_ID,
    lensType: "job_materials",
    title: "Miller Deck Repair",
    clientName: "Sarah Miller",
    status: "sent",
    taxRateBps: 825,
    taxMode: "materials_only",
    discountCents: 0
  };

  const evidenceById: Record<string, EvidenceItem> = {
    [HD_EV_ID]: {
      id: HD_EV_ID,
      jobId: JOB_ID,
      type: "receipt_photo",
      storageKey: "receipts/hd-4092.jpg",
      localUri: null,
      status: "ready",
      vendor: "The Home Depot #4092",
      evidenceDate: "2026-11-20",
      printedSubtotalCents: 12450,
      printedTaxCents: 1027,
      printedTotalCents: 13477,
      pricingMode: hideStoreSlip ? "markup" : "transparent_fee",
      markupPct: 15,
      privacyLocked: hideStoreSlip
    }
  };

  const items: LineItem[] = [
    {
      id: "33333333-3333-4333-8333-111111111111",
      jobId: JOB_ID,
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
      jobId: JOB_ID,
      evidenceId: HD_EV_ID,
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
      jobId: JOB_ID,
      evidenceId: HD_EV_ID,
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
      jobId: JOB_ID,
      evidenceId: HD_EV_ID,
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
      confidenceScore: 0.96,
      bboxNorm: null,
      sortOrder: 3
    }
  ];

  const payments: Payment[] = [
    {
      id: "66666666-6666-4666-8666-111111111111",
      jobId: JOB_ID,
      amountCents: 15000,
      paymentType: "deposit",
      method: "zelle",
      paidAt: "2026-11-19T15:00:00Z",
      note: "Materials deposit"
    }
  ];

  const totals = calculateJobTotals(job, items, payments, evidenceById);

  return (
    <ClientBillView
      token={token}
      invoiceNumber="1042"
      billDate="Nov 20, 2026"
      jobTitle={job.title}
      clientName={job.clientName}
      planTier={planTier}
      taxLabel="Tax (Materials 8.25%)"
      business={{
        name: "Mike's Craft & Repair",
        phone: "(415) 555-0194",
        email: "mike@craftrepair.com",
        licenses: ["CA-904812"],
        venmo: "@mikescraft",
        zelle: "mike@craftrepair.com",
        cashApp: "$mikescraft",
        footerNote: "Thank you for your business!"
      }}
      receiptSummary={{
        vendor: "The Home Depot #4092",
        date: "11/20/2026 08:14 AM",
        storeSlipVisible: !hideStoreSlip,
        printedSubtotalCents: 12450,
        printedTaxCents: 1027,
        printedTotalCents: 13477,
        rawLines: [
          { label: "2x SIMP H2.5A HURR TIE", amountCents: 4998 },
          { label: "2x 2X8-12FT PT #2 PRIME", amountCents: 3954 },
          { label: "1x GRK R4 #9X3-1/8 100CT", amountCents: 3498 }
        ]
      }}
      workPhotos={[
        {
          id: "w1",
          tag: "BEFORE",
          caption: "Rotted end joist",
          detail: "Water damage along deck rim"
        },
        {
          id: "w2",
          tag: "AFTER",
          caption: "New PT joist + ties",
          detail: "Installed with aluminum flashing"
        }
      ]}
      totals={totals}
    />
  );
}
