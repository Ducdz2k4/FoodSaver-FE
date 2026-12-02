import { baseApi } from "../baseApi";
import {
  ListUsersQuery,
  ListUsersResponse,
  SingleUserResponse,
  CreateUserPayload,
  UpdateUserPayload,
  UpdateUserStatusPayload,
  UpdateUserRolePayload,
} from "@/types/admin";

export const adminUserApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getUsers: builder.query<ListUsersResponse, ListUsersQuery | void>({
      query: (params) => {
        const queryParams: Record<string, string | number> = {};
        if (params?.page) queryParams.page = params.page;
        if (params?.limit) queryParams.limit = params.limit;
        if (params?.search && params.search.trim()) {
          queryParams.search = params.search.trim();
        }
        if (params?.role && params.role !== "ALL") {
          queryParams.role = params.role;
        }
        if (params?.status && params.status !== "ALL") {
          queryParams.status = params.status;
        }
        if (params?.partnerCapability && params.partnerCapability !== "ALL") {
          queryParams.partnerCapability = params.partnerCapability;
        }

        return {
          url: "/api/v1/users",
          method: "GET",
          params: queryParams,
        };
      },
      providesTags: (result) =>
        result?.data
          ? [
              ...result.data.map(({ id }) => ({
                type: "AdminUsers" as const,
                id,
              })),
              { type: "AdminUsers", id: "LIST" },
            ]
          : [{ type: "AdminUsers", id: "LIST" }],
    }),

    getUserById: builder.query<SingleUserResponse, string>({
      query: (id) => `/api/v1/users/${id}`,
      providesTags: (_result, _error, id) => [{ type: "AdminUsers", id }],
    }),

    getUserAuditLogs: builder.query<any[], string>({
      query: (id) => `/api/v1/users/${id}/audit-logs`,
      transformResponse: (res: any) => res.data || [],
      providesTags: (_result, _error, id) => [{ type: "AdminUsers", id }],
    }),

    createUser: builder.mutation<SingleUserResponse, CreateUserPayload>({
      query: (body) => ({
        url: "/api/v1/users",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "AdminUsers", id: "LIST" }, "Admin"],
    }),

    updateUser: builder.mutation<SingleUserResponse, UpdateUserPayload>({
      query: ({ id, ...body }) => ({
        url: `/api/v1/users/${id}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "AdminUsers", id },
        { type: "AdminUsers", id: "LIST" },
        "Admin",
      ],
    }),

    updateUserStatus: builder.mutation<SingleUserResponse, UpdateUserStatusPayload>({
      query: ({ id, status, reason }) => ({
        url: `/api/v1/users/${id}/status`,
        method: "PATCH",
        body: { status, reason },
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "AdminUsers", id },
        { type: "AdminUsers", id: "LIST" },
        "Admin",
      ],
    }),

    updateUserRole: builder.mutation<SingleUserResponse, UpdateUserRolePayload>({
      query: ({ id, role, reason }) => ({
        url: `/api/v1/users/${id}/role`,
        method: "PATCH",
        body: { role, reason },
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "AdminUsers", id },
        { type: "AdminUsers", id: "LIST" },
        "Admin",
      ],
    }),

    deleteUser: builder.mutation<
      { success: boolean; message: string; data: { id: string; softDeleted?: boolean } },
      { id: string; reason?: string } | string
    >({
      query: (arg) => {
        const id = typeof arg === "string" ? arg : arg.id;
        const reason = typeof arg === "string" ? undefined : arg.reason;
        return {
          url: `/api/v1/users/${id}`,
          method: "DELETE",
          body: reason ? { reason } : undefined,
        };
      },
      invalidatesTags: (_result, _error, arg) => {
        const id = typeof arg === "string" ? arg : arg.id;
        return [{ type: "AdminUsers", id }, { type: "AdminUsers", id: "LIST" }, "Admin"];
      },
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetUsersQuery,
  useLazyGetUsersQuery,
  useGetUserByIdQuery,
  useGetUserAuditLogsQuery,
  useLazyGetUserAuditLogsQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useUpdateUserStatusMutation,
  useUpdateUserRoleMutation,
  useDeleteUserMutation,
} = adminUserApi;
