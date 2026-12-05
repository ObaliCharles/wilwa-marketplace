// Products created before moderation was introduced may not have a status.
// Keep those legacy listings visible while rejecting explicit non-active states.
export const getPublicProductStatusFilter = () => ({
  $or: [
    { productStatus: "active" },
    { productStatus: { $exists: false } },
    { productStatus: "" },
    { productStatus: null },
  ],
});
