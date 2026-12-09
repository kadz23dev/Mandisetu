export const SUPPORTED_LOCALES = [
  "mr",
  "hi",
  "en",
  "gu",
  "pa",
  "ta",
  "te",
  "kn",
  "bn",
  "or",
  "ml",
] as const;

export type LocaleCode = (typeof SUPPORTED_LOCALES)[number];

export type UserRole = "farmer" | "fpo_manager" | "buyer" | "admin";

export type ApprovalStatus =
  | "active"
  | "pending_fpo_approval"
  | "pending_buyer_review"
  | "rejected"
  | "suspended";

export interface FpoApplicationDetails {
  orgName: string;
  district: string;
  registrationNumber?: string;
}

export interface BuyerApplicationDetails {
  businessName: string;
  district: string;
  licenseNumber?: string;
  businessType?: string;
}

export interface UserProfileRecord {
  uid: string;
  displayName: string;
  role: UserRole;
  requestedRole: UserRole;
  approvalStatus: ApprovalStatus;
  fpoId?: string | null;
  buyerOrgId?: string | null;
  district?: string;
  preferredLocale?: LocaleCode;
  primaryCommodity?: string;
  fpoApplication?: FpoApplicationDetails;
  buyerApplication?: BuyerApplicationDetails;
  reviewNote?: string;
  createdAt: string;
  updatedAt?: string;
}

export type WeightUnit = "kg" | "quintal" | "tonne";

export type PriceSourceType = "official_agmarknet" | "buyer_quotation" | "synthetic_demo";

export type FreshnessStatus = "fresh" | "recent" | "stale" | "unknown";

export type CostType =
  | "transport"
  | "loading"
  | "unloading"
  | "packaging"
  | "handling"
  | "commission"
  | "quality_deduction"
  | "other";

export type CostCalculationType = "per_unit" | "fixed" | "percentage";

export type CostSourceType = "user_input" | "provider" | "demo";

export type BuyerReviewStatus =
  | "unreviewed"
  | "documents_submitted"
  | "platform_reviewed"
  | "rejected"
  | "suspended";

export type PledgeStatus =
  | "submitted"
  | "under_review"
  | "accepted"
  | "allocated"
  | "collected"
  | "released"
  | "rejected"
  | "cancelled";

export type LotStatus =
  | "draft"
  | "collecting"
  | "ready"
  | "offered"
  | "matched"
  | "closed"
  | "cancelled";

export type OfferStatus =
  | "submitted"
  | "under_review"
  | "accepted"
  | "rejected"
  | "withdrawn"
  | "expired";

export type OrderStatus =
  | "draft"
  | "open_for_offers"
  | "offer_received"
  | "offer_accepted"
  | "collection_scheduled"
  | "collected"
  | "weighed"
  | "dispatched"
  | "delivered"
  | "settlement_pending"
  | "partially_settled"
  | "settled"
  | "cancelled"
  | "disputed";

export interface Commodity {
  id: string;
  nameEn: string;
  nameMr: string;
  nameHi: string;
  defaultUnit: WeightUnit;
  varieties: string[];
  grades: string[];
  isActive: boolean;
}

export interface MarketPriceRecord {
  id: string;
  provider: string;
  sourceType: PriceSourceType;
  sourceRecordId: string;
  marketName: string;
  marketCode?: string;
  district: string;
  state: string;
  commodityId: string;
  commodityName: string;
  variety?: string;
  grade?: string;
  unit: WeightUnit;
  minPricePaise: number;
  maxPricePaise: number;
  modalPricePaise: number;
  currency: "INR";
  observedOn: string; // ISO date YYYY-MM-DD
  retrievedAt: string; // ISO timestamp
  isDemo: boolean;
  sourceUrl?: string;
}

export interface CostEstimateInput {
  id: string;
  costType: CostType;
  label?: string;
  calculationType: CostCalculationType;
  /** In paise for fixed/per_unit, or basis points (100 = 1%) for percentage */
  amountValue: number;
  /** Required when calculationType is 'per_unit' */
  unit?: WeightUnit;
  assumptionNote: string;
  sourceType: CostSourceType;
}

export interface SellingOptionInput {
  id: string;
  optionType: "mandi" | "buyer_offer" | "fpo_collective" | "local_buyer";
  label: string;
  marketName: string;
  district: string;
  commodityId: string;
  variety?: string;
  grade?: string;
  unit: WeightUnit;
  pricePerUnitPaise: number;
  sourceType: PriceSourceType;
  provider: string;
  observedOn: string;
  retrievedAt: string;
  isDemo: boolean;
  costs: CostEstimateInput[];
  distanceKm?: number;
  paymentTerms?: string;
}

export interface CostLineBreakdown {
  id: string;
  costType: CostType;
  label?: string;
  calculationType: CostCalculationType;
  computedPaise: number;
  assumptionNote: string;
  sourceType: CostSourceType;
}

export interface NetbackResult {
  optionId: string;
  optionType: SellingOptionInput["optionType"];
  label: string;
  marketName: string;
  district: string;
  commodityId: string;
  variety?: string;
  grade?: string;
  quantity: number;
  unit: WeightUnit;
  normalizedQuantityQuintal: number;
  headlinePricePerQuintalPaise: number;
  grossValuePaise: number;
  costLines: CostLineBreakdown[];
  totalCostsPaise: number;
  estimatedNetPaise: number;
  estimatedNetPerQuintalPaise: number;
  freshness: FreshnessStatus;
  sourceType: PriceSourceType;
  provider: string;
  observedOn: string;
  isDemo: boolean;
  isEstimate: true;
  rank: number;
  feasible: boolean;
  warnings: string[];
  missingAssumptions: string[];
  userProvidedCostCount: number;
  estimatedCostCount: number;
  whyRankedHere: string;
  paymentTerms?: string;
}

export interface FarmerPledge {
  id: string;
  farmerUserId: string;
  farmerAlias: string; // Public/FPO-safe display name, never Aadhaar or precise GPS
  fpoId: string;
  commodityId: string;
  variety: string;
  grade: string;
  availableQuantity: number;
  allocatedQuantity: number;
  unit: WeightUnit;
  harvestFrom: string; // ISO date
  harvestTo: string; // ISO date
  pickupArea: string;
  pickupRadiusKm?: number;
  qualityAcknowledged: boolean;
  status: PledgeStatus;
  idempotencyKey: string;
  createdAt: string;
  updatedAt: string;
}

export interface CollectiveLot {
  id: string;
  fpoId: string;
  fpoName: string;
  title: string;
  commodityId: string;
  variety: string;
  acceptedGrades: string[];
  targetQuantity: number;
  unit: WeightUnit;
  harvestWindowStart: string;
  harvestWindowEnd: string;
  pickupArea: string;
  maxPickupRadiusKm: number;
  status: LotStatus;
  buyerRequirementId?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  isDemo: boolean;
}

export interface LotPledgeAllocation {
  id: string;
  lotId: string;
  pledgeId: string;
  farmerUserId: string;
  farmerAlias: string;
  allocatedQuantity: number;
  unit: WeightUnit;
  status: "active" | "released";
  allocatedAt: string;
  allocatedBy: string;
}

export interface CompatibilityIssueCode {
  code:
    | "COMMODITY_MISMATCH"
    | "VARIETY_MISMATCH"
    | "GRADE_MISMATCH"
    | "HARVEST_WINDOW_MISMATCH"
    | "PICKUP_OUT_OF_RANGE"
    | "QUALITY_NOT_ACKNOWLEDGED"
    | "NO_AVAILABLE_QUANTITY"
    | "PLEDGE_NOT_ACTIVE";
  message: string;
}

export interface EvaluatedPledge {
  pledge: FarmerPledge;
  compatible: boolean;
  remainingQuantityInLotUnit: number;
  issues: CompatibilityIssueCode[];
}

export interface LotReadinessSummary {
  lotId: string;
  targetQuantityQuintal: number;
  pooledQuantityQuintal: number;
  shortfallQuintal: number;
  readinessPercent: number;
  compatibleAvailableQuintal: number;
  excludedQuantityQuintal: number;
  participantCount: number;
  isReadyForOffer: boolean;
  compatiblePledges: EvaluatedPledge[];
  excludedPledges: EvaluatedPledge[];
  checklist: {
    hasMinimumQuantity: boolean;
    allAllocationsCompatible: boolean;
    harvestWindowAligned: boolean;
    pickupAreaAligned: boolean;
  };
}

export interface BuyerProfile {
  orgId: string;
  orgName: string;
  district: string;
  state: string;
  businessType?: string;
  licenseReference?: string;
  reviewStatus: BuyerReviewStatus;
  reviewNote: string;
  reviewedAt?: string;
  isDemo: boolean;
}

export interface BuyerRequirement {
  id: string;
  buyerOrgId: string;
  buyerName: string;
  buyerReviewStatus: BuyerReviewStatus;
  commodityId: string;
  varietySpec: string;
  acceptedGrades: string[];
  quantityMinQuintal: number;
  quantityTargetQuintal: number;
  deliveryArea: string;
  deliveryWindowStart: string;
  deliveryWindowEnd: string;
  offeredPricePerQuintalPaise?: number;
  terms: string;
  expiresAt: string;
  status: "open" | "matched" | "closed" | "expired";
  isDemo: boolean;
}

export interface BuyerOffer {
  id: string;
  buyerOrgId: string;
  buyerName: string;
  buyerReviewStatus: BuyerReviewStatus;
  lotId: string;
  pricePerUnitPaise: number;
  unit: WeightUnit;
  quantity: number;
  qualityTerms: string;
  pickupOrDeliveryTerms: string;
  paymentTerms: string;
  validUntil: string;
  status: OfferStatus;
  submittedAt: string;
  isDemo: boolean;
}

export interface BuyerInquiry {
  id: string;
  buyerOrgId: string;
  buyerName: string;
  requesterUserId: string;
  requesterName: string;
  requesterRole: UserRole;
  commodityId: string;
  quantityQuintal: number;
  message: string;
  status: "sent" | "acknowledged";
  createdAt: string;
}

export interface SalesOrder {
  id: string;
  lotId: string;
  lotTitle: string;
  buyerOfferId: string;
  buyerOrgId: string;
  buyerName: string;
  fpoId: string;
  fpoName: string;
  commodityId: string;
  gradeSummary: string;
  status: OrderStatus;
  acceptedQuantity: number;
  unit: WeightUnit;
  acceptedPricePaise: number;
  currency: "INR";
  createdAt: string;
  updatedAt: string;
  isDemo: boolean;
}

export interface OrderEvent {
  id: string;
  salesOrderId: string;
  eventType: string;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  actorUserId: string;
  actorRole: UserRole;
  actorName: string;
  eventNote: string;
  evidenceReference?: string;
  createdAt: string;
}

export interface WeighmentRecord {
  id: string;
  salesOrderId: string;
  pledgeId: string;
  farmerUserId: string;
  farmerAlias: string;
  grossQuantityQuintal: number;
  tareQuantityQuintal: number;
  netQuantityQuintal: number;
  gradeResult: string;
  recordedBy: string;
  recordedAt: string;
}

export interface SettlementDeduction {
  label: string;
  amountPaise: number;
}

export interface SettlementEntry {
  id: string;
  salesOrderId: string;
  farmerUserId: string;
  farmerAlias: string;
  weighedNetQuintal: number;
  grossAmountPaise: number;
  deductions: SettlementDeduction[];
  allocatedCostsPaise: number;
  netPayablePaise: number;
  currency: "INR";
  paymentStatus: "pending" | "recorded_partial" | "recorded_paid";
  paymentReference?: string;
  recordedBy: string;
  recordedAt: string;
  /** Explicit note: MVP records informational settlement ledger, does not execute bank transfers */
  isInformationalOnly: true;
}

export interface AuditEvent {
  id: string;
  actorUserId: string;
  actorRole: UserRole;
  organizationId?: string;
  entityType: string;
  entityId: string;
  action: string;
  summary: string;
  createdAt: string;
}
