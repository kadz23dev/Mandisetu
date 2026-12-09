import type { UserRole } from "@/domain/types";

export type RealtimeEventType =
  | "PLEDGE_CREATED"
  | "PLEDGE_CANCELLED"
  | "PLEDGE_DECISION"
  | "LOT_CREATED"
  | "LOT_ALLOCATED"
  | "LOT_PUBLISHED"
  | "REQUIREMENT_CREATED"
  | "OFFER_SUBMITTED"
  | "OFFER_WITHDRAWN"
  | "OFFER_ACCEPTED"
  | "OFFER_REJECTED"
  | "ORDER_STATUS_UPDATED"
  | "WEIGHMENT_RECORDED"
  | "SETTLEMENT_RECORDED";

export type RealtimeEntityType =
  | "pledge"
  | "lot"
  | "requirement"
  | "offer"
  | "order"
  | "weighment"
  | "settlement";

export interface RealtimeNotificationEvent {
  id: string;
  type: RealtimeEventType;
  entityType: RealtimeEntityType;
  entityId: string;
  actorRole: UserRole;
  timestamp: string;
  title: string;
  message: string;
  href: string;
  commodityId?: string;
  lotId?: string;
}

export type RealtimeConnectionState =
  | "live"
  | "reconnecting"
  | "offline"
  | "demo";
