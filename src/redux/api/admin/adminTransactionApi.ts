import { baseApi } from "../baseApi";

export type BankMatchStatus =
  | "MATCHED"
  | "UNMATCHED"
  | "AMOUNT_MISMATCH"
  | "AMBIGUOUS"
  | "PROCESSED"
  | "IGNORED";

export interface XGateTransaction {
  id: string;
  externalId: string;
  direction: "IN" | "OUT";
  amount: number;
  content: string;
  senderAccount?: string | null;
  senderBank?: string | null;
  receiverAccount?: string | null;
  receiverBank?: string | null;
  transactionDate: string;
  matchStatus: BankMatchStatus;
  matchedEntityType?: "ORDER" | "PAYOUT" | "ORDER_REFUND" | null;
  matchedEntityId?: string | null;
  candidateIds?: Array<{ id: string; orderNumber?: string; payoutNumber?: string; amount: number }> | null;
  reconcileNote?: string | null;
  syncedAt: string;
  processedAt?: string | null;
  matchedOrder?: {
    id: string;
    orderNumber: string;
    totalPrice: number;
    status: string;
    paymentStatus: string;
  } | null;
  matchedPayout?: {
    id: string;
    payoutNumber: string;
    amount: number;
    status: string;
  } | null;
}

export interface XGatePagination {
  limit: number;
  page: number;
  total: number;
  totalPages: number;
}

export interface XGateTransactionsResponse {
  pagination: XGatePagination;
  transactions: XGateTransaction[];
  periodSummary: {
    totalInflow: number;
    inCount: number;
    totalOutflow: number;
    outCount: number;
    netBalance: number;
    matchedCount: number;
    unmatchedCount: number;
    ambiguousCount: number;
    mismatchCount: number;
    processedCount: number;
  };
  syncState: {
    lastAttemptAt?: string | null;
    lastSuccessfulSyncAt?: string | null;
    lastError?: string | null;
    lastSyncedCount?: number;
  } | null;
}

export interface XGateFilterParams {
  limit?: number;
  page?: number;
  direction?: "IN" | "OUT" | "";
  matchStatus?: BankMatchStatus | "ALL";
  search?: string;
  dateFrom?: string;
  dateTo?: string;
}

export interface BankConfigData {
  bankName: string;
  bankCode: string;
  accountNumber: string;
  accountName: string;
  qrTemplate: string;
}

export const adminTransactionApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getXGateTransactions: builder.query<XGateTransactionsResponse, XGateFilterParams | void>({
      query: (params) => {
        const qp: Record<string, any> = {};
        if (params?.limit) qp.limit = params.limit;
        if (params?.page) qp.page = params.page;
        if (params?.direction) qp.direction = params.direction;
        if (params?.matchStatus && params.matchStatus !== "ALL") qp.matchStatus = params.matchStatus;
        if (params?.search && params.search.trim()) qp.search = params.search.trim();
        if (params?.dateFrom) qp.dateFrom = params.dateFrom;
        if (params?.dateTo) qp.dateTo = params.dateTo;
        return {
          url: "/api/v1/payments/xgate/transactions",
          method: "GET",
          params: qp,
        };
      },
      transformResponse: (res: any) =>
        res.data || {
          pagination: { limit: 50, page: 1, total: 0, totalPages: 1 },
          transactions: [],
          periodSummary: {
            totalInflow: 0,
            inCount: 0,
            totalOutflow: 0,
            outCount: 0,
            netBalance: 0,
            matchedCount: 0,
            unmatchedCount: 0,
            ambiguousCount: 0,
            mismatchCount: 0,
            processedCount: 0,
          },
          syncState: null,
        },
      providesTags: ["Admin", "Order"],
    }),

    syncXGateTransactions: builder.mutation<
      { partial?: boolean; error?: string; syncedCount: number; matched: number; message: string; matchedOrders?: any[] },
      void
    >({
      query: () => ({
        url: "/api/v1/payments/xgate/sync",
        method: "POST",
      }),
      transformResponse: (res: any) => res.data,
      invalidatesTags: ["Admin", "Order", "PartnerOrder"],
    }),

    resolveBankTransaction: builder.mutation<
      XGateTransaction,
      { id: string; action: "MATCH_ORDER" | "LINK_PAYOUT" | "CONFIRM_ORDER_REFUND" | "IGNORE"; orderId?: string; payoutId?: string; note?: string }
    >({
      query: ({ id, ...body }) => ({
        url: `/api/v1/payments/xgate/transactions/${id}/resolve`,
        method: "POST",
        body,
      }),
      transformResponse: (res: any) => res.data,
      invalidatesTags: ["Admin", "Order", "PartnerOrder"],
    }),

    getBankConfig: builder.query<BankConfigData, void>({
      query: () => ({
        url: "/api/v1/payments/bank-config",
        method: "GET",
      }),
      transformResponse: (res: any) => res.data,
    }),
  }),
});

export const {
  useGetXGateTransactionsQuery,
  useSyncXGateTransactionsMutation,
  useResolveBankTransactionMutation,
  useGetBankConfigQuery,
} = adminTransactionApi;
