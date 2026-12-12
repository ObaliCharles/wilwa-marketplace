export const serializePublicListing = (listing, seller = null) => ({
  _id: String(listing._id), title: listing.title, description: listing.description, categoryId: listing.categoryId,
  price: listing.price, condition: listing.condition, images: listing.images || [], location: listing.location,
  defects: listing.defects || [], attributes: listing.attributes || {}, sellerType: "INDIVIDUAL",
  publishedAt: listing.publishedAt, createdAt: listing.createdAt,
  sellerTrust: seller ? {
    verifiedPhone: seller.verificationStatus === "VERIFIED" || seller.isVerified === true,
    completedSales: 0, responseRate: 0,
  } : undefined,
});

export const serializeRequestForParty = (request, viewerId) => {
  const isBuyer = String(request.buyerId) === String(viewerId);
  const isSeller = String(request.sellerId) === String(viewerId);
  if (!isBuyer && !isSeller) return null;
  return {
    _id: String(request._id), reference: request.reference, listingId: String(request.listingId),
    priceAtRequest: request.priceAtRequest, status: request.status, buyerMessage: request.buyerMessage,
    contactMethodPreference: request.contactMethodPreference, sellerResponse: request.sellerResponse,
    statusHistory: request.statusHistory || [], createdAt: request.createdAt,
    canCancel: ["PENDING", "SELLER_CONTACTED", "SELLER_CONFIRMED", "COORDINATING"].includes(request.status),
  };
};

