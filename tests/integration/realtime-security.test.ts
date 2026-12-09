import fs from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

const updateMock = vi.fn().mockResolvedValue(undefined);

vi.mock("server-only", () => ({}));
vi.mock("@/lib/firebase/admin", () => ({
  getFirebaseAdmin: () => ({
    configured: true,
    db: {
      ref: () => ({
        update: updateMock,
      }),
    },
  }),
}));

import { publishRealtimeEvents } from "@/lib/realtime/publisher";

describe("Real-Time Event Architecture & Security Rules", () => {
  it("publishes scoped events atomically to authorized RTDB paths without leaking private PII", async () => {
    updateMock.mockClear();

    const evt = await publishRealtimeEvents({
      userIds: ["farmer-1", "farmer-1", "farmer-2"],
      fpoIds: ["fpo-sahyadri"],
      buyerOrgIds: ["buyer-freshchain"],
      marketplace: true,
      event: {
        type: "OFFER_ACCEPTED",
        entityType: "order",
        entityId: "ord-101",
        actorRole: "fpo_manager",
        title: "Buyer offer accepted",
        message: "Offer accepted for Red Nasik Lot; order ord-101 confirmed.",
        href: "/orders",
        commodityId: "onion",
        lotId: "lot-1",
      },
    });

    expect(evt).not.toBeNull();
    expect(updateMock).toHaveBeenCalledTimes(1);
    const updates = updateMock.mock.calls[0]?.[0] as Record<string, unknown>;
    const keys = Object.keys(updates);

    expect(keys).toHaveLength(5); // 2 unique users + 1 fpo + 1 buyer + 1 marketplace
    expect(keys.some((k) => k.startsWith("realtime/user_events/farmer-1/"))).toBe(true);
    expect(keys.some((k) => k.startsWith("realtime/user_events/farmer-2/"))).toBe(true);
    expect(keys.some((k) => k.startsWith("realtime/fpo_events/fpo-sahyadri/"))).toBe(true);
    expect(keys.some((k) => k.startsWith("realtime/buyer_events/buyer-freshchain/"))).toBe(true);
    expect(keys.some((k) => k.startsWith("realtime/marketplace_events/"))).toBe(true);

    // Ensure no private farmer payout or GPS fields exist in event payload
    const serialized = JSON.stringify(updates);
    expect(serialized).not.toContain("aadhaar");
    expect(serialized).not.toContain("netPayablePaise");
  });

  it("enforces default-deny, active-member read rules, and client write=false on realtime streams in database.rules.json", () => {
    const raw = fs.readFileSync(
      path.join(process.cwd(), "database.rules.json"),
      "utf8"
    );
    const rules = JSON.parse(raw) as {
      rules: {
        ".read": boolean;
        ".write": boolean;
        realtime: {
          user_events: { $uid: { ".read": string; ".write": boolean } };
          fpo_events: { $fpoId: { ".read": string; ".write": boolean } };
          buyer_events: { $buyerOrgId: { ".read": string; ".write": boolean } };
          marketplace_events: { ".read": string; ".write": boolean };
        };
      };
    };

    expect(rules.rules[".read"]).toBe(false);
    expect(rules.rules[".write"]).toBe(false);
    expect(rules.rules.realtime.user_events.$uid[".write"]).toBe(false);
    expect(rules.rules.realtime.fpo_events.$fpoId[".write"]).toBe(false);
    expect(rules.rules.realtime.buyer_events.$buyerOrgId[".write"]).toBe(false);
    expect(rules.rules.realtime.marketplace_events[".write"]).toBe(false);
    expect(rules.rules.realtime.fpo_events.$fpoId[".read"]).toContain("approvalStatus");
    expect(rules.rules.realtime.buyer_events.$buyerOrgId[".read"]).toContain("approvalStatus");
  });
});
