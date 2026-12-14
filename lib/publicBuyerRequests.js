export const PUBLIC_REQUEST_MAX_IMAGES = 5;
export const PUBLIC_OFFER_MAX_IMAGES = 8;
export const PUBLIC_REQUEST_MAX_BUDGET = 1000000000;

export const isAllowedMarketplaceImage = (url) => {
  if (typeof url !== "string") return false;
  try { const parsed = new URL(url); return parsed.protocol === "https:" && parsed.hostname === "res.cloudinary.com"; } catch { return false; }
};

export const normalizePublicRequestInput = (body) => {
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const category = typeof body.category === "string" ? body.category.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const location = typeof body.location === "string" ? body.location.trim() : "";
  const maximumBudget = Number(body.maximumBudget);
  const minimumBudget = body.minimumBudget === "" || body.minimumBudget == null ? null : Number(body.minimumBudget);
  const preferredCondition = String(body.preferredCondition || "");
  const images = Array.isArray(body.images) ? body.images : [];
  const additionalRequirements = typeof body.additionalRequirements === "string" ? body.additionalRequirements.trim() : "";
  const expiryDays = Number(body.expiryDays || 14);
  const conditions = ["NEW_UNUSED", "LIKE_NEW", "GOOD", "FAIR", "ANY"];
  if (title.length < 3 || title.length > 100 || !category || category.length > 80 || description.length < 10 || description.length > 3000 || !Number.isInteger(maximumBudget) || maximumBudget < 1 || maximumBudget > PUBLIC_REQUEST_MAX_BUDGET || (minimumBudget !== null && (!Number.isInteger(minimumBudget) || minimumBudget < 1 || minimumBudget > maximumBudget)) || !conditions.includes(preferredCondition) || !location || location.length > 120 || additionalRequirements.length > 1000 || ![3, 7, 14, 30].includes(expiryDays) || images.length > PUBLIC_REQUEST_MAX_IMAGES || images.some((url) => !isAllowedMarketplaceImage(url))) {
    return { ok: false, message: "Check the request details, budget, location, condition, photos and expiry period." };
  }
  return { ok: true, value: { title, category, description, maximumBudget, minimumBudget, preferredCondition, location, images, additionalRequirements, expiryDays } };
};
