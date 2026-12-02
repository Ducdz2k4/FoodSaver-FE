import { baseApi } from "../baseApi";

export type PayoutStatus = "REQUESTED" | "PROCESSING" | "RECONCILING" | "COMPLETED" | "REJECTED";

export interface AdminPayoutItem {
  id: string;
  payoutNumber: string;
  partnerId: string;
  amount: number;
  bankName?: string;
  bankAccountNo?: string;
  bankAccountNoMasked?: string;
  bankAccountName?: string;
  bankReferenceCode?: string;
  transferEvidence?: string | null;
  reconcileNote?: string | null;
  status: PayoutStatus;
  version?: number;
  rejectionReason?: string;
  processedAt?: string;
  createdAt: string;
  partner?: {
    id: string;
    userId?: string;
    businessName: string;
    phone: string;
    businessType?: string;
    address: string;
    isSuspended?: boolean;
    availableBalance?: number;
    pendingBalance?: number;
    debtBalance?: number;
    user?: {
      id: string;
      email: string;
      fullName: string;
    };
  };
  auditLogs?: any[];
  recentCompletedOrders?: any[];
}

export interface AdminPayoutsMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  stats?: {
    total: number;
    requested: number;
    processing: number;
    reconciling: number;
    completed: number;
    rejected: number;
  };
}

export interface AdminPayoutFilterParams {
  status?: PayoutStatus | "ALL";
  search?: string;
  page?: number;
  limit?: number;
}

export const adminPayoutApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAdminPayouts: builder.query<{ payouts: AdminPayoutItem[]; meta: AdminPayoutsMeta }, AdminPayoutFilterParams | void>({
      query: (params) => {
        const queryParams: Record<string, any> = {};
        if (params?.status && params.status !== "ALL") queryParams.status = params.status;
        if (params?.search && params.search.trim()) queryParams.search = params.search.trim();
        if (params?.page) queryParams.page = params.page;
        if (params?.limit) queryParams.limit = params.limit;
        return {
          url: "/api/v1/admin/payouts",
          method: "GET",
          params: queryParams,
        };
      },
      transformResponse: (response: any) => ({
        payouts: response.data || [],
        meta: response.meta || { total: 0, page: 1, limit: 15, totalPages: 1 },
      }),
      providesTags: ["Admin"],
    }),

    getAdminPayoutById: builder.query<AdminPayoutItem, string>({
      query: (id) => ({
        url: `/api/v1/admin/payouts/${id}`,
        method: "GET",
      }),
      transformResponse: (res: any) => res.data,
      providesTags: (_res, _err, id) => [{ type: "Admin", id }],
    }),

    processPayout: builder.mutation<AdminPayoutItem, { id: string; expectedVersion?: number }>({
      query: ({ id, expectedVersion }) => ({
        url: `/api/v1/admin/payouts/${id}/process`,
        method: "POST",
        body: expectedVersion !== undefined ? { expectedVersion } : {},
      }),
      transformResponse: (res: any) => res.data,
      invalidatesTags: ["Admin"],
    }),

    reconcilePayout: builder.mutation<
      AdminPayoutItem,
      { id: string; reconcileNote: string; bankReferenceCode?: string; expectedVersion?: number }
    >({
      query: ({ id, ...body }) => ({
        url: `/api/v1/admin/payouts/${id}/reconcile`,
        method: "POST",
        body,
      }),
      transformResponse: (res: any) => res.data,
      invalidatesTags: ["Admin"],
    }),

    completePayout: builder.mutation<
      AdminPayoutItem,
      { id: string; bankReferenceCode: string; transferEvidence?: string; expectedVersion?: number }
    >({
      query: ({ id, ...body }) => ({
        url: `/api/v1/admin/payouts/${id}/complete`,
        method: "POST",
        body,
      }),
      transformResponse: (res: any) => res.data,
      invalidatesTags: ["Admin"],
    }),

    rejectPayout: builder.mutation<
      AdminPayoutItem,
      { id: string; rejectionReason: string; expectedVersion?: number }
    >({
      query: ({ id, ...body }) => ({
        url: `/api/v1/admin/payouts/${id}/reject`,
        method: "POST",
        body,
      }),
      transformResponse: (res: any) => res.data,
      invalidatesTags: ["Admin"],
    }),
  }),
});

export const {
  useGetAdminPayoutsQuery,
  useGetAdminPayoutByIdQuery,
  useLazyGetAdminPayoutByIdQuery,
  useProcessPayoutMutation,
  useReconcilePayoutMutation,
  useCompletePayoutMutation,
  useRejectPayoutMutation,
} = adminPayoutApi;
