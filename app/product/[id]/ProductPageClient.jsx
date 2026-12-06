"use client"
import { useEffect, useRef, useState } from "react";
import { assets } from "@/assets/assets";
import ProductCard from "@/components/ProductCard";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Image from "next/image";
import { useParams } from "next/navigation";
import { useAppContext } from "@/context/AppContext";
import React from "react";
import axios from "axios";
import ProductRating from "@/components/ProductRating";
import { ProductDetailSkeleton } from "@/components/PageSkeletons";
import ProductActivityChips from "@/components/ProductActivityChips";
import SellerTrustBadge from "@/components/SellerTrustBadge";
import { getLocationLabel, getProductActivitySnapshot, sortProductsForLiveShowcase } from "@/lib/liveCommerce";
import { getProductStockSnapshot } from "@/lib/productStock";
import { categoryMatchesSelection } from "@/lib/marketplaceCategories";
import { recordRecentlyViewed } from "@/lib/recentlyViewed";
import ProductReviews from "@/components/product/ProductReviews";
import { getDisplayDiscountPercent } from "@/lib/productListing";

const Product = ({ initialProduct = null }) => {

    const { id } = useParams();

    const { products, addToCart, formatCurrency, navigate, prefetchRoute, toggleProductLike, triggerCartFly, fetchProductData: refreshCatalogue, getToken, authReady } = useAppContext()

    const [mainImage, setMainImage] = useState(null);
    // The route provides this public product from the server on first load.
    // This keeps the actual product content in the initial HTML for crawlers
    // and visitors, while the client can still refresh it for signed-in state.
    const [productData, setProductData] = useState(initialProduct);
    const [loadingProduct, setLoadingProduct] = useState(!initialProduct);
    const [productError, setProductError] = useState("");
    const [showFullDescription, setShowFullDescription] = useState(false);
    const [liking, setLiking] = useState(false);
    const [shareMenuOpen, setShareMenuOpen] = useState(false);
    const [shareFeedback, setShareFeedback] = useState("");
    const mainImageRef = useRef(null);
    const shareMenuRef = useRef(null);
    const [cartAction, setCartAction] = useState(null);
    const [addedFeedback, setAddedFeedback] = useState(false);
    const feedbackTimeoutRef = useRef(null);

    useEffect(() => {
        let ignore = false;

        const loadProduct = async () => {
            if (!id) {
                return;
            }

            const cachedProduct = products.find((product) => product._id === id);
            if (cachedProduct) {
                setProductData(cachedProduct);
                setProductError("");
                setLoadingProduct(false);
                return;
            }

            if (initialProduct?._id === id) {
                setProductData(initialProduct);
                setProductError("");
                setLoadingProduct(false);
                return;
            }

            setLoadingProduct(true);
            setProductError("");

            try {
                let headers = {};
                if (authReady) {
                    const token = await getToken().catch(() => null);
                    headers = token ? { Authorization: `Bearer ${token}` } : {};
                }

                const { data } = await axios.get(`/api/product/item?productId=${encodeURIComponent(id)}`, { headers });
                if (ignore) {
                    return;
                }

                if (data.success) {
                    setProductData(data.product);
                } else {
                    setProductData(null);
                    setProductError(data.message || "Product not found");
                }
            } catch (error) {
                if (!ignore) {
                    setProductData(null);
                    setProductError(error?.response?.data?.message || "Product not found");
                }
            } finally {
                if (!ignore) {
                    setLoadingProduct(false);
                }
            }
        };

        void loadProduct();

        return () => {
            ignore = true;
        };
    }, [authReady, getToken, id, initialProduct, products])

    const handleLikeClick = async () => {
        if (!productData || liking) {
            return;
        }

        setLiking(true);
        await toggleProductLike(productData._id);
        setLiking(false);
    };

    const getProductShareUrl = () => {
        if (typeof window === "undefined" || !productData?._id) {
            return "";
        }

        return `${window.location.origin}/product/${encodeURIComponent(productData._id)}`;
    };

    const getShareText = () => `Check out ${productData?.name || "this product"} on Wilwa`;

    const copyShareLink = async () => {
        const shareUrl = getProductShareUrl();
        if (!shareUrl) {
            return;
        }

        try {
            if (navigator.clipboard?.writeText && window.isSecureContext) {
                await navigator.clipboard.writeText(shareUrl);
            } else {
                const input = document.createElement("input");
                input.value = shareUrl;
                input.setAttribute("readonly", "");
                input.style.position = "fixed";
                input.style.opacity = "0";
                document.body.appendChild(input);
                input.select();
                const copied = document.execCommand("copy");
                document.body.removeChild(input);
                if (!copied) {
                    throw new Error("Copy command was unavailable");
                }
            }
            setShareFeedback("Link copied");
        } catch {
            setShareFeedback("Could not copy link");
        }
    };

    const handleNativeShare = async () => {
        const shareUrl = getProductShareUrl();
        if (!shareUrl) {
            return;
        }

        if (!navigator.share) {
            await copyShareLink();
            return;
        }

        try {
            await navigator.share({ title: productData.name, text: getShareText(), url: shareUrl });
            setShareMenuOpen(false);
        } catch (error) {
            if (error?.name !== "AbortError") {
                setShareFeedback("Could not open sharing options");
            }
        }
    };

    const openSharePlatform = (baseUrl) => {
        const shareUrl = getProductShareUrl();
        if (!shareUrl) {
            return;
        }

        const popup = window.open(baseUrl(shareUrl, getShareText()), "_blank", "noopener,noreferrer");
        if (popup) {
            popup.opener = null;
        }
    };

    const handleAddToCart = async () => {
        if (!productData || cartAction) {
            return;
        }

        setCartAction('add');
        const result = await addToCart(productData._id);
        setCartAction(null);

        if (result?.success) {
            triggerCartFly(mainImageRef.current, mainImage || productData.image?.[0]);
            setAddedFeedback(true);
            if (feedbackTimeoutRef.current) {
                window.clearTimeout(feedbackTimeoutRef.current);
            }

            feedbackTimeoutRef.current = window.setTimeout(() => {
                setAddedFeedback(false);
            }, 1400);
        }
    };

    const handleBuyNow = async () => {
        if (!productData || cartAction) {
            return;
        }

        setCartAction('buy');
        const result = await addToCart(productData._id);

        if (result?.success) {
            navigate('/cart');
        } else {
            setCartAction(null);
        }
    };

    const productActivity = productData ? getProductActivitySnapshot(productData) : null;
    const stockSnapshot = productData ? getProductStockSnapshot(productData) : null;
    const isOutOfStock = stockSnapshot?.status === 'out';
    // Related items: same category first (what "related" actually means to a
    // shopper), padded with general best-performers only when needed.
    const sameCategoryProducts = sortProductsForLiveShowcase(
        products.filter((product) => product._id !== id
            && categoryMatchesSelection(product.category, productData?.category))
    );
    const relatedProducts = sameCategoryProducts.length >= 5
        ? sameCategoryProducts.slice(0, 5)
        : [
            ...sameCategoryProducts,
            ...sortProductsForLiveShowcase(
                products.filter((product) => product._id !== id
                    && !sameCategoryProducts.some((entry) => entry._id === product._id))
            ),
        ].slice(0, 5);
    const relatedTitleIsCategory = sameCategoryProducts.length >= 3;

    useEffect(() => {
        recordRecentlyViewed(id);
    }, [id]);

    useEffect(() => {
        return () => {
            if (feedbackTimeoutRef.current) {
                window.clearTimeout(feedbackTimeoutRef.current);
            }
        };
    }, []);

    useEffect(() => {
        if (!shareMenuOpen) {
            return undefined;
        }

        const handlePointerDown = (event) => {
            if (!shareMenuRef.current?.contains(event.target)) {
                setShareMenuOpen(false);
            }
        };

        const handleKeyDown = (event) => {
            if (event.key === "Escape") {
                setShareMenuOpen(false);
            }
        };

        document.addEventListener("mousedown", handlePointerDown);
        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("mousedown", handlePointerDown);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [shareMenuOpen]);

    if (!loadingProduct && !productData) {
        return (
            <>
                <Navbar />
                <main className="mx-auto min-h-[55vh] max-w-3xl px-4 py-16 text-center">
                    <h1 className="text-2xl font-bold text-gray-950">Product unavailable</h1>
                    <p className="mt-2 text-sm text-gray-500">
                        {productError || "This product may have been removed or the seller account is currently unavailable."}
                    </p>
                    <button
                        type="button"
                        onClick={() => navigate("/all-products")}
                        className="mt-6 rounded-full bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-700"
                    >
                        Browse products
                    </button>
                </main>
                <Footer />
            </>
        );
    }

    return productData ? (<>
        <Navbar />
        <main className="bg-[radial-gradient(ellipse_at_100%_0%,rgba(255,122,26,0.08),transparent_30%),#fffaf6] px-3 py-4 pb-28 sm:px-6 md:px-8 md:py-6 lg:px-10">
            <div className="mx-auto max-w-7xl">
              <div className="mb-4 flex min-w-0 items-center gap-1.5 overflow-hidden text-[11px] font-medium text-[#778194] sm:text-xs">
                Home <span className="mx-2">/</span> {productData.category} <span className="mx-2">/</span> {productData.name}
              </div>
              <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)] md:gap-5 lg:gap-7">
                <div className="grid gap-4 sm:grid-cols-[72px_minmax(0,1fr)]">
                    <div className="order-2 grid grid-cols-5 gap-2 sm:order-1 sm:grid-cols-1">
                        {(productData.image || []).slice(0, 6).map((image, index) => (
                            <div
                                key={index}
                                onClick={() => setMainImage(image)}
                                className={`cursor-pointer overflow-hidden rounded-xl bg-white p-0.5 shadow-[0_4px_12px_rgba(23,36,58,0.05)] transition ${image === (mainImage || productData.image[0]) ? "ring-2 ring-[#ff7a1a]" : "hover:shadow-[0_6px_16px_rgba(23,36,58,0.1)]"}`}
                            >
                                <Image
                                    src={image}
                                    alt={`${productData.name} preview ${index + 1}`}
                                    className="aspect-square w-full rounded-[0.65rem] object-contain p-1.5"
                                    width={160}
                                    height={160}
                                    sizes="72px"
                                />
                            </div>

                        ))}
                    </div>
                    <div ref={mainImageRef} className="relative order-1 overflow-hidden rounded-[1.6rem] bg-white shadow-[0_12px_34px_rgba(23,36,58,0.07)] sm:order-2">
                        <button type="button" className="absolute right-3 top-3 z-10 rounded-full bg-[#fffaf6] p-2.5 text-[#17243a] shadow-[0_4px_12px_rgba(23,36,58,0.08)]" aria-label="Zoom image">
                          <Image src={assets.search_icon} alt="" className="h-4 w-4" />
                        </button>
                        <Image
                            src={mainImage || productData.image?.[0] || assets.upload_area}
                            alt={productData.name}
                            className="aspect-square w-full bg-white object-contain p-3 sm:p-5 lg:p-7"
                            width={1280}
                            height={720}
                            sizes="(max-width: 768px) 100vw, 50vw"
                        />
                    </div>
                </div>

                <div className="flex min-w-0 flex-col rounded-[1.6rem] bg-white p-4 shadow-[0_10px_30px_rgba(23,36,58,0.06)] sm:p-5 lg:p-6">
                    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <h1 className="min-w-0 flex-1 text-[21px] font-extrabold leading-[1.2] tracking-tight text-[#17243a] sm:text-[24px]">
                            {productData.name}
                        </h1>
                        <div className="flex shrink-0 items-center gap-2">
                            <div ref={shareMenuRef} className="relative">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShareFeedback("");
                                        setShareMenuOpen((open) => !open);
                                    }}
                                    className="inline-flex items-center gap-2 rounded-full bg-[#f7f4f1] px-3 py-2 text-xs font-semibold text-[#435066] transition hover:bg-[#fff0e5] hover:text-[#e85c08] sm:text-sm"
                                    aria-expanded={shareMenuOpen}
                                    aria-haspopup="menu"
                                    aria-label="Share product"
                                >
                                    <svg className="h-4 w-4" aria-hidden="true" viewBox="0 0 24 24" fill="none">
                                        <path d="M12 16V3m0 0L7 8m5-5 5 5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                    Share
                                </button>
                                {shareMenuOpen ? (
                                    <div role="menu" aria-label="Share product options" className="absolute left-0 z-20 mt-2 w-52 rounded-2xl bg-white p-2 shadow-[0_12px_34px_rgba(23,36,58,0.14)] sm:left-auto sm:right-0">
                                        <button type="button" role="menuitem" onClick={handleNativeShare} className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-gray-700 hover:bg-orange-50 hover:text-orange-700">
                                            Share via device
                                        </button>
                                        <button type="button" role="menuitem" onClick={copyShareLink} className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-gray-700 hover:bg-orange-50 hover:text-orange-700">
                                            {shareFeedback || "Copy link"}
                                        </button>
                                        <div className="my-1 border-t border-gray-100" />
                                        <button type="button" role="menuitem" onClick={() => openSharePlatform((url, text) => `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`)} className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-gray-700 hover:bg-orange-50 hover:text-orange-700">WhatsApp</button>
                                        <button type="button" role="menuitem" onClick={() => openSharePlatform((url) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`)} className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-gray-700 hover:bg-orange-50 hover:text-orange-700">Facebook</button>
                                        <button type="button" role="menuitem" onClick={() => openSharePlatform((url, text) => `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`)} className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-gray-700 hover:bg-orange-50 hover:text-orange-700">X</button>
                                    </div>
                                ) : null}
                            </div>
                            <button
                                onClick={handleLikeClick}
                                className={`rounded-full px-3 py-2 text-xs font-semibold transition sm:px-4 sm:text-sm ${
                                    productData.likedByCurrentUser
                                        ? "border-orange-200 bg-orange-50 text-orange-700"
                                        : "border-gray-200 bg-white text-gray-600 hover:border-orange-200 hover:text-orange-600"
                                } ${liking ? "opacity-60" : ""}`}
                            >
                                {productData.likedByCurrentUser ? "Liked" : "Like"} · {productData.likesCount || 0}
                            </button>
                        </div>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2.5 text-[13px]">
                      <ProductRating product={productData} size="lg" />
                      <span className="text-gray-300">|</span>
                      <button
                        type="button"
                        onClick={() => document.getElementById("reviews")?.scrollIntoView({ behavior: "smooth", block: "start" })}
                        className="font-semibold text-orange-600 transition hover:text-orange-700"
                      >
                        See all reviews
                      </button>
                    </div>
                    <p className="mt-3 text-[13px] text-gray-600">
                      by <span className="font-semibold text-orange-600">{productData.sellerProfile?.name || "Wilwa Seller"}</span>
                    </p>
                    <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[27px] font-black leading-tight tracking-tight text-[#f36a0a]">
                        {formatCurrency(productData.offerPrice)}
                        {productActivity?.hasDiscount ? (
                            <span className="text-[14px] font-medium text-[#9098a6] line-through">
                                {formatCurrency(productData.price)}
                            </span>
                        ) : null}
                        {getDisplayDiscountPercent(productData) ? (
                          <span className="rounded-full bg-[#fff0e5] px-2.5 py-1 text-[11px] font-extrabold text-[#df5608]">
                            -{getDisplayDiscountPercent(productData)}%
                          </span>
                        ) : null}
                    </p>
                    <ProductActivityChips product={productData} maxItems={4} className="mt-3" />
                    {productData.description ? (
                        <div className="mt-5">
                            <p className={`text-[13px] leading-6 text-gray-600 ${showFullDescription ? "" : "line-clamp-3"}`}>
                                {productData.description}
                            </p>
                            {productData.description.length > 160 ? (
                                <button
                                    type="button"
                                    onClick={() => setShowFullDescription((current) => !current)}
                                    className="mt-1 text-xs font-semibold text-orange-600 transition hover:text-orange-700"
                                >
                                    {showFullDescription ? "Show less" : "Read more"}
                                </button>
                            ) : null}
                        </div>
                    ) : null}

                    {/* Compact product + seller facts. One soft panel, no tables */}
                    <div className="mt-4 rounded-2xl bg-[#fffaf6] p-3.5 sm:p-4">
                        <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-[12px]">
                            <div className="col-span-2 flex flex-wrap items-center gap-2">
                                <span className="text-gray-400">Store</span>
                                <span className="font-semibold text-gray-900">{productData.sellerProfile?.name || 'Marketplace seller'}</span>
                                <SellerTrustBadge sellerProfile={productData.sellerProfile} />
                                {productData.sellerProfile?.ratingSummary?.totalReviews ? (
                                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                                        ★ {productData.sellerProfile?.ratingSummary?.overall || 0}/5 ({productData.sellerProfile?.ratingSummary?.totalReviews})
                                    </span>
                                ) : null}
                            </div>
                            <div>
                                <span className="block text-gray-400">Category</span>
                                <span className="font-medium text-gray-800">{productData.category}</span>
                            </div>
                            <div>
                                <span className="block text-gray-400">Availability</span>
                                <span className="font-medium text-gray-800">{stockSnapshot?.label || 'Stock updates soon'}</span>
                            </div>
                            <div>
                                <span className="block text-gray-400">Item location</span>
                                <span className="font-medium text-gray-800">{productData.publicLocation?.displayName || productData.location || productData.sellerLocation || 'Location pending'}</span>
                            </div>
                            {productData.publicLocation?.meetupSpot ? (
                                <div>
                                    <span className="block text-gray-400">Meetup</span>
                                    <span className="font-medium text-gray-800">{productData.publicLocation.meetupSpot}</span>
                                </div>
                            ) : null}
                            <div>
                                <span className="block text-gray-400">Trending near</span>
                                <span className="font-medium text-gray-800">{getLocationLabel(productData.sellerLocation || productData.location)}</span>
                            </div>
                        </div>
                        <p className="mt-3 border-t border-gray-100 pt-2.5 text-[11px] text-gray-400">
                            Seller contact unlocks after you place an order and the seller accepts it.
                        </p>
                    </div>

                    {productActivity ? (
                        <div className="mt-4 grid grid-cols-3 gap-2">
                            <div className="rounded-2xl bg-[#fff0e5] px-3 py-2.5">
                                <p className="text-[10px] font-semibold uppercase tracking-wider text-orange-500">You save</p>
                                <p className="mt-0.5 truncate text-sm font-bold text-gray-900">
                                    {productActivity.hasDiscount ? formatCurrency(productActivity.savingsAmount) : 'Best price'}
                                </p>
                            </div>
                            <div className="rounded-2xl bg-[#edf4ff] px-3 py-2.5">
                                <p className="text-[10px] font-semibold uppercase tracking-wider text-sky-600">Feedback</p>
                                <p className="mt-0.5 truncate text-sm font-bold text-gray-900">
                                    {productActivity.hasRating
                                        ? `${productActivity.displayRating}/5`
                                        : `${productActivity.likesCount} like${productActivity.likesCount === 1 ? '' : 's'}`}
                                </p>
                            </div>
                            <div className="rounded-2xl bg-[#edf8f1] px-3 py-2.5">
                                <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-600">
                                    {stockSnapshot?.hasTrackedStock ? 'Stock' : productActivity.flashDealCountdownLabel ? 'Deal ends' : 'Trend'}
                                </p>
                                <p className="mt-0.5 truncate text-sm font-bold text-gray-900">
                                    {stockSnapshot?.hasTrackedStock
                                        ? stockSnapshot.label
                                        : productActivity.flashDealCountdownLabel
                                        ? productActivity.flashDealCountdownLabel
                                        : productActivity.localTrend}
                                </p>
                            </div>
                        </div>
                    ) : null}

                    <div className="mt-5 flex flex-col gap-2.5">
                        <button
                            onClick={handleAddToCart}
                            disabled={!!cartAction || isOutOfStock}
                            className={`flex h-12 w-full items-center justify-between rounded-full bg-gradient-to-r from-[#fff0e5] to-[#ffe7d3] pl-5 pr-1.5 text-sm font-bold text-[#17243a] shadow-[0_5px_16px_rgba(23,36,58,0.055)] transition ${
                                isOutOfStock
                                    ? 'cursor-not-allowed bg-slate-100 text-slate-500'
                                    : cartAction
                                    ? 'cursor-wait bg-gray-200 text-gray-500'
                                    : addedFeedback
                                        ? 'bg-emerald-50 text-emerald-700'
                                        : 'hover:brightness-[0.98]'
                            }`}
                        >
                            <span className="flex-1 text-center">{isOutOfStock ? 'Sold out' : cartAction === 'add' ? 'Adding...' : addedFeedback ? 'Added to cart' : 'Add to cart'}</span>
                            {!isOutOfStock && <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#ff7a1a] to-[#f36a0a] text-white shadow-[0_3px_10px_rgba(243,106,10,0.28)] ${cartAction === 'add' ? 'animate-plus-roll' : ''}`}><svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg></span>}
                        </button>
                        <button
                            onClick={handleBuyNow}
                            disabled={!!cartAction || isOutOfStock}
                            className={`h-12 w-full rounded-full bg-[#f5f6f8] py-3 text-sm font-bold text-[#17243a] transition hover:bg-[#edf0f4] ${
                                isOutOfStock
                                    ? 'cursor-not-allowed bg-slate-100 text-slate-500'
                                    : cartAction
                                    ? 'cursor-wait opacity-60'
                                    : ''
                            }`}
                        >
                            {isOutOfStock ? 'Unavailable' : cartAction === 'buy' ? 'Adding...' : 'Buy now'}
                        </button>
                        <button
                          type="button"
                          onClick={handleLikeClick}
                          className={`inline-flex w-fit items-center gap-2 text-sm font-semibold ${productData.likedByCurrentUser ? "text-red-600" : "text-orange-600"}`}
                        >
                          <svg className="h-4 w-4" aria-hidden="true" viewBox="0 0 24 24" fill={productData.likedByCurrentUser ? "currentColor" : "none"}>
                            <path d="M20.8 4.6a5.4 5.4 0 0 0-7.6 0L12 5.8l-1.2-1.2a5.4 5.4 0 0 0-7.6 7.6L12 21l8.8-8.8a5.4 5.4 0 0 0 0-7.6Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
                          </svg>
                          {productData.likedByCurrentUser ? "Saved to wishlist" : "Add to wishlist"}
                        </button>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] text-gray-500">
                      <span className="inline-flex items-center gap-1.5">
                        <svg className="h-3.5 w-3.5 text-emerald-600" viewBox="0 0 24 24" fill="none"><path d="M4 7 12 3l8 4-8 4-8-4Zm0 0v10l8 4 8-4V7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>
                        Delivered by Wilwa riders
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <svg className="h-3.5 w-3.5 text-orange-600" viewBox="0 0 24 24" fill="none"><path d="M4 7v5h5M20 17v-5h-5M6.4 9A7 7 0 0 1 18 7.8M17.6 15A7 7 0 0 1 6 16.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>
                        30-day returns
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <svg className="h-3.5 w-3.5 text-sky-600" viewBox="0 0 24 24" fill="none"><path d="M12 3 19 6v5c0 4.4-2.9 8.4-7 10-4.1-1.6-7-5.6-7-10V6l7-3Z" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>
                        Buyer protection
                      </span>
                    </div>
                </div>
              </div>

            <ProductReviews product={productData} onReviewsChanged={() => refreshCatalogue({ background: true })} />

            <div className="flex flex-col items-center">
                <div className="flex flex-col items-center mb-4 mt-16">
                    <p className="text-center text-2xl font-medium sm:text-3xl">
                        {relatedTitleIsCategory
                            ? <>More in <span className="font-medium text-orange-600">{productData.category}</span></>
                            : <>Hot <span className="font-medium text-orange-600">Right Now</span></>}
                    </p>
                    <div className="w-28 h-0.5 bg-orange-600 mt-2"></div>
                </div>
                <div className="mt-6 grid w-full grid-cols-1 gap-3 pb-14 min-[340px]:grid-cols-2 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 xl:gap-6">
                    {relatedProducts.map((product, index) => <ProductCard key={`related-${index}-${product._id || product.name}`} product={product} />)}
                </div>
                <button
                    onClick={() => navigate('/all-products')}
                    onMouseEnter={() => prefetchRoute('/all-products')}
                    onFocus={() => prefetchRoute('/all-products')}
                    className="mb-16 w-full rounded-full bg-[#fff0e5] px-8 py-2.5 text-sm font-bold text-[#df5608] transition hover:bg-[#ffe5d3] sm:w-auto"
                >
                    See more
                </button>
            </div>
        </div>
        </main>

        {/* Sticky mobile buy bar: price + actions always reachable above the dock */}
        <div className="fixed inset-x-3 bottom-[4.55rem] z-30 flex items-center gap-2 rounded-[1.4rem] bg-white/95 px-3 py-2 shadow-[0_8px_28px_rgba(23,36,58,0.13)] backdrop-blur md:hidden">
            <div className="min-w-0 shrink-0">
                <p className="text-[14px] font-black leading-tight text-gray-950">{formatCurrency(productData.offerPrice || productData.price)}</p>
                {productActivity?.hasDiscount ? (
                    <p className="text-[10px] font-medium text-gray-400 line-through">{formatCurrency(productData.price)}</p>
                ) : null}
            </div>
            <button
                onClick={handleAddToCart}
                disabled={!!cartAction || isOutOfStock}
                className={`min-w-0 flex-1 rounded-full bg-gradient-to-r from-[#ff7a1a] to-[#f36a0a] py-2.5 text-[12px] font-bold text-white shadow-[0_5px_14px_rgba(243,106,10,0.22)] transition ${
                    isOutOfStock
                        ? 'cursor-not-allowed bg-slate-100 text-slate-500'
                        : cartAction
                        ? 'cursor-wait bg-gray-200 text-gray-500'
                        : addedFeedback
                            ? 'bg-emerald-50 text-emerald-700'
                            : ''
                }`}
            >
                {isOutOfStock ? 'Sold out' : cartAction === 'add' ? 'Adding...' : addedFeedback ? 'Added ✓' : 'Add to cart'}
            </button>
            <button
                onClick={handleBuyNow}
                disabled={!!cartAction || isOutOfStock}
                className={`min-w-0 flex-1 rounded-full bg-[#fff0e5] py-2 text-[12px] font-bold text-[#df5608] transition ${
                    isOutOfStock
                        ? 'cursor-not-allowed bg-slate-100 text-slate-500'
                        : ''
                }`}
            >
                {cartAction === 'buy' ? 'Adding...' : 'Buy now'}
            </button>
        </div>
        <Footer />
    </>
    ) : (
        <>
            <Navbar />
            <ProductDetailSkeleton />
            <Footer />
        </>
    )
};

export default Product;
