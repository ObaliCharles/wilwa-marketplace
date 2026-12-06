'use client'
import React from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import MarketplaceIcon from "@/components/MarketplaceIcon";
import Skeleton from "@/components/Skeleton";
import { useAppContext } from "@/context/AppContext";
import { useClerk, useUser } from "@clerk/nextjs";

const WishlistPage = () => {
  const { products, loadingProducts, navigate } = useAppContext();
  const { user, isLoaded } = useUser();
  const { openSignIn } = useClerk();

  const likedProducts = products.filter((product) => product.likedByCurrentUser);
  const isHydrating = !isLoaded || (user && loadingProducts && products.length === 0);

  return (
    <>
      <Navbar hideMobileHeader mobilePageTitle="Wishlist" showMobilePageSearch={false} mobilePageHeaderVariant="compact" />
      <main className="min-h-screen bg-[radial-gradient(ellipse_at_100%_0%,rgba(255,122,26,0.1),transparent_32%),#fffaf6] px-3 py-4 pb-24 sm:px-6 md:py-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
        <header className="mb-5 flex items-center justify-between gap-3 rounded-[1.5rem] bg-gradient-to-r from-[#fff0e5] via-[#fff7f0] to-white p-4 shadow-[0_8px_24px_rgba(23,36,58,0.055)] sm:p-5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-[#ef5b22] shadow-[0_4px_14px_rgba(23,36,58,0.07)]"><MarketplaceIcon type="heart" className="h-5 w-5" /></span>
            <div className="min-w-0">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-[#e85c08]">Your collection</p>
          <h1 className="mt-0.5 text-lg font-extrabold tracking-tight text-[#17243a]">Wishlist</h1>
          <p className="mt-0.5 text-xs text-[#7b8497]">
            {likedProducts.length
              ? `${likedProducts.length} saved item${likedProducts.length === 1 ? "" : "s"}`
              : "Items you like are saved here"}
          </p>
          </div>
          </div>
          {likedProducts.length ? <span className="flex h-9 min-w-9 shrink-0 items-center justify-center rounded-full bg-white px-3 text-xs font-extrabold text-[#e85c08] shadow-sm">{likedProducts.length}</span> : null}
        </header>

        {isHydrating ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="rounded-2xl bg-white p-2.5 shadow-[0_7px_22px_rgba(23,36,58,0.055)] sm:p-3">
                <Skeleton className="aspect-square rounded-xl bg-[#faf8f6]" />
                <Skeleton className="mt-3 h-3.5 w-4/5 rounded-full" />
                <Skeleton className="mt-2 h-3 w-3/5 rounded-full" />
                <div className="mt-3 flex items-center justify-between"><Skeleton className="h-4 w-20 rounded-full bg-[#fff0e5]" /><Skeleton className="h-8 w-8 rounded-full bg-[#ffe4d2]" /></div>
              </div>
            ))}
          </div>
        ) : !user ? (
          <div className="rounded-[1.5rem] bg-white px-5 py-14 text-center shadow-[0_8px_24px_rgba(23,36,58,0.06)]">
            <p className="text-sm font-medium text-gray-700">Sign in to see your wishlist</p>
            <p className="mt-1 text-xs text-gray-500">Tap the heart on any product to save it here.</p>
            <button type="button" onClick={() => openSignIn()} className="mt-4 rounded-full bg-orange-600 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-orange-700">
              Sign in
            </button>
          </div>
        ) : likedProducts.length === 0 ? (
          <div className="rounded-[1.5rem] bg-white px-5 py-14 text-center shadow-[0_8px_24px_rgba(23,36,58,0.06)]">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#fff3e9] to-[#ffe2cb] text-[#f36a0a] shadow-[0_6px_16px_rgba(200,91,24,0.12)]"><MarketplaceIcon type="heart" className="h-7 w-7" /></span>
            <p className="mt-3 text-sm font-medium text-gray-700">Nothing saved yet</p>
            <p className="mt-1 text-xs text-gray-500">Tap the heart on any product to keep it here for later.</p>
            <button type="button" onClick={() => navigate("/all-products")} className="mt-4 rounded-full bg-orange-600 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-orange-700">
              Start browsing
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {likedProducts.map((product) => (
              <ProductCard key={product._id} product={product} listingStyle circleAddButton />
            ))}
          </div>
        )}
        </div>
      </main>
      <Footer />
    </>
  );
};

export default WishlistPage;
