import { baseApi } from "./baseApi";

export interface PartnerTelegramStatus {
  connected: boolean;
  notifyEnabled: boolean;
  telegramChatIdMasked: string | null;
  telegramUsername: string | null;
  telegramChatTitle: string | null;
  telegramConnectedAt: string | null;
  botConfigured: boolean;
  botUsername: string | null;
  connectToken: string | null;
  privateDeepLink: string | null;
  groupDeepLink: string | null;
  qrDataUrl: string | null;
}

export const telegramApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPartnerTelegramStatus: builder.query<PartnerTelegramStatus, void>({
      query: () => ({
        url: "/api/v1/telegram/partner/status",
        method: "GET",
      }),
      transformResponse: (res: any) => res.data,
      providesTags: ["PartnerProfile"],
    }),

    regenerateTelegramToken: builder.mutation<
      { connectToken: string; privateDeepLink: string | null; groupDeepLink: string | null; qrDataUrl: string | null },
      void
    >({
      query: () => ({
        url: "/api/v1/telegram/partner/token",
        method: "POST",
      }),
      transformResponse: (res: any) => res.data,
      invalidatesTags: ["PartnerProfile"],
    }),

    togglePartnerTelegramNotify: builder.mutation<{ notifyEnabled: boolean }, { enabled: boolean }>({
      query: (body) => ({
        url: "/api/v1/telegram/partner/toggle",
        method: "PATCH",
        body,
      }),
      transformResponse: (res: any) => res.data,
      invalidatesTags: ["PartnerProfile"],
    }),

    sendPartnerTelegramTest: builder.mutation<{ sent: boolean }, void>({
      query: () => ({
        url: "/api/v1/telegram/partner/test",
        method: "POST",
      }),
      transformResponse: (res: any) => res.data,
    }),

    disconnectPartnerTelegram: builder.mutation<{ disconnected: boolean }, void>({
      query: () => ({
        url: "/api/v1/telegram/partner/disconnect",
        method: "DELETE",
      }),
      transformResponse: (res: any) => res.data,
      invalidatesTags: ["PartnerProfile"],
    }),
  }),
});

export const {
  useGetPartnerTelegramStatusQuery,
  useRegenerateTelegramTokenMutation,
  useTogglePartnerTelegramNotifyMutation,
  useSendPartnerTelegramTestMutation,
  useDisconnectPartnerTelegramMutation,
} = telegramApi;
