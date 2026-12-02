"use client";

import { useEffect, useRef } from "react";

const SESSION_KEY_STORAGE = "foodsaver_discovery_session_key";
const SESSION_USER_STORAGE = "foodsaver_discovery_session_user";
const SEEN_IMPRESSIONS = new Set<string>();

/**
 * Returns a stable discovery sessionKey, automatically rotating when the signed-in user changes
 * so attribution and preferences never leak across accounts on the same device (Spec 1.1 & 5.1).
 */
export function getDiscoverySessionKey(userId?: string | null): string {
  if (typeof window === "undefined") return "ssr_session";
  const normalizedUser = userId || "guest";
  const prevUser = localStorage.getItem(SESSION_USER_STORAGE);
  let key = localStorage.getItem(SESSION_KEY_STORAGE);

  if (!key || prevUser !== normalizedUser) {
    key = `sess_${normalizedUser}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    localStorage.setItem(SESSION_KEY_STORAGE, key);
    localStorage.setItem(SESSION_USER_STORAGE, normalizedUser);
    SEEN_IMPRESSIONS.clear();
  }
  return key;
}

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000";

async function postDiscoveryEvents(payload: {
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
}) {
  try {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    await fetch(`${API_BASE}/api/v1/discovery/events`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
      keepalive: true,
    });
  } catch {
    // Non-blocking telemetry
  }
}

export function trackListingClick({
  requestId,
  sessionKey,
  surface,
  variant,
  listingId,
  rank,
  isPromoted,
  reasonCodes,
}: {
  requestId?: string;
  sessionKey?: string;
  surface?: string;
  variant?: string;
  listingId: string;
  rank?: number;
  isPromoted?: boolean;
  reasonCodes?: string[];
}) {
  if (!requestId || !sessionKey) return;
  const dedupKey = `${requestId}::${listingId}`;
  const hasValidImpression = SEEN_IMPRESSIONS.has(dedupKey);

  postDiscoveryEvents({
    requestId,
    sessionKey,
    surface: surface || "SEARCH",
    variant,
    events: [
      {
        listingId,
        rank: rank || 1,
        eventType: hasValidImpression ? "CLICK" : "FAST_CLICK",
        isPromoted: Boolean(isPromoted),
        reasonCodes,
      },
    ],
  });
}

/**
 * Spec Section 5: Records IMPRESSION once per (requestId, listingId) when >= 50% of card
 * stays continuously visible for >= 1000ms.
 */
export function useListingImpressionObserver({
  requestId,
  sessionKey,
  surface,
  variant,
  listingId,
  rank,
  isPromoted,
  reasonCodes,
}: {
  requestId?: string;
  sessionKey?: string;
  surface?: string;
  variant?: string;
  listingId: string;
  rank?: number;
  isPromoted?: boolean;
  reasonCodes?: string[];
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !requestId || !sessionKey) return;

    const dedupKey = `${requestId}::${listingId}`;
    if (SEEN_IMPRESSIONS.has(dedupKey)) return;

    let timer: ReturnType<typeof setTimeout> | null = null;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
          if (!timer && !SEEN_IMPRESSIONS.has(dedupKey)) {
            timer = setTimeout(() => {
              if (!SEEN_IMPRESSIONS.has(dedupKey)) {
                SEEN_IMPRESSIONS.add(dedupKey);
                postDiscoveryEvents({
                  requestId,
                  sessionKey,
                  surface: surface || "SEARCH",
                  variant,
                  events: [
                    {
                      listingId,
                      rank: rank || 1,
                      eventType: "IMPRESSION",
                      isPromoted: Boolean(isPromoted),
                      visibleMs: 1000,
                      reasonCodes,
                    },
                  ],
                });
              }
            }, 1000);
          }
        } else if (timer) {
          clearTimeout(timer);
          timer = null;
        }
      },
      { threshold: [0.5] }
    );

    observer.observe(el);
    return () => {
      if (timer) clearTimeout(timer);
      observer.disconnect();
    };
  }, [requestId, sessionKey, surface, variant, listingId, rank, isPromoted, reasonCodes]);

  return ref;
}
