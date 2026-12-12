import crypto from "node:crypto";
import Area from "@/models/Area";
import { LISTING_CONDITIONS, SECOND_HAND_LIMITS } from "@/lib/secondHandConfig";

const ALLOWED_CATEGORIES = ["Phones & Tablets", "Computers & Electronics", "Fashion", "Home & Living", "Appliances", "Audio", "Accessories", "Sports & Outdoors", "Other"];

const text = (value, max) => typeof value === "string" ? value.trim().slice(0, max) : "";

export const validateListingInput = async (body, { draft = false } = {}) => {
  const title = text(body.title, 100);
  const description = text(body.description, 4000);
  const categoryId = text(body.categoryId, 80);
  const price = Number(body.price);
  const condition = String(body.condition || "");
  const images = Array.isArray(body.images) ? body.images.filter((url) => {
    if (typeof url !== "string") return false;
    try { const parsed = new URL(url); return parsed.protocol === "https:" && parsed.hostname === "res.cloudinary.com"; } catch { return false; }
  }).slice(0, SECOND_HAND_LIMITS.images) : [];
  const areaId = text(body.location?.areaId, 80);
  if (categoryId && !ALLOWED_CATEGORIES.includes(categoryId)) return { ok: false, message: "Choose a valid category." };
  if (areaId && !/^[a-f\d]{24}$/i.test(areaId)) return { ok: false, message: "Choose a valid area." };
  const area = areaId ? await Area.findById(areaId).lean() : null;
  if (areaId && !area) return { ok: false, message: "Choose a valid area." };
  const complete = title.length >= 3 && description.length >= 10 && categoryId && Number.isInteger(price) && price > 0 && LISTING_CONDITIONS.includes(condition) && images.length > 0 && area;
  if (!draft && !complete) return { ok: false, message: "Complete the title, description, category, price, condition, photos, and location." };
  if (title.length > 100 || description.length > 4000 || !Array.isArray(body.images) || body.images.length > SECOND_HAND_LIMITS.images) return { ok: false, message: "Please check the listing details and photo limit." };
  let districtArea = area;
  while (districtArea?.parentId) {
    const parent = await Area.findById(districtArea.parentId).lean();
    if (!parent) break;
    districtArea = parent;
  }
  const location = area ? { district: text(districtArea?.name || body.location?.district || "", 100), area: area.name, areaId: area._id } : null;
  if (location && (!location.district || !location.area)) return { ok: false, message: "Choose a district and area." };
  const attrs = body.attributes && typeof body.attributes === "object" && !Array.isArray(body.attributes) ? body.attributes : {};
  const category = categoryId.toLowerCase();
  const attributeKeys = category.includes("phone") ? ["brand", "model", "storage", "batteryHealth"]
    : category.includes("laptop") || category.includes("computer") ? ["processor", "ram", "storage"]
      : category.includes("cloth") || category.includes("fashion") ? ["size"] : [];
  const attributes = Object.fromEntries(attributeKeys.filter((key) => attrs[key]).map((key) => [key, text(String(attrs[key]), 80)]));
  const defects = Array.isArray(body.defects) ? body.defects.map((item) => text(item, 200)).filter(Boolean).slice(0, 20) : [];
  return { ok: true, value: {
    title, description, categoryId, price: Number.isInteger(price) && price > 0 ? price : 1,
    condition: LISTING_CONDITIONS.includes(condition) ? condition : "GOOD", images, location,
    defects, attributes, imei: category.includes("phone") ? text(body.imei, 32) : "",
    imageHashes: Array.isArray(body.imageHashes) && body.imageHashes.length === images.length && body.imageHashes.every((hash) => /^[a-f0-9]{64}$/i.test(String(hash)))
      ? body.imageHashes.slice(0, images.length)
      : images.map((url) => crypto.createHash("sha256").update(url).digest("hex")),
  } };
};

