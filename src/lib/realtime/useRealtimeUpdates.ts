"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  limitToLast,
  onChildAdded,
  onValue,
  query,
  ref,
} from "firebase/database";
import { getFirebaseClient } from "@/lib/firebase/client";
import type { SessionActorClient } from "@/lib/i18n/LocaleContext";
import type {
  RealtimeConnectionState,
  RealtimeNotificationEvent,
} from "./events";

export const REALTIME_REFRESH_EVENT = "mandisetu:realtime-refresh";

export interface UiNotificationItem extends RealtimeNotificationEvent {
  read: boolean;
}

/**
 * Central role-scoped Firebase Realtime Database subscription hook.
 * Subscribes only to permitted paths for the authenticated user, tracks
 * `.info/connected`, deduplicates events, and debounces UI refresh signals.
 */
export function useRealtimeChannel(actor: SessionActorClient | null) {
  const [connectionState, setConnectionState] =
    useState<RealtimeConnectionState>("demo");
  const [notifications, setNotifications] = useState<UiNotificationItem[]>([]);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wasDisconnectedRef = useRef(false);

  const triggerDebouncedRefresh = useCallback(
    (detail?: RealtimeNotificationEvent) => {
      if (typeof window === "undefined") return;
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        window.dispatchEvent(
          new CustomEvent(REALTIME_REFRESH_EVENT, { detail })
        );
      }, 450);
    },
    []
  );

  useEffect(() => {
    if (!actor || actor.isDemoSession) {
      setConnectionState("demo");
      return;
    }

    const fb = getFirebaseClient();
    if (!fb.configured || !fb.database) {
      setConnectionState("offline");
      return;
    }

    const db = fb.database;
    const mountTimestamp = Date.now() - 2000;
    const unsubs: Array<() => void> = [];

    // 1. Monitor RTDB .info/connected state
    const connectedRef = ref(db, ".info/connected");
    const unsubConn = onValue(
      connectedRef,
      (snap) => {
        const connected = snap.val() === true;
        if (connected) {
          setConnectionState("live");
          if (wasDisconnectedRef.current) {
            wasDisconnectedRef.current = false;
            triggerDebouncedRefresh();
          }
        } else {
          wasDisconnectedRef.current = true;
          setConnectionState("reconnecting");
        }
      },
      () => {
        setConnectionState("offline");
      }
    );
    unsubs.push(unsubConn);

    // 2. Determine role-scoped authorized paths
    const paths: string[] = [`realtime/user_events/${actor.uid}`];
    if (
      actor.role === "fpo_manager" &&
      actor.approvalStatus === "active" &&
      actor.fpoId
    ) {
      paths.push(`realtime/fpo_events/${actor.fpoId}`);
    }
    if (
      actor.role === "buyer" &&
      actor.approvalStatus === "active" &&
      actor.buyerOrgId
    ) {
      paths.push(`realtime/buyer_events/${actor.buyerOrgId}`);
    }
    if (actor.approvalStatus === "active") {
      paths.push("realtime/marketplace_events");
    }

    for (const path of paths) {
      const q = query(ref(db, path), limitToLast(50));
      const unsubStream = onChildAdded(
        q,
        (snap) => {
          const val = snap.val() as RealtimeNotificationEvent | null;
          if (!val || !val.id || seenIdsRef.current.has(val.id)) return;
          seenIdsRef.current.add(val.id);

          const evtMs = Date.parse(val.timestamp);
          const isNewAfterMount = Number.isFinite(evtMs) && evtMs >= mountTimestamp;

          setNotifications((prev) => [
            { ...val, read: !isNewAfterMount },
            ...prev.slice(0, 49),
          ]);

          if (isNewAfterMount) {
            triggerDebouncedRefresh(val);
          }
        },
        () => {
          // Permission denied or unavailable path: degrade gracefully without crashing UI
        }
      );
      unsubs.push(unsubStream);
    }

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      for (const unsub of unsubs) {
        try {
          unsub();
        } catch {
          // Ignore listener cleanup errors
        }
      }
    };
  }, [actor, triggerDebouncedRefresh]);

  const markAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return {
    connectionState,
    notifications,
    unreadCount,
    markAllRead,
  };
}

/**
 * Lightweight hook for dashboards to refresh their authorized server data
 * whenever a relevant real-time event arrives via the central channel.
 */
export function useRealtimeRefresh(onRefresh: () => Promise<void> | void) {
  const cbRef = useRef(onRefresh);
  cbRef.current = onRefresh;

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handler = () => {
      void cbRef.current();
    };
    window.addEventListener(REALTIME_REFRESH_EVENT, handler);
    return () => {
      window.removeEventListener(REALTIME_REFRESH_EVENT, handler);
    };
  }, []);
}
