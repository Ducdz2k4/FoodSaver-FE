import { baseApi } from "../baseApi";

export interface AdminOrderTimelineResponse {
  order: {
    id: string;
    orderNumber: string;
    status: string;
    paymentStatus: string;
    paymentMethod: string;
    reservationStatus: string;
    fulfillmentType: string;
    quantity: number;
    unitPrice: number;
    originalPriceSnapshot: number | null;
    merchandiseTotal: number;
    serviceFee: number;
    serviceFeePercentage: number;
    shippingFee: number;
    discountCode: string | null;
    discountAmount: number;
    totalPrice: number;
    pickupTimeWindow: string;
    cancellationReason: string | null;
    handedOverAt: string | null;
    completedAt: string | null;
    disputedAt: string | null;
    createdAt: string;
  };
  customer: {
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
    status: string;
  } | null;
  listing: {
    id: string;
    title: string;
    imageUrls?: string[];
    status: string;
    hiddenByAdmin: boolean;
    safetySuspended: boolean;
  } | null;
  partner: {
    id: string;
    businessName: string;
    verificationStatus: string;
    isSuspended: boolean;
    phone: string;
  } | null;
  reservations: Array<{
    id: string;
    quantity: number;
    status: string;
    expiresAt: string;
    releasedAt: string | null;
    note: string | null;
    createdAt: string;
  }>;
  payments: Array<{
    id: string;
    amount: number;
    method: string;
    status: string;
    gatewayTransactionId: string | null;
    paidAt: string | null;
    refundedAt: string | null;
    createdAt: string;
  }>;
  statusHistory: Array<{
    id: string;
    oldStatus: string | null;
    newStatus: string;
    changedBy: string;
    note: string | null;
    createdAt: string;
  }>;
  safetyReports: Array<{
    id: string;
    reportNumber: string;
    issueType: string;
    status: string;
    customerMessage: string | null;
    notificationStatus: string | null;
    createdAt: string;
    resolvedAt: string | null;
  }>;
  attribution: any;
  bankTransactions: Array<{
    id: string;
    externalId: string;
    direction: string;
    amount: number;
    matchStatus: string;
    transactionDate: string;
  }>;
  ledgerTransactions: Array<{
    id: string;
    transactionNo: string;
    type: string;
    amount: number;
    description: string | null;
    createdAt: string;
    entries: Array<{
      id: string;
      entryType: "DEBIT" | "CREDIT";
      amount: number;
      accountCode?: string;
      accountType?: string;
      accountName?: string;
    }>;
  }>;
  auditLogs: Array<{
    id: string;
    action: string;
    targetType: string;
    targetId: string;
    reason: string | null;
    actor?: { id: string; fullName?: string; email?: string; role?: string };
    createdAt: string;
  }>;
}

export const adminOrderApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    searchAdminOrders: builder.query<
      { orders: any[]; meta: { total: number; page: number; limit: number; totalPages: number } },
      { search?: string; status?: string; page?: number; limit?: number } | void
    >({
      query: (params) => ({
        url: "/api/v1/admin/orders",
        method: "GET",
        params: params || {},
      }),
      transformResponse: (res: any) => ({
        orders: res.data || [],
        meta: res.meta || { total: 0, page: 1, limit: 15, totalPages: 1 },
      }),
      providesTags: ["Admin", "Order"],
    }),

    getAdminOrderTimeline: builder.query<AdminOrderTimelineResponse, string>({
      query: (idOrNumber) => ({
        url: `/api/v1/admin/orders/${encodeURIComponent(idOrNumber)}/timeline`,
        method: "GET",
      }),
      transformResponse: (res: any) => res.data,
      providesTags: (_res, _err, id) => [{ type: "Order", id }, "Admin"],
    }),
  }),
});

export const { useSearchAdminOrdersQuery, useGetAdminOrderTimelineQuery, useLazyGetAdminOrderTimelineQuery } =
  adminOrderApi;
