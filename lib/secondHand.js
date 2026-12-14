import { notifyUsers } from "@/lib/notifyUsers";
import SecondHandCounter from "@/models/SecondHandCounter";
import SecondHandListing from "@/models/SecondHandListing";
import SecondHandRequest from "@/models/SecondHandRequest";
import PublicBuyerRequest from "@/models/PublicBuyerRequest";
import PublicBuyerOffer from "@/models/PublicBuyerOffer";
import { REQUEST_ACTIVE_STATUSES, REQUEST_TRANSITIONS, SECOND_HAND_LIMITS } from "@/lib/secondHandConfig";

export const nextSecondHandReference = async (date = new Date()) => {
  const year = date.getFullYear();
  let counter;
  try {
    counter = await SecondHandCounter.findOneAndUpdate({ _id: `request-${year}` }, { $inc: { value: 1 } }, { upsert: true, new: true, setDefaultsOnInsert: true });
  } catch (error) {
    if (error?.code !== 11000) throw error;
    counter = await SecondHandCounter.findOneAndUpdate({ _id: `request-${year}` }, { $inc: { value: 1 } }, { new: true });
  }
  return `WH-${year}-${String(counter.value).padStart(3, "0")}`;
};

export const sendSecondHandNotifications = async (events = []) => {
  try {
    return await notifyUsers(events.map(({ userId, title, message, ctaPath = "/account/second-hand" }) => ({
      userId,
      notification: { type: "system", title, message, read: false, date: new Date() },
      ctaLabel: "View Second-Hand", ctaPath,
    })));
  } catch (error) {
    console.error("Second-Hand notification delivery failed", error);
    return { success: false, count: 0 };
  }
};

export const getSecondHandAdminIds = async () => {
  try {
    const { clerkClient } = await import("@clerk/nextjs/server");
    const clerk = await clerkClient();
    const result = await clerk.users.getUserList({ limit: 500 });
    return result.data.filter((user) => (user.publicMetadata?.role || user.metadata?.role) === "admin").map((user) => user.id);
  } catch (error) {
    console.error("Unable to resolve Second-Hand admins", error);
    return [];
  }
};

export const transitionRequest = async ({ requestId, from, to, actorId, role, note = "", extraSet = {} }) => {
  if (!(REQUEST_TRANSITIONS[from] || []).includes(to)) return { ok: false, error: "This request status change is not allowed." };
  const now = new Date();
  const recordHistoryTo = extraSet.historyTo || to;
  const cleanSet = { ...extraSet };
  delete cleanSet.historyTo;
  const request = await SecondHandRequest.findOneAndUpdate(
    { _id: requestId, status: from },
    { $set: { status: to, lastActionAt: now, ...cleanSet, ...(to === "COMPLETED" ? { completedAt: now } : {}) },
      $push: { statusHistory: { from, to: recordHistoryTo, changedBy: actorId, role, at: now, note } } },
    { new: true }
  );
  return request ? { ok: true, request } : { ok: false, error: "Request changed already or could not be found." };
};

export const deactivateListingRequests = async (listingId, actorId = "system", note = "Listing is no longer available.") => {
  const open = await SecondHandRequest.find({ listingId, status: { $in: REQUEST_ACTIVE_STATUSES } }).select("_id status buyerId listingId").lean();
  const notifications = [];
  for (const request of open) {
    const result = await transitionRequest({ requestId: request._id, from: request.status, to: "UNAVAILABLE", actorId, role: actorId === "system" ? "system" : "admin", note });
    if (result.ok) notifications.push({ userId: request.buyerId, title: "Item no longer available", message: "An item you asked about is no longer available." });
  }
  if (notifications.length) await sendSecondHandNotifications(notifications);
  return open.length;
};

export const runSecondHandMaintenance = async (now = new Date()) => {
  const expiredListings = await SecondHandListing.find({ status: "ACTIVE", expiresAt: { $lte: now } }).select("_id sellerId").limit(500).lean();
  let expiredCount = 0;
  for (const listing of expiredListings) {
    const changed = await SecondHandListing.findOneAndUpdate({ _id: listing._id, status: "ACTIVE", expiresAt: { $lte: now } }, { $set: { status: "EXPIRED" }, $push: { statusHistory: { from: "ACTIVE", to: "EXPIRED", changedBy: "system", role: "system", at: now, note: "Listing expired" } } }, { new: true });
    if (changed) { expiredCount += 1; await deactivateListingRequests(listing._id, "system", "Listing expired."); }
  }

  const reminderDeadline = new Date(now.getTime() + 2 * 86400000);
  const reminders = await SecondHandListing.find({ status: "ACTIVE", expiresAt: { $gt: now, $lte: reminderDeadline }, expiringReminderSentAt: null }).select("_id sellerId").limit(500).lean();
  for (const listing of reminders) {
    const claimed = await SecondHandListing.updateOne({ _id: listing._id, expiringReminderSentAt: null }, { $set: { expiringReminderSentAt: now } });
    if (claimed.modifiedCount) await sendSecondHandNotifications([{ userId: listing.sellerId, title: "Listing expiring soon", message: "Your Second-Hand listing expires soon. Renew it to keep it visible.", ctaPath: "/account/second-hand" }]);
  }

  const stale = await SecondHandRequest.find({ status: { $in: ["PENDING", "SELLER_CONTACTED"] }, createdAt: { $lte: new Date(now.getTime() - SECOND_HAND_LIMITS.staleRequestDays * 86400000) } }).select("_id status").limit(500).lean();
  let staleCount = 0;
  for (const request of stale) { const result = await transitionRequest({ requestId: request._id, from: request.status, to: "EXPIRED", actorId: "system", role: "system", note: "Request expired after 14 days" }); if (result.ok) staleCount += 1; }

  const overdueCutoff = new Date(now.getTime() - SECOND_HAND_LIMITS.overdueHours * 3600000);
  const overdue = await SecondHandRequest.find({ status: { $in: ["PENDING", "SELLER_CONTACTED"] }, createdAt: { $lte: overdueCutoff }, sellerRespondedAt: null, overdueFlaggedAt: null }).select("_id reference assignedAdminId").limit(500).lean();
  const admins = await getSecondHandAdminIds();
  let overdueCount = 0;
  for (const request of overdue) {
    const changed = await SecondHandRequest.findOneAndUpdate({ _id: request._id, overdueFlaggedAt: null, status: { $in: ["PENDING", "SELLER_CONTACTED"] } }, { $set: { overdueFlaggedAt: now } });
    if (changed) { overdueCount += 1; await sendSecondHandNotifications(admins.map((userId) => ({ userId, title: "Second-Hand request overdue", message: `Request ${request.reference} has had no seller response for 24 hours.`, ctaPath: "/admin/second-hand" }))); }
  }
  return { expiredCount, reminderCount: reminders.length, staleCount, overdueCount };
};

export const runPublicBuyerRequestMaintenance = async (now = new Date()) => {
  const expired = await PublicBuyerRequest.find({ status: "OPEN", expiresAt: { $lte: now } }).select("_id buyerId title").limit(500).lean();
  let expiredCount = 0;
  for (const item of expired) {
    const updated = await PublicBuyerRequest.findOneAndUpdate({ _id: item._id, status: "OPEN", expiresAt: { $lte: now } }, { $set: { status: "EXPIRED" }, $push: { statusHistory: { from: "OPEN", to: "EXPIRED", changedBy: "system", role: "system", note: "Request expired", at: now } } }, { new: true });
    if (!updated) continue;
    expiredCount += 1;
    const sellers = await PublicBuyerOffer.find({ requestId: item._id, status: "PENDING" }).distinct("sellerId");
    await PublicBuyerOffer.updateMany({ requestId: item._id, status: "PENDING" }, { $set: { status: "UNAVAILABLE" } });
    await sendSecondHandNotifications([
      { userId: item.buyerId, title: "Buyer request expired", message: `Your request “${item.title}” has expired.`, ctaPath: "/account/purchase-requests" },
      ...sellers.map((userId) => ({ userId, title: "Buyer request expired", message: `The request “${item.title}” expired before the buyer accepted an offer.`, ctaPath: "/seller/offers" })),
    ]);
  }
  return { expiredCount };
};

export const publicListingFilter = (now = new Date()) => ({ status: "ACTIVE", expiresAt: { $gt: now } });

export const countActiveSellerListings = (sellerId) => SecondHandListing.countDocuments({ sellerId, status: "ACTIVE" });

export const canSubmitInterest = (listing) => Boolean(listing && listing.status === "ACTIVE" && listing.expiresAt > new Date());

export const isActiveRequestStatus = (status) => REQUEST_ACTIVE_STATUSES.includes(status);
export const SECOND_HAND_POLICY = SECOND_HAND_LIMITS;

