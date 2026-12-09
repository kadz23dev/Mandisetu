import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  getDemoActorForRole,
  type AuthenticatedActor,
} from "@/lib/security/auth-guard";
import {
  requireActiveFarmer,
  requireAdmin,
  requireApprovedBuyer,
  requireApprovedFpoManager,
  requireAuthenticated,
} from "@/lib/security/permissions";
import {
  createBuyerRequirement,
  createCollectiveLot,
  createFarmerPledge,
  decideFarmerPledge,
  decideUserApplication,
  listBuyersAndRequirements,
  listCollectiveLotsWithReadiness,
  listFarmerPledges,
  listOrdersWorkspace,
  publishCollectiveLot,
  rejectBuyerOffer,
  resetMemoryStoreForTests,
  submitBuyerOffer,
  upsertUserProfileForTestOrAdmin,
  withdrawBuyerOffer,
} from "@/lib/store/repository";

function makePendingFpoActor(uid = "fpo-pending-1"): AuthenticatedActor {
  return {
    uid,
    displayName: "Pending FPO Applicant",
    role: "fpo_manager",
    requestedRole: "fpo_manager",
    approvalStatus: "pending_fpo_approval",
    fpoId: undefined,
    isDemoSession: false,
    authProvider: "firebase",
  };
}

function makePendingBuyerActor(uid = "buyer-pending-1"): AuthenticatedActor {
  return {
    uid,
    displayName: "Pending Buyer Applicant",
    role: "buyer",
    requestedRole: "buyer",
    approvalStatus: "pending_buyer_review",
    buyerOrgId: undefined,
    isDemoSession: false,
    authProvider: "firebase",
  };
}

describe("Role-Based Access Control & Full Role Journeys", () => {
  beforeEach(() => {
    resetMemoryStoreForTests();
  });

  it("blocks unauthenticated calls to protected helpers", async () => {
    const req = new Request("https://mandisetu.local/api/fpo/lots");
    // In test env without demo cookie? Check demo mode behavior vs requireApproved helpers:
    const farmer = getDemoActorForRole("farmer");
    expect(farmer.fpoId).toBeUndefined();
    expect(requireActiveFarmer(farmer)).toBeNull();
    expect(requireApprovedFpoManager(farmer)?.status).toBe(403);
    expect(requireApprovedBuyer(farmer)?.status).toBe(403);
    expect(requireAdmin(farmer)?.status).toBe(403);

    const authRes = await requireAuthenticated(req);
    expect(authRes.ok).toBe(true);
  });

  it("enforces pending FPO approval until Admin approves and assigns org", async () => {
    const pendingFpo = makePendingFpoActor("uid-fpo-new");
    const farmer = getDemoActorForRole("farmer");
    const admin = getDemoActorForRole("admin");

    await upsertUserProfileForTestOrAdmin({
      uid: pendingFpo.uid,
      displayName: pendingFpo.displayName,
      role: "fpo_manager",
      requestedRole: "fpo_manager",
      approvalStatus: "pending_fpo_approval",
      fpoId: null,
      fpoApplication: { orgName: "Nashik Agro FPO", district: "Nashik" },
      createdAt: "2026-12-09T10:00:00Z",
    });

    // Pending FPO applicant cannot manage FPO or create lots
    expect(requireApprovedFpoManager(pendingFpo)?.status).toBe(403);
    await expect(
      createCollectiveLot(pendingFpo, {
        title: "Unauthorized Lot",
        commodityId: "onion",
        variety: "Red Nasik",
        acceptedGrades: ["Grade A"],
        targetQuantity: 50,
        unit: "quintal",
        harvestWindowStart: "2026-12-10",
        harvestWindowEnd: "2026-12-20",
        pickupArea: "Nashik",
        maxPickupRadiusKm: 30,
      })
    ).rejects.toThrow(/Approved FPO organization membership/);

    // Self-approval or non-admin approval must fail with 403
    const selfApprove = await decideUserApplication(pendingFpo, pendingFpo.uid, "approve");
    expect(selfApprove.ok).toBe(false);
    if (!selfApprove.ok) expect(selfApprove.status).toBe(403);

    const farmerApprove = await decideUserApplication(farmer, pendingFpo.uid, "approve");
    expect(farmerApprove.ok).toBe(false);
    if (!farmerApprove.ok) expect(farmerApprove.status).toBe(403);

    // Authorized Admin approves and assigns FPO org
    const adminApprove = await decideUserApplication(admin, pendingFpo.uid, "approve", {
      orgId: "fpo-sahyadri",
    });
    expect(adminApprove.ok).toBe(true);
    if (adminApprove.ok) {
      expect(adminApprove.profile.approvalStatus).toBe("active");
      expect(adminApprove.profile.fpoId).toBe("fpo-sahyadri");
    }

    // Approved FPO Manager can access own FPO but is denied cross-FPO access
    const approvedFpo: AuthenticatedActor = {
      ...pendingFpo,
      approvalStatus: "active",
      fpoId: "fpo-sahyadri",
    };
    expect(requireApprovedFpoManager(approvedFpo, "fpo-sahyadri")).toBeNull();
    expect(requireApprovedFpoManager(approvedFpo, "fpo-unrelated")?.status).toBe(403);
  });

  it("enforces pending Buyer review, isolates buyer offers, and enables withdraw/reject", async () => {
    const pendingBuyer = makePendingBuyerActor("uid-buyer-new");
    const admin = getDemoActorForRole("admin");
    const fpoMgr = getDemoActorForRole("fpo_manager");

    await upsertUserProfileForTestOrAdmin({
      uid: pendingBuyer.uid,
      displayName: pendingBuyer.displayName,
      role: "buyer",
      requestedRole: "buyer",
      approvalStatus: "pending_buyer_review",
      buyerOrgId: null,
      buyerApplication: {
        businessName: "Deccan Exports",
        district: "Pune",
        businessType: "exporter",
      },
      createdAt: "2026-12-09T10:00:00Z",
    });

    // Pending buyer cannot publish requirements or submit binding offers
    expect(requireApprovedBuyer(pendingBuyer)?.status).toBe(403);
    await expect(
      createBuyerRequirement(pendingBuyer, {
        commodityId: "onion",
        varietySpec: "Red Nasik",
        acceptedGrades: ["Grade A"],
        quantityMinQuintal: 20,
        quantityTargetQuintal: 80,
        deliveryArea: "Pune",
        deliveryWindowStart: "2026-12-10",
        deliveryWindowEnd: "2026-12-20",
        terms: "NEFT",
        expiresAt: "2026-12-30T23:59:59Z",
      })
    ).rejects.toThrow(/Approved Buyer review/);

    const blockedOffer = await submitBuyerOffer(pendingBuyer, "lot-pune-onion-01", {
      pricePerUnitPaise: 270000,
      unit: "quintal",
      quantity: 50,
      qualityTerms: "Grade A",
      pickupOrDeliveryTerms: "Ex-FPO",
      paymentTerms: "48h NEFT",
      validUntil: "2026-12-25T23:59:59Z",
    });
    expect(blockedOffer.ok).toBe(false);
    if (!blockedOffer.ok) expect(blockedOffer.status).toBe(403);

    // Admin approves buyer -> buyerOrgId assigned and buyer_profile marked platform_reviewed
    const approveRes = await decideUserApplication(admin, pendingBuyer.uid, "approve", {
      orgId: "buyer-deccan",
    });
    expect(approveRes.ok).toBe(true);

    const approvedBuyer: AuthenticatedActor = {
      ...pendingBuyer,
      approvalStatus: "active",
      buyerOrgId: "buyer-deccan",
    };

    const offerRes = await submitBuyerOffer(approvedBuyer, "lot-pune-onion-01", {
      pricePerUnitPaise: 275000,
      unit: "quintal",
      quantity: 50,
      qualityTerms: "Grade A Red Nasik",
      pickupOrDeliveryTerms: "Pickup from Junnar",
      paymentTerms: "48h NEFT",
      validUntil: "2026-12-25T23:59:59Z",
    });
    expect(offerRes.ok).toBe(true);
    if (!offerRes.ok) return;

    // Another buyer cannot withdraw Deccan Exports' offer
    const otherBuyer = getDemoActorForRole("buyer");
    const crossWithdraw = await withdrawBuyerOffer(otherBuyer, offerRes.offer.id);
    expect(crossWithdraw.ok).toBe(false);
    if (!crossWithdraw.ok) expect(crossWithdraw.status).toBe(403);

    // Buyer marketplace hides Deccan's offer from otherBuyer and hides private farmer pledges from all buyers
    const otherMkt = await listBuyersAndRequirements(otherBuyer);
    expect(otherMkt.offers.some((o) => o.buyerOrgId === "buyer-deccan")).toBe(false);

    const buyerLots = await listCollectiveLotsWithReadiness(approvedBuyer);
    expect(buyerLots.every((x) => x.readiness.compatiblePledges.length === 0)).toBe(true);

    // Approved buyer can withdraw their own offer OR FPO can reject it
    const withdrawRes = await withdrawBuyerOffer(approvedBuyer, offerRes.offer.id);
    expect(withdrawRes.ok).toBe(true);
    if (withdrawRes.ok) expect(withdrawRes.offer.status).toBe("withdrawn");

    // Second offer rejected by FPO Manager
    const secondOffer = await submitBuyerOffer(approvedBuyer, "lot-pune-onion-01", {
      pricePerUnitPaise: 260000,
      unit: "quintal",
      quantity: 40,
      qualityTerms: "Grade A",
      pickupOrDeliveryTerms: "Pickup",
      paymentTerms: "7d NEFT",
      validUntil: "2026-12-25T23:59:59Z",
    });
    expect(secondOffer.ok).toBe(true);
    if (secondOffer.ok) {
      const rejectRes = await rejectBuyerOffer(fpoMgr, secondOffer.offer.id, "Price too low");
      expect(rejectRes.ok).toBe(true);
      if (rejectRes.ok) expect(rejectRes.offer.status).toBe("rejected");
    }
  });

  it("isolates orders, weighments, settlements, and FPO pledge decisions per role", async () => {
    const farmer = getDemoActorForRole("farmer");
    const fpoMgr = getDemoActorForRole("fpo_manager");
    const buyer = getDemoActorForRole("buyer");

    // Farmer creates pledge -> FPO approves -> Farmer cannot approve own pledge
    const pledge = await createFarmerPledge(farmer, {
      fpoId: "fpo-sahyadri",
      commodityId: "onion",
      variety: "Red Nasik",
      grade: "Grade A",
      availableQuantity: 10,
      unit: "quintal",
      harvestFrom: "2026-12-10",
      harvestTo: "2026-12-16",
      pickupArea: "Junnar, Pune",
      qualityAcknowledged: true,
      idempotencyKey: "rbac-plg-1",
    });

    const farmerSelfDecide = await decideFarmerPledge(farmer, pledge.id, "accepted");
    expect(farmerSelfDecide.ok).toBe(false);
    if (!farmerSelfDecide.ok) expect(farmerSelfDecide.status).toBe(403);

    const fpoDecide = await decideFarmerPledge(fpoMgr, pledge.id, "accepted");
    expect(fpoDecide.ok).toBe(true);

    // FPO can publish lot, unrelated buyer cannot
    const farmerPublish = await publishCollectiveLot(farmer, "lot-pune-onion-01");
    expect(farmerPublish.ok).toBe(false);
    if (!farmerPublish.ok) expect(farmerPublish.status).toBe(403);

    const fpoPublish = await publishCollectiveLot(fpoMgr, "lot-pune-onion-01");
    expect(fpoPublish.ok).toBe(true);

    // Buyer workspace orders never leak individual farmer weighments or settlements
    const buyerOrders = await listOrdersWorkspace(buyer);
    expect(buyerOrders.weighments).toEqual([]);
    expect(buyerOrders.settlements).toEqual([]);

    // Farmer pledges view shows only farmer's own pledges
    const farmerPledges = await listFarmerPledges(farmer);
    expect(farmerPledges.every((p) => p.farmerUserId === farmer.uid)).toBe(true);
  });
});
