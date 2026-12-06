'use client'

import React, { useEffect, useRef, useState } from 'react'
import { assets } from '@/assets/assets'
import Image from 'next/image';
import { useAppContext } from '@/context/AppContext';
import { getProductStockSnapshot } from '@/lib/productStock';
import { getProductRatingSnapshot } from '@/lib/productRating';
import { getDisplayDiscountPercent } from '@/lib/productListing';

const tagToneClasses = {
    orange: "bg-orange-50 text-orange-700 border-orange-200",
    green: "bg-emerald-50 text-emerald-700 border-emerald-200",
    blue: "bg-sky-50 text-sky-700 border-sky-200",
    red: "bg-rose-50 text-rose-700 border-rose-200",
    purple: "bg-violet-50 text-violet-700 border-violet-200",
    gray: "bg-gray-50 text-gray-700 border-gray-200",
};

const getProductImage = (product) => {
    const image = Array.isArray(product?.image) ? product.image[0] : product?.image;
    if (typeof image === "string" && image.trim()) return image.trim();
    if (image && typeof image === "object" && typeof image.src === "string") return image.src;
    return assets.upload_area;
};

const ProductCard = ({ product, listingStyle = false, compactAddButton = false, circleAddButton = false }) => {
    const { addToCart, formatCurrency, navigate, prefetchRoute, toggleProductLike, tagsBySlug, triggerCartFly } = useAppContext();
    const productHref = `/product/${product._id}`;
    const [liking, setLiking] = useState(false);
    const [liked, setLiked] = useState(Boolean(product.likedByCurrentUser));
    const [isAdding, setIsAdding] = useState(false);
    const [addedFeedback, setAddedFeedback] = useState(false);
    const feedbackTimeoutRef = useRef(null);
    const imageBoxRef = useRef(null);

    const discountPercent = getDisplayDiscountPercent(product);
    const stockSnapshot = getProductStockSnapshot(product);
    const isOutOfStock = stockSnapshot.status === 'out';
    const { rating, reviewCount, hasRating, filledStars } = getProductRatingSnapshot(product);
    const soldCount = Math.max(0, Number(product.soldCount) || 0);
    // Only admin-set merchandising tags render as badges. Computed "system"
    // labels (New Arrival / flash-deal / trending) are intentionally not shown
    // on the card.
    const badgeTags = (Array.isArray(product.tags)
      ? product.tags.map((slug) => tagsBySlug.get(slug)).filter(Boolean)
      : []).slice(0, 3);
    const stockBarWidth = stockSnapshot.status === "out"
      ? 0
      : stockSnapshot.status === "low"
        ? 28
        : 62;

    const handleLikeClick = async (e) => {
        e.stopPropagation();
        if (liking) return;

        const nextLiked = !liked;
        setLiked(nextLiked);
        setLiking(true);
        const result = await toggleProductLike(product._id);
        if (!result?.success) {
            setLiked(!nextLiked);
        } else if (typeof result.product?.likedByCurrentUser === "boolean") {
            setLiked(result.product.likedByCurrentUser);
        }
        setLiking(false);
    };

    const handleAddToCart = async (e) => {
        e.stopPropagation();
        if (isAdding || isOutOfStock) return;

        setIsAdding(true);
        const result = await addToCart(product._id);
        setIsAdding(false);

        if (result?.success) {
            triggerCartFly(imageBoxRef.current, getProductImage(product));
            setAddedFeedback(true);
            if (feedbackTimeoutRef.current) window.clearTimeout(feedbackTimeoutRef.current);
            feedbackTimeoutRef.current = window.setTimeout(() => setAddedFeedback(false), 1400);
        }
    };

    const handleBuyNow = async (e) => {
        e.stopPropagation();
        if (isAdding || isOutOfStock) return;

        setIsAdding(true);
        const result = await addToCart(product._id);
        setIsAdding(false);

        if (result?.success) {
            navigate('/cart');
        }
    };

    useEffect(() => {
        setLiked(Boolean(product.likedByCurrentUser));
    }, [product.likedByCurrentUser]);

    useEffect(() => {
        return () => {
            if (feedbackTimeoutRef.current) window.clearTimeout(feedbackTimeoutRef.current);
        };
    }, []);

    return (
        <article
            onClick={() => {
                navigate(productHref);
                scrollTo(0, 0);
            }}
            onMouseEnter={() => prefetchRoute(productHref)}
            onFocus={() => prefetchRoute(productHref)}
            className={`group interactive-lift flex h-full min-w-0 cursor-pointer flex-col overflow-hidden bg-white transition ${listingStyle ? compactAddButton ? "rounded-2xl p-2 shadow-[0_5px_16px_rgba(23,36,58,0.07)] hover:shadow-[0_9px_22px_rgba(23,36,58,0.11)]" : "rounded-2xl p-2.5 shadow-[0_6px_20px_rgba(23,36,58,0.07)] hover:shadow-[0_9px_24px_rgba(23,36,58,0.1)]" : "rounded-2xl p-2.5 shadow-[0_6px_20px_rgba(23,36,58,0.07)] hover:shadow-[0_9px_24px_rgba(23,36,58,0.1)]"}`}
        >
            <div ref={imageBoxRef} className={`relative flex items-center justify-center overflow-hidden ${compactAddButton ? "aspect-square rounded-lg bg-white" : "aspect-[1.12/1]"} rounded-xl bg-white`}>
                <Image
                    src={getProductImage(product)}
                    alt={product.name}
                    className={`h-full w-full object-contain transition duration-200 ease-snappy group-hover:scale-[1.03] ${compactAddButton ? "p-1" : listingStyle ? "p-1.5" : "p-3"}`}
                    width={360}
                    height={320}
                    sizes="(max-width: 639px) 44vw, (max-width: 1023px) 30vw, (max-width: 1535px) 22vw, 18vw"
                    priority={false}
                    placeholder="blur"
                    blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R+IRjWjBqO6O2mhP//Z"
                />
                {discountPercent ? (
                    <span className={`absolute rounded-full bg-rose-500 font-bold text-white shadow-sm ${compactAddButton ? "left-1 top-1 px-1.5 py-0.5 text-[9px]" : listingStyle ? "left-2 top-2 px-2.5 py-1 text-xs md:left-0 md:top-0 md:rounded-br-md md:rounded-tl-md md:rounded-bl-none md:rounded-tr-none" : "left-0 top-0 px-2.5 py-1 text-xs rounded-br-md rounded-tl-md"}`}>
                        -{discountPercent}%
                    </span>
                ) : null}
                <button
                  onClick={handleLikeClick}
                  className={`absolute flex items-center justify-center rounded-full border border-white shadow-sm transition ${compactAddButton ? "right-1 top-1 h-6 w-6" : "right-2 top-2 h-9 w-9 md:h-8 md:w-8"} ${
                    liked
                      ? "border-red-100 bg-red-50 text-red-600"
                      : "border-gray-200 bg-white hover:border-orange-200"
                  } ${liking ? "opacity-60" : ""}`}
                  aria-label={liked ? "Unlike product" : "Like product"}
                >
                    <svg className={compactAddButton ? "h-3 w-3" : "h-4 w-4"} aria-hidden="true" viewBox="0 0 24 24" fill={liked ? "currentColor" : "none"}>
                        <path d="M20.8 4.6a5.4 5.4 0 0 0-7.6 0L12 5.8l-1.2-1.2a5.4 5.4 0 0 0-7.6 7.6L12 21l8.8-8.8a5.4 5.4 0 0 0 0-7.6Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
                    </svg>
                </button>
                {compactAddButton || circleAddButton ? (
                  <button
                    type="button"
                    onClick={handleAddToCart}
                    disabled={isAdding || isOutOfStock}
                    aria-label={isOutOfStock ? `${product.name} is sold out` : `Add ${product.name} to cart`}
                    className={`absolute flex items-center justify-center rounded-full bg-gradient-to-br from-[#ff7a1a] to-[#f36a0a] text-white shadow-[0_3px_9px_rgba(243,106,10,0.26)] transition-transform duration-200 hover:scale-105 active:scale-90 disabled:cursor-not-allowed disabled:bg-gray-300 ${compactAddButton ? "bottom-1 right-1 h-7 w-7" : "bottom-2 right-2 h-9 w-9"}`}
                  >
                    {isOutOfStock ? <span className="text-[8px] font-bold">Out</span> : <svg className={`h-4 w-4 ${isAdding ? "animate-plus-roll" : ""}`} viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>}
                  </button>
                ) : null}
            </div>

            <h3 className={`line-clamp-2 font-semibold text-[#111b3a] ${compactAddButton ? "mt-1 min-h-[2rem] text-[11px] leading-4" : `mt-2 min-h-[2.25rem] leading-[1.15rem] ${listingStyle ? "text-[13px]" : "text-sm"}`}`}>
                {product.name}
            </h3>

            {badgeTags.length ? (
                <div className="mt-1 flex flex-wrap gap-1">
                    {badgeTags.map((tag) => (
                        <span
                            key={tag.slug}
                            className={`rounded-full border px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide ${tagToneClasses[tag.color] || tagToneClasses.gray}`}
                        >
                            {tag.name}
                        </span>
                    ))}
                </div>
            ) : null}

            <div className={`mt-1 flex items-center gap-1 text-[10px] text-gray-500 ${listingStyle ? "hidden sm:flex" : ""}`}>
                {reviewCount > 0 ? <span className="flex items-center gap-0.5">
                    {[0, 1, 2, 3, 4].map((star) => (
                        <Image
                            key={star}
                            src={star < filledStars ? assets.star_icon : assets.star_dull_icon}
                            alt=""
                            className="h-3 w-3"
                        />
                    ))}
                </span> : null}
                <span>{reviewCount > 0 ? `${hasRating ? rating.toFixed(1) : "New"} (${reviewCount})` : "No reviews yet"}</span>
            </div>

            {!compactAddButton && (product.publicLocation?.displayName || product.publicLocation?.distanceLabel || product.sellerLocation || product.location) ? (
                <div className={`mt-1.5 flex min-w-0 flex-wrap items-center gap-1.5 ${listingStyle ? "text-[10px]" : "text-[11px]"}`}>
                    {product.publicLocation?.displayName || product.sellerLocation || product.location ? <span className="inline-flex max-w-full min-w-0 items-center gap-1 rounded-full bg-[#f5f6f8] px-2 py-1 font-medium text-[#596477]" title={product.publicLocation?.displayName || product.sellerLocation || product.location || undefined}>
                      <svg className="h-3 w-3 shrink-0 text-[#f36a0a]" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20 10c0 5.1-8 11-8 11S4 15.1 4 10a8 8 0 1 1 16 0Z" stroke="currentColor" strokeWidth="1.8"/><circle cx="12" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.8"/></svg>
                      <span className="truncate">{product.publicLocation?.displayName || product.sellerLocation || product.location}</span>
                    </span> : null}
                    {product.publicLocation?.distanceLabel ? <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#fff0e5] px-2 py-1 font-semibold text-[#b84a0a]">
                      <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.7"/><path d="M12 7v5l3 2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>
                      {product.publicLocation.distanceLabel.replace(" away", " from you")}
                    </span> : null}
                </div>
            ) : null}

            <div className={`mt-1.5 space-y-1 ${compactAddButton ? "hidden" : ""}`}>
                {stockSnapshot.hasTrackedStock ? (
                    <div className="space-y-0.5">
                        <div className="h-1 overflow-hidden rounded-full bg-gray-100">
                        <div
                            className={`h-full rounded-full ${
                                stockSnapshot.status === "out"
                                    ? "bg-gray-300"
                                    : stockSnapshot.status === "low"
                                        ? "bg-rose-500"
                                        : "bg-orange-500"
                            }`}
                            style={{ width: `${stockBarWidth}%` }}
                        />
                    </div>
                        <p className="text-[10px] font-medium text-[#687386]">{stockSnapshot.label}</p>
                    </div>
                ) : null}
                {soldCount > 0 ? (
                    <p className="text-[10px] font-medium text-[#687386]">{soldCount} sold</p>
                ) : null}
            </div>

            <div className="mt-auto pt-1.5">
                <p className={`font-black leading-tight ${compactAddButton ? "text-[13px] text-[#f36a0a]" : listingStyle ? "text-[15px] text-[#f36a0a]" : "text-base text-gray-950"}`}>{formatCurrency(product.offerPrice || product.price)}</p>
                {product.price > product.offerPrice && (
                    <p className={`font-medium text-gray-400 line-through ${listingStyle ? "text-[10px]" : "text-[11px]"}`}>{formatCurrency(product.price)}</p>
                )}
            </div>

            {!compactAddButton && !circleAddButton ? <button
              onClick={handleAddToCart}
              disabled={isAdding || isOutOfStock}
              className={`mt-2 w-full px-3 py-2 text-xs font-semibold transition ${listingStyle ? "rounded-full bg-gradient-to-r from-[#ff7a1a] to-[#f36a0a] text-white shadow-[0_5px_14px_rgba(243,106,10,0.2)]" : "rounded-full bg-gradient-to-r from-[#ff7a1a] to-[#f36a0a] text-white shadow-[0_5px_14px_rgba(243,106,10,0.2)]"} ${
                isOutOfStock
                  ? 'cursor-not-allowed bg-slate-100 text-slate-500'
                  : isAdding
                  ? 'cursor-wait bg-orange-500 text-white opacity-75'
                  : addedFeedback
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'hover:brightness-105'
              }`}
            >
                {listingStyle && !isOutOfStock && !isAdding && !addedFeedback ? <svg className="mr-1.5 inline h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 4h2.2l2 10.2a2 2 0 0 0 2 1.6h7.3a2 2 0 0 0 1.9-1.5L20 8H6M10 20h.01M17 20h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg> : null}
                {isOutOfStock ? 'Sold out' : isAdding ? 'Adding...' : addedFeedback ? 'Added' : 'Add to Cart'}
            </button> : null}
            {!circleAddButton ? <button
              onClick={handleBuyNow}
              disabled={isAdding || isOutOfStock}
              className={`mt-1 w-full rounded-md border border-orange-600 px-3 py-1.5 text-[11px] font-semibold text-orange-600 transition hover:bg-orange-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-500 ${listingStyle ? "hidden md:block" : ""}`}
            >
                Buy now
            </button> : null}
        </article>
    )
}

export default React.memo(ProductCard)
