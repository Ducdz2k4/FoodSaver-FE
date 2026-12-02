import { baseApi } from "./baseApi";

export interface RescueScenario {
  action: "KEEP_PRICE" | "BOOST_VISIBILITY" | "DISCOUNT_ONE_STEP";
  label: string;
  unitPrice: number;
  oldPrice?: number;
  floorPrice?: number;
  actualStep?: number;
  hitFloor?: boolean;
  requiresPolicyConfirm?: boolean;
  hasDiscountDemandRef?: boolean;
  breakevenQty?: number | null;
  surpassQty?: number | null;
  cannotBreakEven?: boolean;
  maxTradeOffLoss?: number;
  projectedSoldQty: number;
  projectedLeftoverQty: number;
  gmv: number;
  platformFee: number;
  partnerNet: number;
  note?: string;
  whatIfRows?: Array<{
    soldQty: number;
    leftoverQty: number;
    gmv: number;
    platformFee: number;
    partnerNet: number;
    netDeltaVsKeep: number;
    rescuedDeltaVsKeep: number;
  }>;
}

export interface RescueProposalDTO {
  id: string;
  listingId: string;
  listingTitle: string;
  partnerId: string;
  status: string;
  recommendedAction: "KEEP_PRICE" | "BOOST_VISIBILITY" | "DISCOUNT_ONE_STEP";
  reasonCode: string;
  reasonEvidence: Record<string, any>;
  aiExplanation?: string | null;
  aiModelUsed?: string | null;
  aiStatus: "OK" | "FALLBACK" | "UNAVAILABLE";
  rubricVersion: string;
  currentPrice: number;
  proposedPrice: number | null;
  floorPrice: number | null;
  discountStep: number | null;
  availableQty: number;
  minutesRemaining: number;
  baselineForecastQty: number;
  baselineRevenue: number;
  baselineFee: number;
  baselinePartnerNet: number;
  scenarios: {
    keep: RescueScenario;
    boost: RescueScenario;
    discount: RescueScenario | null;
  };
  breakevenQty: number | null;
  surpassQty: number | null;
  referenceSource: string;
  referenceShiftCount: number;
  expectedListingVersion: number;
  computedAt: string;
  expiresAt: string;
  decidedAt?: string | null;
  decidedBy?: string | null;
  decisionAction?: string | null;
  alreadyApplied?: boolean;
  message?: string;
  listingSnapshot?: {
    id: string;
    quantity: number;
    discountPrice: number;
    floorPrice: number | null;
    discountStep: number | null;
    boostedUntil: string | null;
    version: number;
    status: string;
  } | null;
}

export interface PartnerRescueOverviewDTO {
  partner: {
    id: string;
    businessName: string;
    defaultFloorRatio: number;
    defaultDiscountStep: number;
  };
  eligibleListings: Array<{
    id: string;
    title: string;
    category: string;
    quantity: number;
    initialQuantity: number;
    reservedQty: number;
    unit: string;
    originalPrice: number;
    discountPrice: number;
    floorPrice: number | null;
    discountStep: number | null;
    pickupEndTime: string;
    expiryAt: string;
    minutesRemaining: number;
    boostedUntil: string | null;
    version: number;
    status: string;
  }>;
  proposals: RescueProposalDTO[];
}

export const rescueApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPartnerRescueOverview: builder.query<PartnerRescueOverviewDTO, { includeAll?: boolean } | void>({
      query: (params) => ({
        url: "/api/v1/partner/rescue-proposals",
        method: "GET",
        params: params || { includeAll: true },
      }),
      transformResponse: (res: { data: PartnerRescueOverviewDTO }) => res.data,
      providesTags: ["RescueProposal", "PartnerListing"],
    }),

    evaluateRescueListing: builder.mutation<RescueProposalDTO, { listingId: string; whatIfSoldQty?: number }>({
      query: ({ listingId, whatIfSoldQty }) => ({
        url: `/api/v1/partner/rescue-proposals/evaluate/${listingId}`,
        method: "POST",
        body: whatIfSoldQty !== undefined ? { whatIfSoldQty } : {},
      }),
      transformResponse: (res: { data: RescueProposalDTO }) => res.data,
      invalidatesTags: ["RescueProposal"],
    }),

    decideRescueProposal: builder.mutation<
      RescueProposalDTO,
      {
        id: string;
        action: "KEEP_PRICE" | "BOOST_VISIBILITY" | "DISCOUNT_ONE_STEP" | "DISMISS";
        expectedListingVersion: number;
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/api/v1/partner/rescue-proposals/${id}/decision`,
        method: "POST",
        body,
      }),
      transformResponse: (res: { data: RescueProposalDTO }) => res.data,
      invalidatesTags: ["RescueProposal", "PartnerListing", "Listing", "Discovery"],
    }),

    endRescueBoost: builder.mutation<{ success: boolean; listingId: string }, string>({
      query: (proposalId) => ({
        url: `/api/v1/partner/rescue-proposals/${proposalId}/end-boost`,
        method: "POST",
      }),
      invalidatesTags: ["RescueProposal", "PartnerListing", "Listing", "Discovery"],
    }),

    updateListingPricingPolicy: builder.mutation<
      { id: string; floorPrice: number | null; discountStep: number | null; version: number },
      { listingId: string; floorPrice?: number; discountStep?: number }
    >({
      query: ({ listingId, ...body }) => ({
        url: `/api/v1/partner/rescue-proposals/listings/${listingId}/policy`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["RescueProposal", "PartnerListing"],
    }),

    getRescueReconciliation: builder.query<any, string>({
      query: (proposalId) => ({
        url: `/api/v1/partner/rescue-proposals/${proposalId}/reconciliation`,
        method: "GET",
      }),
      transformResponse: (res: { data: any }) => res.data,
      providesTags: ["RescueProposal"],
    }),
  }),
});

export const {
  useGetPartnerRescueOverviewQuery,
  useEvaluateRescueListingMutation,
  useDecideRescueProposalMutation,
  useEndRescueBoostMutation,
  useUpdateListingPricingPolicyMutation,
  useGetRescueReconciliationQuery,
} = rescueApi;
