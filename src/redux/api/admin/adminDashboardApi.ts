import { baseApi } from "../baseApi";

export interface DashboardMetricsResponse {
  success: boolean;
  data: {
    kpi: {
      totalRevenue: number;
      totalMealsRescued: number;
      totalSavedByUsers: number;
      activeListingsCount: number;
      verifiedPartnersCount: number;
      pendingPartnersCount: number;
      totalUsersCount: number;
    };
    recentActivity: Array<{
      id: string;
      orderNumber: string;
      customerName: string;
      customerEmail: string;
      listingTitle: string;
      amount: number;
      status: string;
      createdAt: string;
    }>;
  };
}

export interface ESGReportsResponse {
  success: boolean;
  data: {
    summary: {
      totalKgRescued: number;
      totalCo2Avoided: number;
      totalSavedMoney: number;
      treesEquivalent: number;
    };
    monthlyBreakdown: Array<{
      month: string;
      kg: number;
      co2: number;
      saved: number;
    }>;
  };
}

export interface SystemSettingsDTO {
  appName: string;
  adminEmail: string;
  supportHotline: string;
  platformFeePercentage: number;
  minPayoutAmount: number;
  maintenanceMode: boolean;
  updatedAt?: string;
}

export interface SystemSettingsResponse {
  success: boolean;
  data: SystemSettingsDTO;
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

    getAdminESGReports: builder.query<ESGReportsResponse["data"], void>({
      query: () => ({
        url: "/api/v1/admin/reports",
        method: "GET",
      }),
      transformResponse: (res: ESGReportsResponse) => res.data,
      providesTags: ["Admin", "Order"],
    }),

    getAdminSettings: builder.query<SystemSettingsDTO, void>({
      query: () => ({
        url: "/api/v1/admin/settings",
        method: "GET",
      }),
      transformResponse: (res: SystemSettingsResponse) => res.data,
      providesTags: ["Admin"],
    }),

    updateAdminSettings: builder.mutation<SystemSettingsDTO, Partial<SystemSettingsDTO>>({
      query: (body) => ({
        url: "/api/v1/admin/settings",
        method: "PUT",
        body,
      }),
      transformResponse: (res: SystemSettingsResponse) => res.data,
      invalidatesTags: ["Admin"],
    }),
  }),
});

export const {
  useGetAdminDashboardMetricsQuery,
  useGetAdminESGReportsQuery,
  useGetAdminSettingsQuery,
  useUpdateAdminSettingsMutation,
} = adminDashboardApi;
