export const SECOND_HAND_ENABLED = process.env.SECOND_HAND_ENABLED === "true" || process.env.NEXT_PUBLIC_SECOND_HAND_ENABLED === "true";
export const SECOND_HAND_LIMITS = Object.freeze({
  activeListings: 5,
  interestPerHour: 5,
  images: 8,
  imageBytes: 5 * 1024 * 1024,
  listingDays: 30,
  staleRequestDays: 14,
  overdueHours: 24,
  amberHours: 12,
  upheldReportFlagCount: 3,
});

export const LISTING_STATUSES = Object.freeze(["DRAFT", "PENDING_APPROVAL", "ACTIVE", "SOLD", "EXPIRED", "REJECTED", "REMOVED"]);
export const LISTING_CONDITIONS = Object.freeze(["NEW_UNUSED", "LIKE_NEW", "GOOD", "FAIR", "FOR_PARTS"]);
export const REQUEST_STATUSES = Object.freeze(["PENDING", "SELLER_CONTACTED", "SELLER_CONFIRMED", "COORDINATING", "COMPLETED", "DECLINED", "CANCELLED", "UNAVAILABLE", "EXPIRED"]);

export const REQUEST_ACTIVE_STATUSES = Object.freeze(["PENDING", "SELLER_CONTACTED", "SELLER_CONFIRMED", "COORDINATING"]);
export const REQUEST_TRANSITIONS = Object.freeze({
  PENDING: ["SELLER_CONTACTED", "SELLER_CONFIRMED", "DECLINED", "UNAVAILABLE", "CANCELLED", "EXPIRED"],
  SELLER_CONTACTED: ["SELLER_CONFIRMED", "DECLINED", "UNAVAILABLE", "CANCELLED", "EXPIRED"],
  SELLER_CONFIRMED: ["COORDINATING", "CANCELLED", "UNAVAILABLE"],
  COORDINATING: ["COMPLETED", "CANCELLED", "UNAVAILABLE"],
});

export const isSecondHandEnabled = () => SECOND_HAND_ENABLED;

