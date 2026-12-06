'use client'
import React, { useEffect, useMemo, useState } from "react";
import { CartIcon } from "@/assets/assets";
import OrderSummary from "@/components/OrderSummary";
import CartItemRow, { CartProductImage } from "@/components/CartItemRow";
import Image from "next/image";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useAppContext } from "@/context/AppContext";
import Skeleton from "@/components/Skeleton";
import { categoryMatchesSelection } from "@/lib/marketplaceCategories";
import { sortProductsForLiveShowcase } from "@/lib/liveCommerce";

const CartItemSkeleton = () => (
  <article className="flex gap-3 rounded-2xl bg-white p-3 shadow-[0_7px_22px_rgba(23,36,58,0.06)]">
    <Skeleton className="h-16 w-16 shrink-0 rounded-xl bg-[#faf8f6]" />
    <div className="min-w-0 flex-1 py-0.5">
      <Skeleton className="h-3.5 w-3/4 rounded-full" />
      <Skeleton className="mt-2 h-3 w-1/3 rounded-full" />
      <div className="mt-2 flex items-center justify-between"><Skeleton className="h-7 w-20 rounded-full bg-[#fff0e5]" /><Skeleton className="h-3.5 w-16 rounded-full" /></div>
    </div>
  </article>
);

const Cart = () => {
  const {
    products,
    navigate,
    addToCart,
    updateCartQuantity,
    getCartCount,
    formatCurrency,
    resolvedCartItems,
    cartMutatingItemIds,
    loadingProducts,
    loadingUser,
  } = useAppContext();
  const visibleCartItemIds = Object.keys(resolvedCartItems).filter((itemId) => resolvedCartItems[itemId] > 0);
  const isCartHydrating = loadingUser || (loadingProducts && visibleCartItemIds.length > 0);
  const cartCount = getCartCount();

  // Cross-sell: best performers from the same categories as the cart items.
  const crossSellProducts = useMemo(() => {
    if (!visibleCartItemIds.length || !products.length) return [];
    const inCart = new Set(visibleCartItemIds);
    const cartCategories = [...new Set(
      visibleCartItemIds
        .map((itemId) => products.find((entry) => entry._id === itemId)?.category)
        .filter(Boolean)
    )];
    if (!cartCategories.length) return [];
    return sortProductsForLiveShowcase(
      products.filter((product) => !inCart.has(product._id)
        && cartCategories.some((category) => categoryMatchesSelection(product.category, category)))
    ).slice(0, 8);
    // visibleCartItemIds is derived fresh each render from resolvedCartItems.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products, resolvedCartItems]);

  return (
    <>
      <Navbar hideMobileHeader />
      <main className="min-h-screen bg-[radial-gradient(ellipse_at_100%_0%,rgba(255,122,26,0.10),transparent_32%),radial-gradient(ellipse_at_0%_100%,rgba(255,122,26,0.06),transparent_28%),#fffdfb] px-3 pb-8 pt-0 sm:px-6 md:py-4 lg:px-8">
        {/* Matches the compact MobilePageHeader in Navbar. The negative margin
            has to track the main's padding at every breakpoint or the bar stops
            being full-bleed between sm and md. */}
        <div className="sticky top-0 z-30 -mx-3 mb-3 bg-white px-3 pb-2 pt-2.5 shadow-[0_5px_18px_rgba(23,36,58,0.045)] sm:-mx-6 sm:px-6 md:hidden">
          <div className="flex items-center justify-between gap-2">
            <button type="button" onClick={() => window.history.back()} aria-label="Go back" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f7f4f1] text-[#17243a]">
              <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none"><path d="M15 5 8 12l7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
            <h1 className="truncate text-[15px] font-bold tracking-tight text-[#17243a]">Your Cart <span className="ml-1 text-[11px] font-semibold text-[#8991a0]">({cartCount})</span></h1>
            <button
              type="button"
              onClick={() => visibleCartItemIds.forEach((id) => updateCartQuantity(id, 0))}
              disabled={visibleCartItemIds.length === 0}
              className="shrink-0 rounded-full bg-[#fff0e5] px-3 py-1.5 text-[10px] font-bold text-[#e85c08] transition hover:bg-[#ffe5d2] disabled:opacity-40"
            >
              Clear
            </button>
          </div>
        </div>

        <div className="mx-auto w-full max-w-5xl">
          <header className="hidden md:block mb-3">
            <h1 className="text-xl font-bold tracking-tight text-[#17243a]">Your Cart</h1>
            <p className="mt-0.5 text-xs font-medium text-[#737d8e]">{cartCount} item{cartCount === 1 ? "" : "s"} ready for checkout</p>
          </header>

          {/* Two-pane from md up. Tablets have the width for it, and waiting
              until lg left an awkward full-width summary on iPad portrait. */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_16rem] md:gap-4 lg:grid-cols-[minmax(0,1fr)_17.5rem]">
            <section className="space-y-3">
              {isCartHydrating && Array.from({ length: Math.max(1, Math.min(visibleCartItemIds.length || 2, 3)) }).map((_, i) => (
                <CartItemSkeleton key={i} />
              ))}

              {!isCartHydrating && visibleCartItemIds.length === 0 && (
                <div className="rounded-[1.5rem] bg-white px-5 py-9 text-center shadow-[0_10px_28px_rgba(23,36,58,0.07)]">
                  <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#fff3e9] to-[#ffe2cb] text-[#f36a0a] shadow-[0_6px_16px_rgba(200,91,24,0.12)]"><CartIcon className="h-7 w-7" /></span>
                  <p className="mt-3 text-base font-bold text-[#17243a]">Your cart is waiting</p>
                  <p className="mt-1 text-xs text-[#737d8e]">Find something you love and it will show up here.</p>
                  <button type="button" onClick={() => navigate("/all-products")} className="mt-4 rounded-full bg-gradient-to-r from-[#ff7a1a] to-[#f36a0a] px-5 py-2.5 text-xs font-bold text-white shadow-[0_5px_14px_rgba(243,106,10,0.24)] transition hover:brightness-105">Browse products</button>
                </div>
              )}

              {!isCartHydrating && visibleCartItemIds.map((itemId) => {
                const product = products.find((entry) => entry._id === itemId);
                const quantity = resolvedCartItems[itemId];
                if (quantity <= 0 || !product) return null;

                return (
                  <CartItemRow
                    key={itemId}
                    product={product}
                    quantity={quantity}
                    isMutating={cartMutatingItemIds.has(itemId)}
                    formatCurrency={formatCurrency}
                    onOpen={() => navigate(`/product/${product._id}`)}
                    onIncrease={() => addToCart(product._id)}
                    onDecrease={() => updateCartQuantity(product._id, quantity - 1)}
                    onRemove={() => updateCartQuantity(product._id, 0)}
                  />
                );
              })}
            </section>

            <div className="md:sticky md:top-4 md:self-start">
              <OrderSummary />
            </div>
          </div>

          {crossSellProducts.length > 0 ? (
            <section className="mt-6">
              <h2 className="mb-2.5 text-base font-bold tracking-tight text-[#17243a]">You may also like</h2>
              <div className="scrollbar-none flex gap-2.5 overflow-x-auto pb-1">
                {crossSellProducts.map((product) => (
                  <div key={`cross-${product._id}`} className="w-[7.6rem] shrink-0 rounded-2xl bg-white p-2.5 shadow-[0_6px_18px_rgba(23,36,58,0.06)]">
                    <button type="button" onClick={() => navigate(`/product/${product._id}`)} className="block w-full text-left">
                      <span className="flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-[#fffaf6]">
                        <CartProductImage product={product} />
                      </span>
                      <span className="mt-1.5 line-clamp-1 text-[11px] font-semibold text-gray-900">{product.name}</span>
                      <span className="block text-[11.5px] font-bold text-gray-950">{formatCurrency(product.offerPrice || product.price)}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void addToCart(product._id)}
                      className="mt-1.5 w-full rounded-full bg-[#fff0e5] py-1.5 text-[10.5px] font-bold text-[#e85c08] transition hover:bg-[#ffe5d2]"
                    >
                      Add
                    </button>
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      </main>
      <Footer />
    </>
  );
};

export default Cart;
