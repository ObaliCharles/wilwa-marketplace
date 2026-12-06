import { NextResponse } from "next/server";
import connectDB from "@/config/db";
import Address from "@/models/Address";
import Product from "@/models/Product";
import { calculateDeliveryFee, DELIVERY_MODES, normalizeDeliveryMode } from "@/lib/orderLifecycle";
import { getShortestRoadDistanceKm, isRoadRoutingConfigured } from "@/lib/deliveryRouting";
import { areValidCoordinates } from "@/lib/productLocation";
import { getPublicProductStatusFilter } from "@/lib/publicProductStatus";
import { getRequestUserId } from "@/lib/requestAuth";
import { checkRateLimit, rateLimitResponse } from "@/lib/rateLimit";

export async function POST(request) {
  try {
    const userId = await getRequestUserId(request);
    if (!userId) return NextResponse.json({ success: false, message: "Not authenticated" }, { status: 401 });
    const rateCheck = checkRateLimit(`delivery-estimate:${userId}`, { limit: 20, windowMs: 60000 });
    if (!rateCheck.allowed) return NextResponse.json(rateLimitResponse(rateCheck.retryAfterSeconds), { status: 429 });

    const { address: addressId, items = [], deliveryMode } = await request.json();
    const normalizedMode = normalizeDeliveryMode(deliveryMode);
    if (normalizedMode === DELIVERY_MODES.PICKUP) {
      return NextResponse.json({ success: true, deliveryFee: 0, distanceBased: false });
    }
    if (!addressId || !Array.isArray(items) || !items.length || items.length > 100) {
      return NextResponse.json({ success: false, message: "Choose a delivery address and valid cart items." }, { status: 400 });
    }

    await connectDB();
    const [address, products] = await Promise.all([
      Address.findOne({ _id: addressId, userId }).lean(),
      Product.find({
        _id: { $in: items.map((item) => item.product).filter(Boolean) },
        ...getPublicProductStatusFilter(),
      }).select("userId sellerLocation location lat lng").lean(),
    ]);
    if (!address) return NextResponse.json({ success: false, message: "Choose one of your saved delivery addresses." }, { status: 404 });

    const sellers = new Map();
    for (const product of products) {
      const sellerId = String(product.userId || "");
      if (!sellerId) continue;
      const coordinates = areValidCoordinates(product.lat, product.lng)
        ? { lat: Number(product.lat), lng: Number(product.lng) }
        : null;
      const seller = sellers.get(sellerId) || {
        sellerLocation: product.sellerLocation || product.location || "",
        origin: coordinates,
      };
      if (!seller.origin && coordinates) seller.origin = coordinates;
      sellers.set(sellerId, seller);
    }

    const destination = areValidCoordinates(address.latitude, address.longitude)
      ? { lat: Number(address.latitude), lng: Number(address.longitude) }
      : null;
    const estimates = await Promise.all([...sellers.values()].map(async (seller) => {
      const routeDistanceKm = destination && seller.origin && isRoadRoutingConfigured()
        ? await getShortestRoadDistanceKm(seller.origin, destination)
        : null;
      return {
        fee: calculateDeliveryFee({
          deliveryMode: normalizedMode,
          sellerLocation: seller.sellerLocation,
          address,
          routeDistanceKm,
        }),
        routed: Number.isFinite(routeDistanceKm),
      };
    }));

    return NextResponse.json({
      success: true,
      deliveryFee: estimates.reduce((sum, estimate) => sum + estimate.fee, 0),
      distanceBased: estimates.length > 0 && estimates.every((estimate) => estimate.routed),
    });
  } catch (error) {
    console.error("Delivery fee estimate failed", error);
    return NextResponse.json({ success: false, message: "Unable to estimate delivery fee." }, { status: 500 });
  }
}
