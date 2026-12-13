import { baseApi } from "./baseApi";
import { FoodCategory, ListingDTO } from "@/types/contract";

export type DiscoverySortBy =
  | "FOR_YOU"
  | "NEAREST"
  | "PRICE_ASC"
  | "PRICE_DESC"
  | "EXPIRY"
  | "BEST_SELLER"
  | "URGENCY"
  | "NEWEST";

export interface DiscoveryFeedParams {
  search?: string;
  category?: FoodCategory | "ALL";
  lat?: number;
  lng?: number;
  areaKey?: string;
  radiusKm?: number;
  quantity?: number;
  maxTotalPrice?: number;
  ltTotalPrice?: number;
  maxUnitPrice?: number;
  strictVegetarian?: boolean;
  preferVegetarian?: boolean;
  excludeAllergens?: string;
  urgentOnly?: boolean;
  sortBy?: DiscoverySortBy;
  variant?: string;
  surface?: "HOME" | "SEARCH" | "MAP" | "CHAT";
  sessionKey?: string;
  page?: number;
  limit?: number;
}

export interface RelaxationSuggestion {
  type: string;
  field: string | null;
  suggestedValue?: any;
  currentValue?: any;
  deltaVnd?: number;
  matchCount: number;
  message: string;
}

export interface DiscoveryFeedData {
  items: ListingDTO[];
  requestId: string;
  sessionKey: string;
  rankingVersion: string;
  variant: string;
  sortBy: string;
  locationMeta: {
    hasOrigin: boolean;
    isEstimatedLocation: boolean;
    lat: number | null;
    lng: number | null;
    areaKey: string | null;
    locationLabel: string;
  };
  reasonSummary: Record<string, number>;
  relaxationSuggestions: RelaxationSuggestion[];
  latencyMs: number;
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface SearchSuggestionKeyword {
  text: string;
  label: string;
  matchCount: number;
  type: "POPULAR" | "SUGGESTION" | "NEAR_MATCH";
}

export interface SearchSuggestionCategory {
  id: FoodCategory;
  label: string;
  matchCount: number;
}

export interface SearchSuggestionListing {
  id: string;
  title: string;
  category: FoodCategory;
  originalPrice: number;
  discountPrice: number;
  quantity: number;
  unit: string;
  imageUrl: string;
  partnerName: string;
  branchName?: string | null;
  distanceKm?: number;
  matchScore?: number;
  matchType?: string;
}

export interface SearchSuggestionsData {
  query: string;
  didYouMean: string | null;
  totalMatches?: number;
  keywords: SearchSuggestionKeyword[];
  categories: SearchSuggestionCategory[];
  listings: SearchSuggestionListing[];
}

export interface UserPreferenceDTO {
  userId?: string;
  preferredCategories: FoodCategory[];
  preferVegetarian: boolean;
  strictVegetarian: boolean;
  allergens: string[];
  defaultRadiusKm: number;
  maxBudgetVnd: number | null;
  travelMode: "WALKING" | "MOTORBIKE" | "DRIVING";
}

export const discoveryApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getDiscoveryFeed: builder.query<DiscoveryFeedData, DiscoveryFeedParams | void>({
      query: (params) => {
        const queryParams: Record<string, any> = {};
        if (params) {
          Object.entries(params).forEach(([k, v]) => {
            if (v !== undefined && v !== null && v !== "" && v !== "ALL") {
              queryParams[k] = v;
            }
          });
        }
        return {
          url: "/api/v1/discovery/feed",
          method: "GET",
          params: queryParams,
        };
      },
      transformResponse: (res: { data: DiscoveryFeedData }) => res.data,
      providesTags: ["Discovery", "Listing"],
    }),

    getDiscoverySuggestions: builder.query<
      SearchSuggestionsData,
      { q?: string; lat?: number; lng?: number; limit?: number } | void
    >({
      query: (params) => {
        const queryParams: Record<string, any> = {};
        if (params) {
          if (params.q !== undefined && params.q !== "") queryParams.q = params.q;
          if (params.lat !== undefined) queryParams.lat = params.lat;
          if (params.lng !== undefined) queryParams.lng = params.lng;
          if (params.limit !== undefined) queryParams.limit = params.limit;
        }
        return {
          url: "/api/v1/discovery/suggestions",
          method: "GET",
          params: queryParams,
        };
      },
      transformResponse: (res: { data: SearchSuggestionsData }) => res.data,
      providesTags: ["Listing"],
    }),

    recordDiscoveryEvents: builder.mutation<
      { recordedCount: number; skippedCount: number },
      {
        requestId: string;
        sessionKey: string;
        surface: string;
        variant?: string;
        events: Array<{
          listingId: string;
          rank: number;
          eventType: "IMPRESSION" | "CLICK" | "FAST_CLICK" | "DETAIL_VIEW" | "CHECKOUT_START";
          isPromoted?: boolean;
          visibleMs?: number;
          reasonCodes?: string[];
        }>;
      }
    >({
      query: (body) => ({
        url: "/api/v1/discovery/events",
        method: "POST",
        body,
      }),
      transformResponse: (res: { data: { recordedCount: number; skippedCount: number } }) => res.data,
    }),

    getUserPreferences: builder.query<UserPreferenceDTO, void>({
      query: () => ({
        url: "/api/v1/users/me/preferences",
        method: "GET",
      }),
      transformResponse: (res: { data: UserPreferenceDTO }) => res.data,
      providesTags: ["UserPreference"],
    }),

    updateUserPreferences: builder.mutation<UserPreferenceDTO, Partial<UserPreferenceDTO>>({
      query: (body) => ({
        url: "/api/v1/users/me/preferences",
        method: "PUT",
        body,
      }),
      transformResponse: (res: { data: UserPreferenceDTO }) => res.data,
      invalidatesTags: ["UserPreference", "Discovery"],
    }),

    resetUserPreferences: builder.mutation<UserPreferenceDTO, void>({
      query: () => ({
        url: "/api/v1/users/me/preferences",
        method: "DELETE",
      }),
      transformResponse: (res: { data: UserPreferenceDTO }) => res.data,
      invalidatesTags: ["UserPreference", "Discovery"],
    }),
  }),
});

export const {
  useGetDiscoveryFeedQuery,
  useGetDiscoverySuggestionsQuery,
  useRecordDiscoveryEventsMutation,
  useGetUserPreferencesQuery,
  useUpdateUserPreferencesMutation,
  useResetUserPreferencesMutation,
} = discoveryApi;
