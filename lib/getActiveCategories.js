import "server-only";

import connectDB from "@/config/db";
import Category from "@/models/Category";
import { unstable_cache } from "next/cache";

const getCachedActiveCategories = unstable_cache(async () => {
  await connectDB();
  const categories = await Category.find({ isActive: true })
    .sort({ parentValue: 1, sortOrder: 1, name: 1 })
    .lean();
  return JSON.parse(JSON.stringify(categories));
}, ["wilwa-active-categories-v1"], { revalidate: 300, tags: ["wilwa-active-categories"] });

export const getActiveCategoriesSafe = async () => {
  try {
    return await getCachedActiveCategories();
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error("Unable to load initial categories:", error?.message || error);
    }
    return [];
  }
};
