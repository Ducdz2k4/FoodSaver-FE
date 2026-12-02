import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { RootState } from "../store";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000";

const baseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL,
  prepareHeaders: (headers, { getState }) => {
    let token: string | null = null;
    try {
      token = (getState() as RootState).auth?.token || null;
    } catch {
      // Use local storage below when the Redux store is unavailable.
    }

    if (!token && typeof window !== "undefined") token = localStorage.getItem("token");
    if (token) headers.set("Authorization", `Bearer ${token}`);
    return headers;
  },
});

export const baseApi = createApi({
  reducerPath: "api",
  baseQuery,
  tagTypes: [
    "User",
    "Admin",
    "Item",
    "Setting",
    "AdminUsers",
    "UserProfile",
    "Listing",
    "PartnerListing",
    "Order",
    "PartnerOrder",
    "PartnerProfile",
    "Notification",
    "AdminListings",
    "SystemHealth",
    "Favorite",
    "Recipe",
    "MealPlan",
    "CommunityPost",
    "CommunityComment",
    "ChatSession",
    "Discovery",
    "RescueProposal",
    "UserPreference",
    "AdminAnalytics",
  ],
  endpoints: () => ({}),
});
