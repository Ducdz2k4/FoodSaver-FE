import { baseApi } from "../baseApi";

export interface DashboardMetricsResponse {
  success: boolean;
  data: {
    periodLabel: string;
    businessDateVn: string;
    timezone: string;
    asOf: string;
    errors?: Record<string, string>;
    kpi: {
      gmv: number;
      platformFeeNet: number;
      customerPaidTotal: number;
      shippingFeeTotal: number;
      discountTotal: number;
      totalRevenue: number;
      totalMealsRescued: number;
      completedOrdersCount: number;
      totalSavedByUsers: number;
      missingReferencePriceCount: number;
      activeListingsCount: number;
      verifiedPartnersCount: number;
      suspendedPartnersCount: number;
      pendingPartnersCount: number;
      openSafetyReportsCount: number;
      pendingPayoutsCount: number;
      totalUsersCount: number;
    };
    recentActivity: Array<{
      id: string;
      orderNumber: string;
      customerName: string;
      customerEmail: string;
      listingTitle: string;
      listingImage?: string | null;
      amount: number;
      merchandiseTotal: number;
      serviceFee: number;
      shippingFee: number;
      status: string;
      createdAt: string;
      businessDateVn: string;
    }>;
  };
}

export interface ESGReportsResponse {
  success: boolean;
  data: {
    snapshotAt: string;
    timezone: string;
    filters: {
      year: string;
      fromMonth: string | null;
      toMonth: string | null;
    };
    summary: {
      completedOrdersCount: number;
      totalPortions: number;
      totalKgRescued: number;
      totalCo2Avoided: number;
      totalSavedMoney: number;
      treesEquivalent: number;
      missingReferencePriceCount: number;
      missingReferencePortions: number;
    };
    assumptions: {
      version: string;
      kgPerPortion: number;
      co2KgPerKg: number;
      treesCo2DividerKg: number;
      roundingRule: string;
      note: string;
    };
    monthlyBreakdown: Array<{
      month: string;
      ordersCount: number;
      portions: number;
      kg: number;
      co2: number;
      treesEquivalent: number;
      saved: number;
      missingReferencePriceCount: number;
    }>;
  };
}

export interface SystemSettingsHistoryItem {
  id: string;
  name: string;
  percentage: number;
  isActive: boolean;
  version: number;
  effectiveFrom: string;
  effectiveTo: string | null;
  updatedBy: string | null;
  changeReason: string | null;
  minPayoutAmount: number;
  maintenanceMode: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SystemSettingsDTO {
  appName: string;
  adminEmail: string;
  supportHotline: string;
  platformFeePercentage: number;
  minPayoutAmount: number;
  maintenanceMode: boolean;
  partnerWalletAutomation?: boolean;
  version: number;
  effectiveFrom?: string | null;
  updatedBy?: string | null;
  updatedAt?: string | null;
  history?: SystemSettingsHistoryItem[];
}

export interface PublicSettingsDTO {
  appName: string;
  adminEmail: string;
  supportHotline: string;
  maintenanceMode: boolean;
  minPayoutAmount: number;
}

export type ServiceHealthStatus = "HEALTHY" | "DEGRADED" | "UNAVAILABLE" | "UNMEASURED";

export interface SystemHealthServiceItem {
  key: string;
  name: string;
  status: ServiceHealthStatus;
  statusLabel: string;
  latencyMs: number | null;
  observedAt: string;
  message: string;
  impactedCapabilities: string[];
}

export interface SystemHealthResponse {
  overallStatus: ServiceHealthStatus;
  observedAt: string;
  uptimeSeconds: number;
  services: SystemHealthServiceItem[];
}

export const adminDashboardApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAdminDashboardMetrics: builder.query<DashboardMetricsResponse["data"], void>({
      query: () => ({
        url: "/api/v1/admin/dashboard",
        method: "GET",
      }),
      transformResponse: (res: DashboardMetricsResponse) => res.data,
      providesTags: ["Admin", "Order", "Listing"],
    }),

    getAdminESGReports: builder.query<
      ESGReportsResponse["data"],
      { year?: string; fromMonth?: string; toMonth?: string } | void
    >({
      query: (params) => {
        const qp: Record<string, string> = {};
        if (params?.year && params.year !== "ALL") qp.year = params.year;
        if (params?.fromMonth) qp.fromMonth = params.fromMonth;
        if (params?.toMonth) qp.toMonth = params.toMonth;
        return {
          url: "/api/v1/admin/reports",
          method: "GET",
          params: qp,
        };
      },
      transformResponse: (res: ESGReportsResponse) => res.data,
      providesTags: ["Admin", "Order"],
    }),

    getAdminSettings: builder.query<SystemSettingsDTO, void>({
      query: () => ({
        url: "/api/v1/admin/settings",
        method: "GET",
      }),
      transformResponse: (res: { success: boolean; data: SystemSettingsDTO }) => res.data,
      providesTags: ["Admin", "Setting"],
    }),

    getPublicSettings: builder.query<PublicSettingsDTO, void>({
      query: () => ({
        url: "/api/v1/public/settings",
        method: "GET",
      }),
      transformResponse: (res: { success: boolean; data: PublicSettingsDTO }) => res.data,
      providesTags: ["Setting"],
    }),

    updateAdminSettings: builder.mutation<
      SystemSettingsDTO,
      Partial<SystemSettingsDTO> & { changeReason?: string; expectedVersion?: number; walletPreviewConfirmed?: boolean }
    >({
      query: (body) => ({
        url: "/api/v1/admin/settings",
        method: "PUT",
        body,
      }),
      transformResponse: (res: { success: boolean; data: SystemSettingsDTO }) => res.data,
      invalidatesTags: ["Admin", "Setting"],
    }),

    getAdminSystemHealth: builder.query<SystemHealthResponse, void>({
      query: () => ({
        url: "/api/v1/admin/health",
        method: "GET",
      }),
      transformResponse: (res: { success: boolean; data: SystemHealthResponse }) => res.data,
      providesTags: ["SystemHealth"],
    }),

    getAdminDiscoveryMetrics: builder.query<
      any,
      { days?: number; surface?: string; variant?: string; areaKey?: string } | void
    >({
      query: (params) => ({
        url: "/api/v1/admin/analytics/discovery-metrics",
        method: "GET",
        params: params || {},
      }),
      transformResponse: (res: { data: any }) => res.data,
      providesTags: ["AdminAnalytics"],
    }),

    runAdminAbBenchmark: builder.mutation<any, void>({
      query: () => ({
        url: "/api/v1/admin/analytics/evaluate-ab",
        method: "POST",
      }),
      transformResponse: (res: { data: any }) => res.data,
    }),

    getAdminRescueAudit: builder.query<
      { proposals: any[]; meta: { total: number; page: number; limit: number; totalPages: number } },
      { page?: number; limit?: number; status?: string } | void
    >({
      query: (params) => ({
        url: "/api/v1/admin/analytics/rescue-audit",
        method: "GET",
        params: params || {},
      }),
      transformResponse: (res: any) => ({
        proposals: res.data || [],
        meta: res.meta || { total: 0, page: 1, limit: 30, totalPages: 1 },
      }),
      providesTags: ["AdminAnalytics"],
    }),
  }),
});

export const {
  useGetAdminDashboardMetricsQuery,
  useGetAdminESGReportsQuery,
  useGetAdminSettingsQuery,
  useGetPublicSettingsQuery,
  useUpdateAdminSettingsMutation,
  useGetAdminSystemHealthQuery,
  useGetAdminDiscoveryMetricsQuery,
  useRunAdminAbBenchmarkMutation,
  useGetAdminRescueAuditQuery,
} = adminDashboardApi;
