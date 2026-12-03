import { baseApi } from "./baseApi";
import { PartnerProfileDTO, PartnerBranchDTO, BusinessType } from "@/types/contract";

export interface PartnerBranchInput {
  id?: string;
  branchName: string;
  phone: string;
  address: string;
  lat: number;
  lng: number;
  businessLicenseUrl?: string | null;
  foodSafetyCertUrl?: string | null;
  isHeadquarters?: boolean;
  isOpen?: boolean;
}

export interface ApplyPartnerPayload {
  businessName: string;
  businessLicenseNo: string;
  businessLicenseUrl: string;
  foodSafetyCertUrl: string;
  businessType: BusinessType;
  customBusinessType?: string;
  address: string;
  lat: number;
  lng: number;
  phone: string;
  branches?: PartnerBranchInput[];
}

export interface SinglePartnerResponse {
  success: boolean;
  message: string;
  data: PartnerProfileDTO;
}

export interface ListPartnersResponse {
  success: boolean;
  message: string;
  data: PartnerProfileDTO[];
}

export interface UpdatePartnerPayload {
  businessName?: string;
  phone?: string;
  address?: string;
  lat?: number;
  lng?: number;
  defaultPickupStart?: string;
  defaultPickupEnd?: string;
  pickupInstructions?: string;
  isOpen?: boolean;
}

export interface PartnerReviewItem {
  id: string;
  rating: number;
  comment?: string;
  packagingClean?: boolean;
  replyText?: string;
  repliedAt?: string;
  createdAt: string;
  customer?: {
    fullName: string;
    avatar?: string;
  };
  order?: {
    orderNumber: string;
    listing?: {
      title: string;
      imageUrls?: string | string[];
    };
  };
}

export interface PartnerReviewsResponse {
  reviews: PartnerReviewItem[];
  total: number;
  avgRating: number | null;
  totalReviews: number;
  unrepliedCount?: number;
  ratingDistribution?: Record<number, number>;
  packagingCleanPercentage?: number | null;
  page: number;
  limit: number;
  totalPages: number;
}

export const partnerApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // 1. User: Nộp hoặc sửa lại hồ sơ đối tác
    applyPartner: builder.mutation<PartnerProfileDTO, ApplyPartnerPayload>({
      query: (body) => ({
        url: "/api/v1/partners/apply",
        method: "POST",
        body,
      }),
      transformResponse: (response: SinglePartnerResponse) => response.data,
      invalidatesTags: ["PartnerProfile", "User", "UserProfile"],
    }),

    // 2. User: Lấy thông tin hồ sơ đối tác của mình
    getMyPartnerProfile: builder.query<PartnerProfileDTO, void>({
      query: () => ({
        url: "/api/v1/partners/me",
        method: "GET",
      }),
      transformResponse: (response: SinglePartnerResponse) => response.data,
      providesTags: ["PartnerProfile"],
    }),

    // 8. Partner: Cập nhật cài đặt cửa hàng
    updateMyPartnerProfile: builder.mutation<PartnerProfileDTO, UpdatePartnerPayload>({
      query: (body) => ({
        url: "/api/v1/partners/me",
        method: "PUT",
        body,
      }),
      transformResponse: (response: SinglePartnerResponse) => response.data,
      invalidatesTags: ["PartnerProfile"],
    }),

    // 9. Partner: Lấy danh sách đánh giá từ khách hàng
    getMyPartnerReviews: builder.query<
      PartnerReviewsResponse,
      { page?: number; limit?: number; search?: string; rating?: number; unrepliedOnly?: boolean } | void
    >({
      query: (params) => ({
        url: "/api/v1/partners/me/reviews",
        method: "GET",
        params: params || {},
      }),
      transformResponse: (response: any) => response.data,
      providesTags: ["PartnerProfile"],
    }),

    // 9b. Partner: Phản hồi đánh giá của khách hàng (Store Reply)
    replyPartnerReview: builder.mutation<PartnerReviewItem, { reviewId: string; replyText: string }>({
      query: ({ reviewId, replyText }) => ({
        url: `/api/v1/partners/me/reviews/${reviewId}/reply`,
        method: "POST",
        body: { replyText },
      }),
      transformResponse: (response: any) => response.data,
      invalidatesTags: ["PartnerProfile"],
    }),

    // 3. Admin: Lấy danh sách hồ sơ đối tác đang chờ duyệt
    getPendingPartners: builder.query<PartnerProfileDTO[], void>({
      query: () => ({
        url: "/api/v1/admin/partners/pending",
        method: "GET",
      }),
      transformResponse: (response: ListPartnersResponse) => response.data || [],
      providesTags: ["PartnerProfile"],
    }),

    // 3b. Admin: Lấy danh sách toàn bộ hồ sơ đối tác (hỗ trợ filter status, suspended, search)
    getAllPartners: builder.query<
      {
        partners: PartnerProfileDTO[];
        counts?: { total: number; pending: number; verified: number; rejected: number; suspended: number };
      },
      { status?: string; suspended?: boolean; search?: string } | void
    >({
      query: (params) => {
        const queryParams: Record<string, any> = {};
        if (params?.status && params.status !== "ALL") queryParams.status = params.status;
        if (params?.suspended !== undefined) queryParams.suspended = String(params.suspended);
        if (params?.search && params.search.trim()) queryParams.search = params.search.trim();
        return {
          url: "/api/v1/admin/partners",
          method: "GET",
          params: queryParams,
        };
      },
      transformResponse: (response: any) => ({
        partners: response.data || [],
        counts: response.meta?.counts,
      }),
      providesTags: ["PartnerProfile"],
    }),

    // 4. Admin: Phê duyệt hoặc từ chối hồ sơ (kèm expectedVersion & danh sách mục cần sửa)
    verifyPartner: builder.mutation<
      PartnerProfileDTO,
      {
        id: string;
        status: "VERIFIED" | "REJECTED";
        rejectionReason?: string;
        requiredFixFields?: string[];
        expectedVersion?: number;
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/api/v1/admin/partners/${id}/verify`,
        method: "PATCH",
        body,
      }),
      transformResponse: (response: SinglePartnerResponse) => response.data,
      invalidatesTags: ["PartnerProfile", "User", "UserProfile", "Admin"],
    }),

    // 4b. Admin: Tạm đình chỉ quyền bán hậu kiểm
    suspendPartner: builder.mutation<
      { partner: PartnerProfileDTO; activeOpenOrdersCount: number; activeOpenOrders: any[] },
      {
        id: string;
        reason: string;
        scope?: "ALL_SALES" | "NEW_LISTINGS" | "CASH_ORDERS";
        canRestoreRole?: "ADMIN" | "SYS_ADMIN";
        expectedVersion?: number;
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/api/v1/admin/partners/${id}/suspend`,
        method: "PATCH",
        body,
      }),
      transformResponse: (response: any) => response.data,
      invalidatesTags: ["PartnerProfile", "Admin", "AdminListings"],
    }),

    // 4c. Admin: Khôi phục quyền bán sau hậu kiểm
    restorePartner: builder.mutation<
      { partner: PartnerProfileDTO; remainingBlockedListings: any[] },
      { id: string; reason?: string; expectedVersion?: number }
    >({
      query: ({ id, ...body }) => ({
        url: `/api/v1/admin/partners/${id}/restore`,
        method: "PATCH",
        body,
      }),
      transformResponse: (response: any) => response.data,
      invalidatesTags: ["PartnerProfile", "Admin", "AdminListings"],
    }),

    // 5. User: Theo dõi hoặc bỏ theo dõi quán (Follow Partner)
    toggleFollowPartner: builder.mutation<{ isFollowing: boolean; followerCount: number }, string>({
      query: (partnerId) => ({
        url: `/api/v1/partners/${partnerId}/follow`,
        method: "POST",
      }),
      transformResponse: (response: any) => response.data,
      invalidatesTags: ["PartnerProfile"],
    }),

    // 6. User: Kiểm tra trạng thái theo dõi quán
    getFollowStatus: builder.query<{ isFollowing: boolean; followerCount: number }, string>({
      query: (partnerId) => ({
        url: `/api/v1/partners/${partnerId}/follow-status`,
        method: "GET",
      }),
      transformResponse: (response: any) => response.data,
      providesTags: (_res, _err, partnerId) => [{ type: "PartnerProfile", id: partnerId }],
    }),

    // 7. User: Danh sách quán đang theo dõi
    getFollowedPartners: builder.query<any[], void>({
      query: () => ({
        url: "/api/v1/users/me/followed-partners",
        method: "GET",
      }),
      transformResponse: (response: any) => response.data || [],
      providesTags: ["PartnerProfile"],
    }),

    // 8. Partner: Thêm chi nhánh
    addMyBranch: builder.mutation<PartnerBranchDTO, PartnerBranchInput>({
      query: (body) => ({
        url: "/api/v1/partners/me/branches",
        method: "POST",
        body,
      }),
      transformResponse: (response: { data: PartnerBranchDTO }) => response.data,
      invalidatesTags: ["PartnerProfile"],
    }),

    // 9. Partner: Cập nhật chi nhánh
    updateMyBranch: builder.mutation<
      PartnerBranchDTO,
      { branchId: string; body: Partial<PartnerBranchInput> }
    >({
      query: ({ branchId, body }) => ({
        url: `/api/v1/partners/me/branches/${branchId}`,
        method: "PATCH",
        body,
      }),
      transformResponse: (response: { data: PartnerBranchDTO }) => response.data,
      invalidatesTags: ["PartnerProfile", "PartnerListing", "Listing"],
    }),

    // 10. Partner: Ngưng hoạt động chi nhánh
    deleteMyBranch: builder.mutation<PartnerBranchDTO, string>({
      query: (branchId) => ({
        url: `/api/v1/partners/me/branches/${branchId}`,
        method: "DELETE",
      }),
      transformResponse: (response: { data: PartnerBranchDTO }) => response.data,
      invalidatesTags: ["PartnerProfile"],
    }),
  }),
});

export const {
  useApplyPartnerMutation,
  useGetMyPartnerProfileQuery,
  useGetPendingPartnersQuery,
  useGetAllPartnersQuery,
  useVerifyPartnerMutation,
  useSuspendPartnerMutation,
  useRestorePartnerMutation,
  useToggleFollowPartnerMutation,
  useGetFollowStatusQuery,
  useGetFollowedPartnersQuery,
  useUpdateMyPartnerProfileMutation,
  useGetMyPartnerReviewsQuery,
  useReplyPartnerReviewMutation,
  useAddMyBranchMutation,
  useUpdateMyBranchMutation,
  useDeleteMyBranchMutation,
} = partnerApi;
