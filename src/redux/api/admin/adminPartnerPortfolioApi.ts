import { baseApi } from "../baseApi";

export type RankMetric = "feeNet" | "feeCollected" | "gmv" | "orders" | "portions" | "completionRate" | "rating" | "sellThrough";
export type PortfolioView = "directory" | "ranking" | "debt";
export type InsightsTab = "overview" | "orders" | "finance" | "quality";
export type PeriodInput = { from: string; to: string };

export type PartnerMetrics = Record<RankMetric, number | null> & {
  gmv: number; orders: number; portions: number; feeNet: number; feeCollected: number;
  codOrders: number; onlineOrders: number; terminalOrders: number; cohortOpen: number; reviews: number;
  closedShifts: number; shiftSupply: number; savings: number; missingReferenceOrders: number; vouchers: number;
  feeGross: number; feeAdjustments: number; onlineCollected: number; codAccrued: number; codOffset: number;
  feeRate: number | null;
};

export interface PartnerBalance {
  debt: number;
  debtLimit: number;
  available: number;
  pending: number;
  payoutHeld: number;
  lastOffsetAt: string | null;
  limitReached: boolean;
  projectedOffset: number;
  needsReconciliation: boolean;
  releaseHolds: number;
  reason: "LEDGER_MISMATCH" | "NO_AVAILABLE_BALANCE" | null;
}

export interface PartnerIdentity {
  id: string;
  name: string;
  avatar: string | null;
  address: string;
  phone: string;
  businessType: string;
  verificationStatus: "PENDING" | "VERIFIED" | "REJECTED";
  isOpen: boolean;
  isSuspended: boolean;
  suspendedScope: string | null;
  suspendedReason: string | null;
  verifiedAt: string | null;
}

export interface PartnerPortfolioRow extends PartnerIdentity {
  metrics: PartnerMetrics;
  finance: PartnerBalance;
  rank?: number | null;
  sampleSize?: number;
}

export interface ReportPeriod extends PeriodInput {
  days: number;
  asOf: string;
}
export type PageMeta = { page: number; limit: number; total: number; totalPages: number };

type Listing = { id: string; title: string; imageUrls?: string[] };
type Lot = { id: string; listing: Listing; handedOverQuantity: number; remainingQuantity: number; initialQuantity: number; addedQuantity: number; closedAt: string };
export type MetricPoint = PartnerMetrics & { day: string };

export interface PartnerPortfolio {
  period: ReportPeriod;
  metric: RankMetric;
  automationEnabled: boolean;
  totals: PartnerMetrics & { partnerCount: number; debt: number; atLimit: number; needsReconciliation: number; projectedOffset: number };
  unallocatedFee: number;
  rows: PartnerPortfolioRow[];
  top: PartnerPortfolioRow[];
  series: MetricPoint[];
  meta: PageMeta;
}

type Activity =
  | { tab: "overview" }
  | { tab: "orders"; meta: PageMeta; rows: Array<{
    id: string; orderNumber: string; status: string; quantity: number; paymentMethod: string;
    totalPrice: number | string; createdAt: string; completedAt: string | null; walletReleaseHold: string | null; listing: Listing;
  }>; lots: Lot[]; remainingLots: Lot[] }
  | { tab: "finance"; meta: { page: number; limit: number; hasNext: boolean }; rows: Array<{
    id: string; transactionNo: string; type: string; amount: number; platformFee: number;
    orderNumber: string | null; description: string; createdAt: string;
  }>; heldOrders: Array<{ id: string; orderNumber: string; walletReleaseHold: string | null; completedAt: string }>;
  payouts: Array<{ id: string; payoutNumber: string; amount: number | string; status: string; bankName: string | null }> }
  | { tab: "quality"; meta: PageMeta; caseMeta: PageMeta; reviews: Array<{
    id: string; rating: number; comment: string | null; createdAt: string;
    customer: { fullName: string; avatar: string | null };
  }>; cases: Array<{ id: string; reportNumber: string; status: string; issueType: string; evidenceUrls?: string[]; createdAt: string }>;
  ratingDistribution: Array<{ rating: number; _count: { _all: number } }>;
  casesByStatus: Array<{ status: string; _count: { _all: number } }> };

export interface PartnerInsights {
  period: ReportPeriod;
  partner: PartnerIdentity;
  finance: PartnerBalance;
  metrics: PartnerMetrics;
  previous: PartnerMetrics;
  series: MetricPoint[];
  activity: Activity;
}

type PortfolioParams = Partial<PeriodInput> & {
  view: PortfolioView; metric: RankMetric; search: string; area: string; businessType: string;
  verificationStatus: string; page: number;
};
type InsightsParams = Partial<PeriodInput> & {
  id: string; tab: InsightsTab; page: number; casePage: number; orderStatus: string;
};

export const adminPartnerPortfolioApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPartnerPortfolio: builder.query<PartnerPortfolio, PortfolioParams>({
      query: (params) => ({ url: "/api/v1/admin/partners/portfolio", params }),
      transformResponse: (res: { data: PartnerPortfolio }) => res.data,
      providesTags: ["Admin", "PartnerProfile", "Order"],
    }),
    getPartnerInsights: builder.query<PartnerInsights, InsightsParams>({
      query: ({ id, ...params }) => ({ url: `/api/v1/admin/partners/${encodeURIComponent(id)}/insights`, params }),
      transformResponse: (res: { data: PartnerInsights }) => res.data,
      providesTags: ["Admin", "PartnerProfile", "Order"],
    }),
  }),
});

export const { useGetPartnerPortfolioQuery, useGetPartnerInsightsQuery } = adminPartnerPortfolioApi;
