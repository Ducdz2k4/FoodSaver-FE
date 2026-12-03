export interface VietQrData {
  orderId: string;
  orderNumber: string;
  amount: number;
  paymentStatus: string;
  bank: {
    bankName: string;
    bankCode: string;
    accountNumber: string;
    accountName: string;
    qrTemplate: string;
  };
  qrUrl: string;
  transferMemo: string;
}

import { baseApi } from "./baseApi";
import {
  OrderDTO,
  OrderStatus,
  FulfillmentType,
  PaymentMethod,
  OrderChatThreadDTO,
  OrderChatMessageDTO,
  PartnerFinanceSummaryDTO,
  FoodSafetyReportDTO,
  SafetyReportIssueType,
} from "@/types/contract";

export interface CreateOrderPayload {
  listingId: string;
  quantity: number;
  fulfillmentType: FulfillmentType;
  paymentMethod: PaymentMethod;
  deliveryAddress?: string;
  deliveryDistance?: number;
  shippingFee?: number;
  discountCode?: string;
  negotiatedShippingFee?: number;
  pickupTimeWindow: string;
  customerNotes?: string;
  customerPhone?: string;
  sourceRequestId?: string;
  sourceSessionKey?: string;
  sourceSurface?: string;
}

export interface ListOrdersResponse {
  success: boolean;
  message: string;
  data: OrderDTO[];
  meta?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface SingleOrderResponse {
  success: boolean;
  message: string;
  data: OrderDTO;
}

export interface EstimateShippingResponse {
  success: boolean;
  data: {
    distanceKm: number;
    defaultFee: number;
    maxFee: number;
    isPeakHour: boolean;
  };
}

export const orderApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // 1. Ước tính phí giao hàng
    estimateShipping: builder.mutation<EstimateShippingResponse["data"], { distanceKm: number }>({
      query: (body) => ({
        url: "/api/v1/orders/estimate-shipping",
        method: "POST",
        body,
      }),
      transformResponse: (res: EstimateShippingResponse) => res.data,
    }),

    // 1b. Khách hàng: Kiểm tra & áp dụng mã giảm giá
    verifyCoupon: builder.mutation<{ code: string; discountAmount: number; description: string }, { code: string; orderTotal: number }>({
      query: (body) => ({
        url: "/api/v1/orders/verify-coupon",
        method: "POST",
        body,
      }),
      transformResponse: (res: any) => res.data,
    }),

    // 2. Khách hàng: Tạo đơn đặt giữ món ăn (ACID transaction)
    createOrder: builder.mutation<OrderDTO, CreateOrderPayload>({
      query: (body) => ({
        url: "/api/v1/orders",
        method: "POST",
        body,
      }),
      transformResponse: (response: SingleOrderResponse) => response.data,
      invalidatesTags: ["Order", "Listing", "PartnerOrder", "PartnerListing"],
    }),

    // 3. Khách hàng: Chém giá phí ship
    bargainShippingFee: builder.mutation<OrderDTO, { id: string; proposedFee: number }>({
      query: ({ id, proposedFee }) => ({
        url: `/api/v1/orders/${id}/bargain`,
        method: "POST",
        body: { proposedFee },
      }),
      transformResponse: (response: SingleOrderResponse) => response.data,
      invalidatesTags: (_result, _error, { id }) => [
        "Order",
        "PartnerOrder",
        { type: "Order", id },
      ],
    }),

    // 4. Đối tác: Phản hồi chém giá phí ship
    respondBargain: builder.mutation<OrderDTO, { id: string; accepted: boolean; finalFee?: number; message?: string }>({
      query: ({ id, ...body }) => ({
        url: `/api/v1/orders/${id}/bargain-respond`,
        method: "POST",
        body,
      }),
      transformResponse: (response: SingleOrderResponse) => response.data,
      invalidatesTags: (_result, _error, { id }) => [
        "Order",
        "PartnerOrder",
        { type: "Order", id },
      ],
    }),

    // 5. Khóa đơn sau 5 giây chốt giá
    lockOrder: builder.mutation<OrderDTO, string>({
      query: (id) => ({
        url: `/api/v1/orders/${id}/lock`,
        method: "PATCH",
      }),
      transformResponse: (response: SingleOrderResponse) => response.data,
      invalidatesTags: (_result, _error, id) => [
        "Order",
        "PartnerOrder",
        { type: "Order", id },
      ],
    }),

    // 6. Khách hàng: Lấy danh sách đơn của mình
    getMyOrders: builder.query<OrderDTO[], { page?: number; limit?: number } | void>({
      query: (params) => {
        const queryParams: Record<string, any> = {};
        if (params?.page) queryParams.page = params.page;
        if (params?.limit) queryParams.limit = params.limit;
        return {
          url: "/api/v1/orders",
          method: "GET",
          params: queryParams,
        };
      },
      transformResponse: (response: ListOrdersResponse) => response.data || [],
      providesTags: ["Order"],
    }),

    // 7. Khách hàng hoặc Đối tác: Xem chi tiết 1 đơn hàng
    getOrderById: builder.query<OrderDTO, string>({
      query: (id) => ({
        url: `/api/v1/orders/${id}`,
        method: "GET",
      }),
      transformResponse: (response: SingleOrderResponse) => response.data,
      providesTags: (_result, _error, id) => [{ type: "Order", id }],
    }),

    // 8. Khách hàng: Hủy đơn hàng khi còn PENDING và chưa khóa
    cancelOrder: builder.mutation<OrderDTO, { id: string; reason?: string }>({
      query: ({ id, reason }) => ({
        url: `/api/v1/orders/${id}/cancel`,
        method: "PATCH",
        body: { reason },
      }),
      transformResponse: (response: SingleOrderResponse) => response.data,
      invalidatesTags: (_result, _error, { id }) => [
        "Order",
        "Listing",
        "PartnerOrder",
        "PartnerListing",
        { type: "Order", id },
      ],
    }),

    // 9a. Đối tác: Thống kê tổng quan toàn kỳ (không giới hạn 20 đơn)
    getPartnerDashboardStats: builder.query<
      {
        period: string;
        asOf: string;
        current: {
          pendingOrdersCount: number;
          preparingOrdersCount: number;
          readyOrdersCount: number;
          deliveringOrdersCount: number;
          closingSoonListingsCount: number;
        };
        periodStats: {
          completedOrdersCount: number;
          totalSavedPortions: number;
          gmv: number;
          platformFee: number;
          netRevenue: number;
          co2AvoidedKg: number;
        };
      },
      { period?: "today" | "7d" | "30d" | "all" } | void
    >({
      query: (params) => ({
        url: "/api/v1/partner/orders/stats",
        method: "GET",
        params: { period: params?.period || "today" },
      }),
      transformResponse: (res: any) => res.data,
      providesTags: ["PartnerOrder", "PartnerListing"],
    }),

    // 9a-2. Đối tác: Thống kê doanh thu theo ngày (cho biểu đồ shadcn/ui)
    getPartnerRevenueAnalytics: builder.query<
      {
        period: string;
        asOf: string;
        summary: {
          totalGmv: number;
          totalPlatformFee: number;
          totalNetRevenue: number;
          totalOrders: number;
          totalPortions: number;
          avgOrderValue: number;
        };
        paymentBreakdown: {
          onlineGmv: number;
          onlineOrders: number;
          codGmv: number;
          codOrders: number;
        };
        dailySeries: Array<{
          date: string;
          label: string;
          gmv: number;
          platformFee: number;
          netRevenue: number;
          ordersCount: number;
          portionsCount: number;
        }>;
        topListings: Array<{
          listingId: string;
          title: string;
          ordersCount: number;
          portionsCount: number;
          gmv: number;
          netRevenue: number;
        }>;
      },
      { period?: "7d" | "30d" | "90d" } | void
    >({
      query: (params) => ({
        url: "/api/v1/partner/orders/revenue-analytics",
        method: "GET",
        params: { period: params?.period || "30d" },
      }),
      transformResponse: (res: any) => res.data,
      providesTags: ["PartnerOrder"],
    }),

    // 9. Đối tác: Lấy danh sách đơn hàng đến quán
    getPartnerOrders: builder.query<
      OrderDTO[],
      { status?: OrderStatus | "ALL"; search?: string; fulfillmentType?: string; page?: number; limit?: number } | void
    >({
      query: (params) => {
        const queryParams: Record<string, any> = {};
        if (params?.status && params.status !== "ALL") queryParams.status = params.status;
        if (params?.search && params.search.trim()) queryParams.search = params.search.trim();
        if (params?.fulfillmentType && params.fulfillmentType !== "ALL") queryParams.fulfillmentType = params.fulfillmentType;
        if (params?.page) queryParams.page = params.page;
        if (params?.limit) queryParams.limit = params.limit;
        return {
          url: "/api/v1/partner/orders",
          method: "GET",
          params: queryParams,
        };
      },
      transformResponse: (response: ListOrdersResponse) => response.data || [],
      providesTags: ["PartnerOrder"],
    }),

    // 9b. Đối tác: Lấy danh sách đơn hàng có phân trang & meta
    getPartnerOrdersPaged: builder.query<
      {
        orders: OrderDTO[];
        meta: { total: number; page: number; limit: number; totalPages: number };
      },
      { status?: OrderStatus | "ALL"; search?: string; fulfillmentType?: string; page?: number; limit?: number } | void
    >({
      query: (params) => {
        const queryParams: Record<string, any> = {};
        if (params?.status && params.status !== "ALL") queryParams.status = params.status;
        if (params?.search && params.search.trim()) queryParams.search = params.search.trim();
        if (params?.fulfillmentType && params.fulfillmentType !== "ALL") queryParams.fulfillmentType = params.fulfillmentType;
        if (params?.page) queryParams.page = params.page;
        if (params?.limit) queryParams.limit = params.limit;
        return {
          url: "/api/v1/partner/orders",
          method: "GET",
          params: queryParams,
        };
      },
      transformResponse: (response: ListOrdersResponse) => ({
        orders: response.data || [],
        meta: response.meta || { total: 0, page: 1, limit: 20, totalPages: 1 },
      }),
      providesTags: ["PartnerOrder"],
    }),

    // 9c. Đối tác: Đề xuất điều chỉnh số lượng khi thiếu hàng
    proposeOrderAdjustment: builder.mutation<
      OrderDTO,
      { id: string; newQuantity: number; reason?: string }
    >({
      query: ({ id, ...body }) => ({
        url: `/api/v1/partner/orders/${id}/adjustment-propose`,
        method: "POST",
        body,
      }),
      transformResponse: (res: any) => res.data,
      invalidatesTags: (_res, _err, { id }) => ["PartnerOrder", "Order", { type: "Order", id }],
    }),

    // 10. Đối tác: Cập nhật trạng thái đơn (ACCEPTED, REJECTED, COMPLETED)
    updatePartnerOrderStatus: builder.mutation<OrderDTO, { id: string; status: "ACCEPTED" | "REJECTED" | "COMPLETED" }>({
      query: ({ id, status }) => ({
        url: `/api/v1/partner/orders/${id}/status`,
        method: "PATCH",
        body: { status },
      }),
      transformResponse: (response: SingleOrderResponse) => response.data,
      invalidatesTags: (_result, _error, { id }) => [
        "PartnerOrder",
        "Order",
        "Listing",
        "PartnerListing",
        { type: "Order", id },
      ],
    }),
    // 11. Đối tác: Bàn giao món cho khách (xác thực bằng OTP 6 số đối với Store Pickup)
    confirmHandover: builder.mutation<OrderDTO, { id: string; otp?: string; note?: string }>({
      query: ({ id, ...body }) => ({
        url: `/api/v1/partner/orders/${id}/handover`,
        method: "PATCH",
        body,
      }),
      transformResponse: (response: SingleOrderResponse) => response.data,
      invalidatesTags: (_result, _error, { id }) => [
        "PartnerOrder",
        "Order",
        "Listing",
        "PartnerListing",
        { type: "Order", id },
      ],
    }),

    // 12. Khách hàng: Xác nhận đã nhận đủ món (Two-party Confirmation kích hoạt Settlement)
    customerConfirmReceipt: builder.mutation<OrderDTO, { id: string; note?: string }>({
      query: ({ id, ...body }) => ({
        url: `/api/v1/orders/${id}/confirm-receipt`,
        method: "PATCH",
        body,
      }),
      transformResponse: (response: SingleOrderResponse) => response.data,
      invalidatesTags: (_result, _error, { id }) => [
        "PartnerOrder",
        "Order",
        "Listing",
        "PartnerListing",
        { type: "Order", id },
      ],
    }),

    // 13. Cuộc trò chuyện theo đơn hàng (Khách <-> Quán)
    getOrderChat: builder.query<OrderChatThreadDTO, string>({
      query: (orderId) => ({
        url: `/api/v1/communication/orders/${orderId}/chat`,
        method: "GET",
      }),
      transformResponse: (res: any) => res.data,
      providesTags: (_res, _err, id) => [{ type: "Order", id }],
    }),

    // 14. Gửi tin nhắn trong đơn hàng
    sendOrderChatMessage: builder.mutation<OrderChatMessageDTO, { orderId: string; message: string }>({
      query: ({ orderId, message }) => ({
        url: `/api/v1/communication/orders/${orderId}/chat`,
        method: "POST",
        body: { message },
      }),
      transformResponse: (res: any) => res.data,
    }),

    // 15. Ghi nhận sự kiện gọi điện thoại cho đơn hàng
    recordOrderCall: builder.mutation<any, { orderId: string; eventType: string; durationSec?: number }>({
      query: ({ orderId, ...body }) => ({
        url: `/api/v1/communication/orders/${orderId}/call`,
        method: "POST",
        body,
      }),
      transformResponse: (res: any) => res.data,
    }),

    // 16. Đối tác: Xem bảng tổng quan tài chính minh bạch (Ledger / Wallet / Nợ phí tiền mặt)
    getPartnerFinanceSummary: builder.query<PartnerFinanceSummaryDTO, void>({
      query: () => ({
        url: "/api/v1/partner/finance/summary",
        method: "GET",
      }),
      transformResponse: (res: any) => res.data,
      providesTags: ["PartnerOrder"],
    }),

    // 16b. Đối tác: Tra cứu danh sách yêu cầu rút tiền có lọc/phân trang
    getPartnerPayouts: builder.query<
      {
        payouts: any[];
        meta: { total: number; page: number; limit: number; totalPages: number };
      },
      { search?: string; status?: string; fromDate?: string; toDate?: string; page?: number; limit?: number } | void
    >({
      query: (params) => {
        const queryParams: Record<string, any> = {};
        if (params?.search && params.search.trim()) queryParams.search = params.search.trim();
        if (params?.status && params.status !== "ALL") queryParams.status = params.status;
        if (params?.fromDate) queryParams.fromDate = params.fromDate;
        if (params?.toDate) queryParams.toDate = params.toDate;
        if (params?.page) queryParams.page = params.page;
        if (params?.limit) queryParams.limit = params.limit;
        return {
          url: "/api/v1/partner/finance/payouts",
          method: "GET",
          params: queryParams,
        };
      },
      transformResponse: (res: any) => ({
        payouts: res.data || [],
        meta: res.meta || { total: 0, page: 1, limit: 15, totalPages: 1 },
      }),
      providesTags: ["PartnerOrder"],
    }),

    // 17. Đối tác: Gửi yêu cầu rút tiền về tài khoản ngân hàng (Payout)
    requestPayout: builder.mutation<
      any,
      { amount: number; bankName: string; bankAccountNo: string; bankAccountName: string; idempotencyKey?: string }
    >({
      query: (body) => ({
        url: "/api/v1/partner/finance/payout",
        method: "POST",
        body,
      }),
      transformResponse: (res: any) => res.data,
      invalidatesTags: ["PartnerOrder"],
    }),

    // 18. Khách hàng: Lấy đánh giá của đơn hàng
    getOrderReview: builder.query<{ review: any }, string>({
      query: (orderId) => ({
        url: `/api/v1/orders/${orderId}/review`,
        method: "GET",
      }),
      transformResponse: (res: any) => ({ review: res.data }),
      providesTags: (_res, _err, orderId) => [{ type: "Order", id: orderId }],
    }),

    // 19. Khách hàng: Gửi đánh giá sau khi nhận hàng
    createOrderReview: builder.mutation<
      any,
      { orderId: string; rating: number; comment?: string; packagingClean?: boolean }
    >({
      query: ({ orderId, ...body }) => ({
        url: `/api/v1/orders/${orderId}/review`,
        method: "POST",
        body,
      }),
      transformResponse: (res: any) => res.data,
      invalidatesTags: (_res, _err, { orderId }) => [
        { type: "Order", id: orderId },
        "Order",
      ],
    }),

    // 20. Xem danh sách đánh giá của quán
    getPartnerReviews: builder.query<
      { reviews: any[]; summary: { averageRating: string; totalReviews: number; packagingCleanPercentage: number }; meta?: any },
      { partnerId: string; page?: number; limit?: number }
    >({
      query: ({ partnerId, page = 1, limit = 10 }) => ({
        url: `/api/v1/partners/${partnerId}/reviews?page=${page}&limit=${limit}`,
        method: "GET",
      }),
      transformResponse: (res: any) => ({
        reviews: res.data || [],
        summary: res.summary || { averageRating: "5.0", totalReviews: 0, packagingCleanPercentage: 100 },
        meta: res.meta,
      }),
    }),

    // 21. Khách hàng: Gửi báo cáo sự cố ATTP
    createSafetyReport: builder.mutation<
      FoodSafetyReportDTO,
      { orderId: string; issueType: SafetyReportIssueType; description: string; evidenceUrls?: string[] }
    >({
      query: ({ orderId, ...body }) => ({
        url: `/api/v1/orders/${orderId}/safety-report`,
        method: "POST",
        body,
      }),
      transformResponse: (res: any) => res.data,
      invalidatesTags: (_res, _err, { orderId }) => [
        { type: "Order", id: orderId },
        "Order",
      ],
    }),

    // 22. Lấy thông tin sự cố ATTP của đơn
    getOrderSafetyReport: builder.query<FoodSafetyReportDTO | null, string>({
      query: (orderId) => ({
        url: `/api/v1/orders/${orderId}/safety-report`,
        method: "GET",
      }),
      transformResponse: (res: any) => res.data || null,
      providesTags: (_res, _err, orderId) => [{ type: "Order", id: orderId }],
    }),
    // 23. Lấy thông tin VietQR thanh toán tự động cho đơn hàng
    getVietQr: builder.query<VietQrData, string>({
      query: (orderId) => ({
        url: `/api/v1/payments/vietqr/${orderId}`,
        method: "GET",
      }),
      transformResponse: (res: any) => res.data,
      providesTags: (_res, _err, orderId) => [{ type: "Order", id: orderId }],
    }),

    // 24. Xác thực thanh toán trực tiếp qua ngân hàng / xGate
    verifyOrderPayment: builder.mutation<
      { success: boolean; verified: boolean; message: string; result?: any },
      string
    >({
      query: (orderId) => ({
        url: `/api/v1/payments/verify-order/${orderId}`,
        method: "POST",
      }),
      invalidatesTags: (_res, _err, orderId) => [{ type: "Order", id: orderId }],
    }),
  }),
});

export const {
  useEstimateShippingMutation,
  useVerifyCouponMutation,
  useCreateOrderMutation,
  useBargainShippingFeeMutation,
  useRespondBargainMutation,
  useLockOrderMutation,
  useGetMyOrdersQuery,
  useGetOrderByIdQuery,
  useCancelOrderMutation,
  useGetPartnerOrdersQuery,
  useGetPartnerOrdersPagedQuery,
  useGetPartnerDashboardStatsQuery,
  useGetPartnerRevenueAnalyticsQuery,
  useProposeOrderAdjustmentMutation,
  useUpdatePartnerOrderStatusMutation,
  useConfirmHandoverMutation,
  useCustomerConfirmReceiptMutation,
  useGetOrderChatQuery,
  useSendOrderChatMessageMutation,
  useRecordOrderCallMutation,
  useGetPartnerFinanceSummaryQuery,
  useGetPartnerPayoutsQuery,
  useRequestPayoutMutation,
  useGetOrderReviewQuery,
  useCreateOrderReviewMutation,
  useGetPartnerReviewsQuery,
  useCreateSafetyReportMutation,
  useGetOrderSafetyReportQuery,
  useGetVietQrQuery,
  useVerifyOrderPaymentMutation,
} = orderApi;
