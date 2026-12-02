export type Role = 'USER' | 'ADMIN' | 'SYS_ADMIN';
export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'BANNED';
export type PartnerCapability = 'NONE' | 'PENDING' | 'VERIFIED' | 'REJECTED';
export type BusinessType = 'CONVENIENCE_STORE' | 'BAKERY' | 'RESTAURANT' | 'SUPERMARKET' | 'OTHER';
export type FoodCategory = 'BAKERY' | 'COOKED_MEAL' | 'GROCERIES' | 'FRUITS' | 'DRINKS' | 'OTHER';
export type ListingStatus = 'AVAILABLE' | 'EXPIRING_SOON' | 'SOLD_OUT' | 'EXPIRED' | 'UNAVAILABLE';
export type OrderStatus = 'PENDING' | 'AWAITING_PAYMENT' | 'PAID' | 'ACCEPTED' | 'PREPARING' | 'READY' | 'HANDED_OVER' | 'COMPLETED' | 'CANCELLED' | 'REJECTED' | 'EXPIRED' | 'DISPUTED';
export type PaymentStatus = 'PENDING' | 'PAID' | 'AUTHORIZED' | 'ESCROW_HELD' | 'SETTLED' | 'CASH_COLLECTED' | 'REFUNDED' | 'FAILED';
export type ReservationStatus = 'RESERVED' | 'CONFIRMED' | 'RELEASED' | 'EXPIRED';
export type FulfillmentType = 'PICKUP' | 'DELIVERY' | 'STORE_PICKUP' | 'PARTNER_DELIVERY';
export type PaymentMethod = 'COD' | 'SYSTEM_QR' | 'CASH' | 'ONLINE';
export type WasteRisk = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface UserProfileDTO {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  avatarUrl?: string;
  role: Role;
  status: UserStatus;
  partnerCapability: PartnerCapability;
  partnerProfileId?: string;
}

export interface PartnerVerificationHistoryItem {
  id: string;
  version: number;
  action: 'SUBMITTED' | 'RESUBMITTED' | 'VERIFIED' | 'REJECTED' | 'SUSPENDED' | 'RESTORED';
  actorId?: string | null;
  reason?: string | null;
  requiredFixFields?: string[] | null;
  documentsSnapshot?: any;
  createdAt: string;
}

export interface PartnerBranchDTO {
  id: string;
  partnerId?: string;
  branchName: string;
  phone: string;
  address: string;
  lat: number;
  lng: number;
  geohash?: string;
  businessLicenseUrl?: string | null;
  foodSafetyCertUrl?: string | null;
  isHeadquarters?: boolean;
  isOpen?: boolean;
  isActive?: boolean;
  createdAt?: string;
}

export interface PartnerProfileDTO {
  id: string;
  userId: string;
  businessName: string;
  businessLicenseNo: string;
  businessLicenseUrl: string;
  foodSafetyCertUrl: string;
  businessType: BusinessType;
  verificationStatus: PartnerCapability;
  rejectionReason?: string;
  verifiedBy?: string | null;
  verifiedAt?: string | null;
  version?: number;
  submittedAt?: string;
  lastSubmittedAt?: string | null;
  resubmissionCount?: number;
  isSuspended?: boolean;
  suspendedReason?: string | null;
  suspendedScope?: string | null;
  suspendedBy?: string | null;
  suspendedAt?: string | null;
  canRestoreBy?: string | null;
  activeOpenOrdersCount?: number;
  activeOpenOrders?: Array<{ id: string; orderNumber: string; status: string; totalPrice: number }>;
  blockedListingsCount?: number;
  blockedListings?: Array<{ id: string; title: string; hiddenByAdmin: boolean; safetySuspended: boolean; status: string }>;
  verificationHistory?: PartnerVerificationHistoryItem[];
  branches?: PartnerBranchDTO[];
  address: string;
  lat: number;
  lng: number;
  geohash: string;
  phone: string;
  isOpen?: boolean;
  metadata?: any;
  user?: {
    id: string;
    email: string;
    fullName?: string;
    phone?: string;
    avatar?: string;
    createdAt?: string;
  };
}

export interface ListingDTO {
  id: string;
  partnerId: string;
  branchId?: string | null;
  branchName?: string | null;
  partnerName: string;
  partnerAddress: string;
  partnerPhone?: string;
  foodSafetyCertUrl: string;
  title: string;
  description: string;
  category: FoodCategory;
  originalPrice: number;
  discountPrice: number;
  quantity: number;
  unit: string;
  expiryAt: string;
  pickupStartTime: string;
  pickupEndTime: string;
  pickupAddress: string;
  lat: number;
  lng: number;
  distanceKm?: number;
  rawDistanceKm?: number;
  isEstimatedLocation?: boolean;
  locationNote?: string;
  imageUrls: string[];
  safetyNotes?: string;
  isVegetarianVerified?: boolean;
  allergenInfo?: {
    verified?: boolean;
    freeFrom?: string[];
    contains?: string[];
    crossContaminationRisk?: boolean;
  };
  floorPrice?: number | null;
  discountStep?: number | null;
  version?: number;
  boostedUntil?: string | null;
  isPromoted?: boolean;
  promotionLabel?: string | null;
  rank?: number;
  score?: number;
  reasons?: Array<{ code: string; text: string }>;
  totalPayable?: number;
  handoverCompleteAt?: string | null;
  etaMinutes?: number | null;
  isEstimatedEta?: boolean;
  sold7d?: number | null;
  status: ListingStatus;
  hiddenByAdmin?: boolean;
  safetySuspended?: boolean;
  adminTakedownReasonCode?: string | null;
  adminTakedownPublicReason?: string | null;
  adminTakedownInternalNote?: string | null;
  adminTakedownBy?: string | null;
  adminTakedownAt?: string | null;
  partnerIsOpen?: boolean;
  partnerIsSuspended?: boolean;
  partnerCashOrdersBlocked?: boolean;
  isPurchasable?: boolean;
  blockReasons?: Array<string | { code: string; label: string }>;
  openOrdersCount?: number;
  activeSafetyReportsCount?: number;
  urgencyScore?: number;
  wasteRisk?: WasteRisk;
  createdAt: string;
}

export interface OrderDTO {
  id: string;
  orderNumber: string;
  listingId: string;
  listingTitle: string;
  listingImage: string;
  partnerId?: string;
  partnerName: string;
  partnerAddress: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  quantity: number;
  unitPrice: number;
  merchandiseTotal?: number;
  serviceFee?: number;
  serviceFeePercentage?: number;
  shippingFee: number;
  negotiatedShippingFee?: number | null;
  discountCode?: string | null;
  discountAmount?: number;
  totalPrice: number;
  status: OrderStatus;
  paymentStatus?: PaymentStatus;
  reservationStatus?: ReservationStatus;
  fulfillmentType: FulfillmentType;
  paymentMethod: PaymentMethod;
  pickupOtp?: string | null;
  pickupQrCode?: string | null;
  partnerConfirmedAt?: string | null;
  customerConfirmedAt?: string | null;
  handedOverAt?: string | null;
  completedAt?: string | null;
  deliveryAddress?: string | null;
  deliveryDistance?: number | null;
  isLocked: boolean;
  lockedAt?: string | null;
  pickupTimeWindow: string;
  pickupStartAt?: string | null;
  pickupEndAt?: string | null;
  review?: {
    id: string;
    rating: number;
    comment?: string | null;
    packagingClean?: boolean | null;
    createdAt: string;
  } | null;
  customerNotes?: string;
  cancellationReason?: string | null;
  createdAt: string;
}

export interface NotificationDTO {
  id: string;
  title: string;
  message: string;
  type:
    | 'NEW_LISTING_NEARBY'
    | 'ORDER_STATUS_UPDATED'
    | 'EXPIRY_WARNING'
    | 'PARTNER_VERIFIED'
    | 'PARTNER_REJECTED'
    | 'PICKUP_REMINDER'
    | 'NEW_LISTING_FOLLOWED'
    | 'FOOD_SAFETY_UPDATE';
  payload?: any;
  read: boolean;
  createdAt: string;
}

export interface OrderChatMessageDTO {
  id: string;
  senderId: string;
  senderRole: "CUSTOMER" | "PARTNER";
  message: string;
  createdAt: string;
}

export interface OrderChatThreadDTO {
  thread: {
    id: string;
    orderId: string;
    partnerId: string;
    customerId: string;
    messages: OrderChatMessageDTO[];
  };
  order: {
    id: string;
    orderNumber: string;
    listingTitle: string;
    partnerName: string;
    customerName: string;
    customerPhone: string;
    partnerPhone: string;
  };
}

export interface PartnerFinanceSummaryDTO {
  partnerId: string;
  businessName: string;
  isStoreSuspended?: boolean;
  suspendedReason?: string | null;
  minPayoutAmount?: number;
  availableBalance: number;
  pendingBalance: number;
  cashDebtBalance: number;
  partnerWalletAutomation?: boolean;
  recentCodOffsets?: Array<{ id: string; transactionNo: string; amount: number; availableAfter: number; debtAfter: number; createdAt: string }>;
  debtLimit: number;
  isSuspended: boolean;
  canAcceptCashOrders: boolean;
  recentPayouts: Array<{
    id: string;
    payoutNumber: string;
    amount: number;
    bankName?: string | null;
    bankAccountNoMasked?: string | null;
    bankReferenceCode?: string | null;
    rejectionReason?: string | null;
    reconcileNote?: string | null;
    status: string;
    processedAt?: string | null;
    createdAt: string;
  }>;
}

export type SafetyReportIssueType =
  | 'EXPIRED_FOOD'
  | 'STRANGE_ODOR_MOLD'
  | 'DAMAGED_PACKAGING'
  | 'FOREIGN_OBJECT'
  | 'HEALTH_SYMPTOM'
  | 'OTHER';

export type SafetyReportStatus = 'OPEN' | 'REVIEWING' | 'RESOLVED' | 'REJECTED';

export interface FoodSafetyReportDTO {
  id: string;
  reportNumber: string;
  orderId: string;
  customerId: string;
  partnerId: string;
  listingId: string;
  issueType: SafetyReportIssueType;
  description: string;
  evidenceUrls?: string[];
  status: SafetyReportStatus;
  assignedAdminId?: string | null;
  assignedAdmin?: { id: string; fullName?: string; email?: string } | null;
  adminNotes?: string | null;
  internalNotes?: string | null;
  resolution?: string | null;
  customerMessage?: string | null;
  partnerNotice?: string | null;
  temporaryMeasure?: string | null;
  notificationStatus?: string | null;
  notificationError?: string | null;
  notifiedAt?: string | null;
  version?: number;
  refundVerified?: boolean;
  resolvedBy?: string | null;
  resolvedByUser?: { id: string; fullName?: string; email?: string } | null;
  resolvedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  customer?: {
    id: string;
    fullName: string;
    phone?: string;
    email?: string;
  };
  partner?: {
    id: string;
    businessName: string;
    phone?: string;
    address?: string;
    foodSafetyCertUrl?: string;
  };
  listing?: {
    id: string;
    title: string;
    status?: string;
    expiryAt?: string;
    imageUrls?: string[];
    safetySuspended?: boolean;
    hiddenByAdmin?: boolean;
  };
  order?: {
    id: string;
    orderNumber: string;
    totalPrice?: number;
    paymentStatus?: string;
    paymentMethod?: string;
    createdAt?: string;
    history?: any[];
    payments?: any[];
  };
}
