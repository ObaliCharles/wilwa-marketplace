'use client'

/* eslint-disable @next/next/no-img-element */
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { assets, CartIcon } from "@/assets/assets";
import { useAppContext } from "@/context/AppContext";
import CategoryLineIcon from "@/components/CategoryLineIcon";
import CategoryMegaMenu from "@/components/CategoryMegaMenu";
import Skeleton from "@/components/Skeleton";
import { resolveSiteContent } from "@/lib/defaultSiteContent";
import { buildTopCategoryRail, categoryMatchesSelection, TOP_RAIL_PARENT, homeCategoryValues, getCategoryMeta } from "@/lib/marketplaceCategories";
import { getProductActivitySnapshot, sortProductsForLiveShowcase } from "@/lib/liveCommerce";
import { getProductStockSnapshot } from "@/lib/productStock";
import { getRecentlyViewedIds } from "@/lib/recentlyViewed";
import { getDisplayDiscountPercent } from "@/lib/productListing";

const takeProducts = (products, count) => products.slice(0, count);

// Compact horizontal product strip. Used for "Recently viewed" and other
// lightweight rails. Scrolls sideways; each tile links to the product.
const ProductStripRail = ({ title, products, navigate, prefetchRoute, formatCurrency, className = "" }) => {
  if (!products.length) return null;
  return (
    <section className={className}>
      <div className="mb-3 flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#fff0e5] text-[#f36a0a]" aria-hidden="true">
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none"><path d="M12 7v5l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </span>
        <h2 className="text-[15px] font-bold tracking-[-0.02em] text-[#17243a] md:text-lg">{title}</h2>
      </div>
      <div className="scrollbar-none flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-1">
        {products.map((product) => (
          <button
            key={`strip-${product._id}`}
            type="button"
            onClick={() => navigate(`/product/${product._id}`)}
            onMouseEnter={() => prefetchRoute(`/product/${product._id}`)}
            onFocus={() => prefetchRoute(`/product/${product._id}`)}
            className="group flex h-[5.25rem] w-[14rem] shrink-0 snap-start items-center gap-2.5 rounded-2xl bg-white p-2 text-left shadow-[0_4px_16px_rgba(23,36,58,0.07)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_9px_22px_rgba(23,36,58,0.11)] md:h-[5.75rem] md:w-[16rem]"
          >
            <span className="flex h-[4.25rem] w-[4.25rem] shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#fafafa] p-1">
              <ProductImage product={product} alt={product.name} width={130} height={130} className="h-full w-full object-contain" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col self-stretch py-1">
              <span className="line-clamp-2 min-h-8 text-[11px] font-semibold leading-4 text-[#17243a] md:text-xs">{product.name}</span>
              <span className="mt-auto flex min-w-0 items-baseline gap-1.5">
                <span className="truncate text-[12px] font-extrabold text-[#f36a0a]">{formatCurrency(getPriceValue(product.offerPrice || product.price))}</span>
                {product.price > product.offerPrice ? <span className="truncate text-[10px] text-gray-400 line-through">{formatCurrency(getPriceValue(product.price))}</span> : null}
              </span>
            </span>
            <svg className="h-4 w-4 shrink-0 text-gray-300 transition group-hover:translate-x-0.5 group-hover:text-[#f36a0a]" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m9 5 7 7-7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </button>
        ))}
      </div>
    </section>
  );
};

// Banner slideshow: exactly ONE banner visible at a time (each shown once,
// no duplication), held for 10 seconds, then sliding smoothly to the next,
// looping forever. Framed by colored bars top and bottom.
const BANNER_SLIDESHOW_HOLD_MS = 10000;

const BannerSlideshow = ({ banners, navigate, className = "" }) => {
  const [slideIndex, setSlideIndex] = useState(0);

  const items = [];
  const seen = new Set();
  for (const banner of banners) {
    const dedupeKey = banner?._id || banner?.imageUrl;
    if (!banner?.imageUrl || seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    items.push(banner);
  }

  useEffect(() => {
    if (items.length < 2) return undefined;

    const interval = window.setInterval(() => {
      setSlideIndex((current) => (current + 1) % items.length);
    }, BANNER_SLIDESHOW_HOLD_MS);

    return () => window.clearInterval(interval);
  }, [items.length]);

  if (!items.length) return null;

  const activeBanner = items[slideIndex % items.length];

  return (
    <section className={`-mx-3 overflow-hidden rounded-[1.5rem] bg-gradient-to-br from-[#fff4e8] via-[#ffe8d2] to-[#ffd5ae] px-3 py-3.5 text-[#17233e] shadow-[0_12px_28px_rgba(200,91,24,0.12)] ring-1 ring-orange-100 ${className}`}>
      <div className="mb-3 flex items-center justify-between">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-orange-700">Offers</p>
          <h2 className="mt-0.5 text-lg font-black leading-tight text-[#17233e]">Fresh deals for you</h2>
        </div>
        <button type="button" onClick={() => navigate("/all-products?filter=flash")} className="rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-orange-700 shadow-sm ring-1 ring-orange-100">
          View all
        </button>
      </div>
      <div className="rounded-2xl bg-white/75 p-1.5 shadow-sm ring-1 ring-white">
        <div className="overflow-hidden rounded-xl">
          <button
            key={activeBanner._id || activeBanner.imageUrl}
            type="button"
            onClick={() => navigate(getContentHref(activeBanner, "/all-products"))}
            className="kw-banner-slide relative block w-full overflow-hidden rounded-[1.1rem] bg-white shadow-sm"
          >
            <ContentImage src={activeBanner.imageUrl} alt={activeBanner.title || "Promotion"} width={720} height={343} fit="natural" className="w-full bg-white" />
          </button>
        </div>
        {items.length > 1 ? (
          <div className="mt-3 flex items-center justify-center gap-1">
            {items.map((item, index) => (
              <span
                key={`slide-dot-${item._id || item.imageUrl}`}
                className={`h-1.5 rounded-full transition-all duration-300 ${index === slideIndex % items.length ? "w-5 bg-orange-600" : "w-1.5 bg-orange-200"}`}
              />
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
};

const uniqueById = (products) => {
  const seen = new Set();

  return products.filter((product) => {
    const id = String(product?._id || "");
    if (!id || seen.has(id)) {
      return false;
    }

    seen.add(id);
    return true;
  });
};

const productsInCategories = (products, categories, count) =>
  takeProducts(
    products.filter((product) =>
      categories.some((category) => categoryMatchesSelection(product.category, category))
    ),
    count
  );

const getImage = (product) => {
  const image = Array.isArray(product?.image) ? product.image[0] : product?.image;

  if (typeof image === "string" && image.trim()) {
    return image.trim();
  }

  if (image && typeof image === "object" && typeof image.src === "string") {
    return image.src;
  }

  return assets.upload_area;
};

const getPriceValue = (value) => {
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : 0;
};

const useImageLoadState = (src) => {
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setLoaded(false);
  }, [src]);

  return [loaded, setLoaded];
};

const ProductImage = ({ product, alt, className, width, height, priority = false }) => {
  const fallbackImage = assets.upload_area;
  const [src, setSrc] = useState(() => getImage(product));
  const [loaded, setLoaded] = useImageLoadState(src);

  useEffect(() => {
    setSrc(getImage(product));
  }, [product]);

  return (
    <span className={`relative z-0 block overflow-hidden ${className || ""}`}>
      {!loaded ? <Skeleton className="absolute inset-0 z-0 h-full w-full rounded-[inherit]" /> : null}
      <Image
        src={src || fallbackImage}
        alt={alt || product?.name || "Product image"}
        width={width}
        height={height}
        className="relative z-0 h-full w-full object-contain"
        priority={priority}
        onLoad={() => setLoaded(true)}
        onError={() => {
          setLoaded(true);
          setSrc(fallbackImage);
        }}
      />
    </span>
  );
};

const ContentImage = ({ src, alt, className, width, height, priority = false, fit = "cover" }) => {
  const fallbackImage = assets.upload_area;
  const [imageSrc, setImageSrc] = useState(src || fallbackImage);
  const [loaded, setLoaded] = useImageLoadState(imageSrc);

  useEffect(() => {
    setImageSrc(src || fallbackImage);
  }, [src]);

  return (
    <span className={`relative z-0 block overflow-hidden ${className || ""}`}>
      {!loaded ? <Skeleton className="absolute inset-0 z-0 h-full w-full rounded-[inherit]" /> : null}
      <Image
        src={imageSrc || fallbackImage}
        alt={alt || "Wilwa offer"}
        width={width}
        height={height}
        className={`relative z-0 w-full ${fit === "natural" ? "h-auto object-contain" : `h-full ${fit === "contain" ? "object-contain" : "object-cover"}`}`}
        priority={priority}
        onLoad={() => setLoaded(true)}
        onError={() => {
          setLoaded(true);
          setImageSrc(fallbackImage);
        }}
      />
    </span>
  );
};

const HeartGlyph = ({ filled = false, className = "h-4 w-4" }) => (
  <svg className={className} aria-hidden="true" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"}>
    <path d="M20.8 4.6a5.4 5.4 0 0 0-7.6 0L12 5.8l-1.2-1.2a5.4 5.4 0 0 0-7.6 7.6L12 21l8.8-8.8a5.4 5.4 0 0 0 0-7.6Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
  </svg>
);

const UtilityIcon = ({ type }) => {
  if (type === "cart") return <CartIcon className="h-5 w-5" />;
  const paths = {
    delivery: "M4 7h10v9H4V7Zm10 3h3l3 3v3h-6v-6ZM7 18a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm10 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z",
    returns: "M4 7v5h5M20 17v-5h-5M6.4 9A7 7 0 0 1 18 7.8M17.6 15A7 7 0 0 1 6 16.2",
    shield: "M12 3 19 6v5c0 4.4-2.9 8.4-7 10-4.1-1.6-7-5.6-7-10V6l7-3Zm-3 9 2 2 4-4",
    support: "M5 13v-1a7 7 0 0 1 14 0v1M5 13h3v5H5v-5Zm11 0h3v5h-3v-5Zm0 5c0 1.7-1.3 3-3 3h-1",
    grid: "M4 4h6v6H4V4Zm10 0h6v6h-6V4ZM4 14h6v6H4v-6Zm10 0h6v6h-6v-6Z",
    mail: "M4 6h16v12H4V6Zm0 1 8 6 8-6",
    bolt: "m13 2-8 12h6l-1 8 8-12h-6l1-8Z",
    gift: "M20 10v10H4V10m16 0H4m8 0v10M7.5 6.5A2.5 2.5 0 0 0 12 8a2.5 2.5 0 1 0-4.5-1.5Zm9 0A2.5 2.5 0 0 1 12 8a2.5 2.5 0 1 1 4.5-1.5Z",
    badge: "M12 3.5 14.2 6l3.3.2.2 3.3L20 12l-2.3 2.5-.2 3.3-3.3.2L12 20.5 9.8 18l-3.3-.2-.2-3.3L4 12l2.3-2.5.2-3.3L9.8 6 12 3.5Zm-2.4 8.7 1.6 1.6 3.4-3.7",
  };

  return (
    <svg className="h-5 w-5" aria-hidden="true" viewBox="0 0 24 24" fill="none">
      <path d={paths[type] || paths.grid} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

const ChevronRight = () => (
  <svg className="h-4 w-4" aria-hidden="true" viewBox="0 0 24 24" fill="none">
    <path d="m9 5 7 7-7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const Price = ({ product, className = "" }) => {
  const { formatCurrency } = useAppContext();
  const price = getPriceValue(product.offerPrice || product.price);
  return <span className={`font-bold text-orange-600 ${className}`}>{formatCurrency(price)}</span>;
};

const SectionHeader = ({ title, onViewAll, accent = "bg-[#f36a0a]", linkAccent = "text-[#f36a0a]" }) => (
  <div className="mb-3 flex items-center justify-between gap-3">
    <h2 className="flex min-w-0 items-center gap-2 text-base font-extrabold tracking-tight text-[#111827]">
      <span className={`h-5 w-1 shrink-0 rounded-full ${accent}`} aria-hidden="true" />
      <span className="truncate">{title}</span>
    </h2>
    <button type="button" onClick={onViewAll} className={`inline-flex shrink-0 items-center gap-1 text-xs font-bold ${linkAccent}`}>
      View all <ChevronRight />
    </button>
  </div>
);

const categoryShelfStyles = {
  Fashion: { shell: "bg-orange-50/70", accent: "bg-orange-500", link: "text-orange-600", plus: "from-orange-500 to-orange-700" },
  "Beauty & Cosmetics": { shell: "bg-rose-50/70", accent: "bg-rose-500", link: "text-rose-600", plus: "from-rose-500 to-rose-700" },
  "Home & Living": { shell: "bg-emerald-50/70", accent: "bg-emerald-500", link: "text-emerald-700", plus: "from-emerald-500 to-emerald-700" },
  "Phones & Tablets": { shell: "bg-sky-50/70", accent: "bg-sky-500", link: "text-sky-700", plus: "from-sky-500 to-sky-700" },
  "Computers & Electronics": { shell: "bg-indigo-50/70", accent: "bg-indigo-500", link: "text-indigo-700", plus: "from-indigo-500 to-indigo-700" },
  Audio: { shell: "bg-violet-50/70", accent: "bg-violet-500", link: "text-violet-700", plus: "from-violet-500 to-violet-700" },
  "Watches & Wearables": { shell: "bg-cyan-50/70", accent: "bg-cyan-500", link: "text-cyan-700", plus: "from-cyan-500 to-cyan-700" },
  Accessories: { shell: "bg-fuchsia-50/70", accent: "bg-fuchsia-500", link: "text-fuchsia-700", plus: "from-fuchsia-500 to-fuchsia-700" },
  Appliances: { shell: "bg-teal-50/70", accent: "bg-teal-500", link: "text-teal-700", plus: "from-teal-500 to-teal-700" },
  "Sports & Outdoors": { shell: "bg-lime-50/80", accent: "bg-lime-600", link: "text-lime-700", plus: "from-lime-500 to-lime-700" },
  "Health & Personal Care": { shell: "bg-green-50/70", accent: "bg-green-500", link: "text-green-700", plus: "from-green-500 to-green-700" },
  "Baby Products": { shell: "bg-pink-50/70", accent: "bg-pink-500", link: "text-pink-700", plus: "from-pink-500 to-pink-700" },
  "Office & Stationery": { shell: "bg-blue-50/70", accent: "bg-blue-500", link: "text-blue-700", plus: "from-blue-500 to-blue-700" },
};

function getContentHref(item, fallback = "/all-products") {
  if (item?.linkType === "category" && item.category) {
    return `/all-products?category=${encodeURIComponent(item.category)}`;
  }

  if (item?.linkType === "store" && item.storeId) {
    return `/store/${encodeURIComponent(item.storeId)}`;
  }

  if (item?.productId) {
    return `/product/${item.productId}`;
  }

  return item?.primaryHref || item?.href || fallback;
}

const HeroImageSlider = ({ slides, currentIndex, onSelect, navigate, className = "", priority = false }) => {
  const safeSlides = slides.filter((slide) => slide?.imageUrl);
  const fallbackHrefs = [
    "/all-products?category=Computers%20%26%20Electronics",
    "/all-products?category=Fashion",
    "/all-products?category=Audio",
  ];
  const pointerStateRef = useRef({ active: false, startX: 0, deltaX: 0 });

  if (!safeSlides.length) {
    return null;
  }

  const handlePointerDown = (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) {
      return;
    }

    pointerStateRef.current = {
      active: true,
      startX: event.clientX,
      deltaX: 0,
    };
  };

  const handlePointerMove = (event) => {
    if (!pointerStateRef.current.active) {
      return;
    }

    pointerStateRef.current.deltaX = event.clientX - pointerStateRef.current.startX;
  };

  const handlePointerUp = () => {
    const { active, deltaX } = pointerStateRef.current;
    pointerStateRef.current = { active: false, startX: 0, deltaX: 0 };

    if (!active || safeSlides.length < 2 || Math.abs(deltaX) < 48) {
      return;
    }

    const nextIndex = deltaX < 0
      ? (currentIndex + 1) % safeSlides.length
      : (currentIndex - 1 + safeSlides.length) % safeSlides.length;

    onSelect(nextIndex);
  };

  return (
    <section
      className={`relative overflow-hidden touch-pan-y select-none ${className}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerUp}
    >
      <div
        className="flex h-full transition-transform duration-700 ease-in-out"
        style={{ transform: `translateX(-${currentIndex * 100}%)` }}
      >
        {safeSlides.map((slide, index) => {
          const href = getContentHref(slide, fallbackHrefs[index % fallbackHrefs.length]);

          return (
            <button
              key={slide._id || index}
              type="button"
              onClick={() => navigate(href)}
              className="relative min-w-full overflow-hidden bg-gray-100 text-left"
            >
              <ContentImage
                src={slide.imageUrl}
                alt={slide.title || `Wilwa offer ${index + 1}`}
                width={1200}
                height={520}
                priority={priority && index === 0}
                className="absolute inset-0 h-full w-full"
              />
              {slide.showOverlay && (slide.title || slide.primaryButtonText) ? (
                <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/60 via-black/10 to-transparent p-4 text-white sm:p-6">
                  {slide.offer ? <p className="text-xs font-semibold uppercase tracking-wide text-orange-300">{slide.offer}</p> : null}
                  {slide.title ? <p className="mt-1 max-w-md text-lg font-bold leading-snug sm:text-2xl">{slide.title}</p> : null}
                  {slide.primaryButtonText ? (
                    <span className="mt-3 inline-flex w-fit items-center rounded-full bg-white px-4 py-2 text-xs font-semibold text-gray-950">
                      {slide.primaryButtonText}
                    </span>
                  ) : null}
                </div>
              ) : null}
            </button>
          );
        })}
      </div>

      {safeSlides.length > 1 ? (
        <div className="absolute bottom-2 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 sm:gap-2">
          {safeSlides.map((slide, index) => (
            <button
              key={slide._id || index}
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onSelect(index);
              }}
              className={`h-1.5 rounded-full transition-all ${currentIndex === index ? "w-4 bg-orange-600" : "w-1.5 bg-white/90 shadow-sm"}`}
              aria-label={`Show offer ${index + 1}`}
            />
          ))}
        </div>
      ) : null}
    </section>
  );
};

// A neutral, branded empty-state for banner slots that have no admin-uploaded
// banner yet. This deliberately does NOT fall back to a product photo. That
// was the cause of the "same picture in every container" bug, since every
// empty slot reused the first product image. Renders the same regardless of
// catalog, keeps the layout intact, and stays clickable.
const PromoPlaceholder = ({ navigate, href = "/all-products", className = "", label = "Explore the marketplace" }) => (
  <button
    type="button"
    onClick={() => navigate(href)}
    className={`relative flex items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br from-orange-500 via-orange-500 to-amber-400 text-left ${className}`}
  >
    <span className="absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/10" aria-hidden="true" />
    <span className="absolute -bottom-12 -left-6 h-28 w-28 rounded-full bg-white/10" aria-hidden="true" />
    <span className="relative z-10 flex flex-col items-center gap-2 px-4 text-center">
      <Image src={assets.logo} alt="Wilwa" width={40} height={40} className="h-8 w-auto brightness-0 invert" />
      <span className="text-xs font-bold text-white sm:text-sm">{label}</span>
    </span>
  </button>
);

// No products[0] fallback. An unmatched category returns null so its tile
// shows an icon instead of an unrelated product's photo.
const productForCategory = (products, category) => (
  products.find((product) => categoryMatchesSelection(product.category, category)) || null
);

const MobileRoundCategory = ({ label, category, icon, imageUrl, navigate }) => {
  // Prefer the admin-uploaded category PNG, then the emoji, then a line icon.
  // Never falls back to a product photo, which is why category tiles no longer
  // all show the same first-product image.
  return (
    <button
      type="button"
      onClick={() => navigate(`/all-products?category=${encodeURIComponent(category)}`)}
      className="group flex h-[6.25rem] w-[5rem] shrink-0 flex-col items-center justify-between rounded-[1.25rem] bg-gradient-to-br from-[#fff8f3] to-[#ffede2] px-2 py-2 text-center shadow-[0_6px_18px_rgba(120,53,15,0.08)]"
    >
      <span className="flex h-[3.65rem] w-full items-center justify-center overflow-hidden rounded-[1rem] bg-[#ffe5d1] text-2xl transition group-hover:-translate-y-0.5">
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl} alt={label} className="h-full w-full scale-110 object-contain transition-transform duration-300 group-hover:scale-[1.18]" loading="eager" fetchPriority="high" decoding="async" />
        ) : icon ? (
          <span aria-hidden="true">{icon}</span>
        ) : (
          <CategoryLineIcon category={category} className="h-5 w-5 text-gray-700" />
        )}
      </span>
      <span className="w-full truncate text-[11px] font-semibold leading-3.5 text-[#27334b]">{label}</span>
    </button>
  );
};

const MobileBrandDisplay = ({ brands = [], showcases = [], navigate, title = "Popular Brands" }) => {
  const brandItems = [
    ...brands
      .filter((brand) => brand?.name && brand.isActive !== false)
      .map((brand) => ({
        id: brand._id || brand.slug || brand.name,
        name: brand.name,
        imageUrl: brand.logoUrl || "",
        href: `/all-products?brand=${encodeURIComponent(brand.name)}`,
      })),
    ...showcases
      .filter((item) => (item?.brand || item?.title) && item?.imageUrl)
      .map((item) => ({
        id: item._id || item.brand || item.title,
        name: item.brand || item.title,
        imageUrl: item.imageUrl,
        href: getContentHref(item, `/all-products?brand=${encodeURIComponent(item.brand || item.title)}`),
      })),
  ];

  const uniqueBrands = uniqueById(
    brandItems.map((item) => ({ ...item, _id: String(item.id || item.name).toLowerCase() }))
  ).slice(0, 8);

  if (!uniqueBrands.length) return null;

  return (
    <section className="mt-5 overflow-hidden rounded-2xl bg-white px-2.5 py-2 shadow-sm ring-1 ring-gray-100">
      <h2 className="mb-1 text-[13px] font-extrabold text-gray-950">{title}</h2>
      {/* Sized so four logos plus a sliver of the fifth land inside a 360px
          viewport. The peek is what tells the shopper the row scrolls. */}
      <div className="scrollbar-none flex items-center gap-2.5 overflow-x-auto">
        {uniqueBrands.map((brand) => (
          <button
            key={brand._id}
            type="button"
            onClick={() => navigate(brand.href)}
            className="flex h-9 min-w-[3.75rem] shrink-0 items-center justify-center"
            aria-label={`Shop ${brand.name}`}
          >
            {brand.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={brand.imageUrl} alt={brand.name} className="max-h-6 max-w-[3.5rem] object-contain" />
            ) : (
              <span className="truncate text-[11px] font-black text-gray-950">{brand.name}</span>
            )}
          </button>
        ))}
        <button type="button" onClick={() => navigate("/all-products")} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-gray-500">
          <ChevronRight />
        </button>
      </div>
    </section>
  );
};

const MobileTopCategory = ({ label, category, imageUrl, icon, products, navigate }) => {
  const product = imageUrl ? null : productForCategory(products, category);
  const brandLogo = product?.sellerProfile?.avatarUrl;

  return (
    <button
      type="button"
      onClick={() => navigate(`/all-products?category=${encodeURIComponent(category)}`)}
      className="flex h-[4.75rem] w-[calc((100vw-3.75rem)/6)] min-w-[3.25rem] shrink-0 flex-col items-center justify-center rounded-xl bg-white/90 px-1 py-1 text-center shadow-[0_5px_16px_rgba(15,23,42,0.06)]"
    >
      <span className="relative flex h-8 w-full items-center justify-center bg-transparent">
        {imageUrl ? (
          // Admin-uploaded PNG icon (set from Admin -> Categories -> Top Categories)
            <img src={imageUrl} alt={label} className="h-full w-full object-contain" loading="eager" fetchPriority="high" decoding="async" />
        ) : product ? (
          <ProductImage product={product} alt={label} width={86} height={62} className="h-full w-full object-contain" />
        ) : icon ? (
          <span className="text-2xl">{icon}</span>
        ) : (
          <CategoryLineIcon category={category} className="h-5 w-5 text-gray-700" />
        )}
        {brandLogo ? (
          <span className="absolute right-0 top-0 flex h-6 w-6 items-center justify-center overflow-hidden rounded-full border border-gray-200 bg-white shadow-sm">
            <Image src={brandLogo} alt={`${label} brand`} width={24} height={24} className="h-full w-full object-cover" />
          </span>
        ) : null}
      </span>
      <span className="mt-1.5 line-clamp-2 text-[10px] font-medium leading-[1.15] text-slate-700">{label}</span>
    </button>
  );
};

const FLASH_CARD_BACKGROUNDS = [
  "bg-gradient-to-br from-[#fff2e5] via-[#fffaf4] to-[#ffe4cc]",
  "bg-gradient-to-br from-[#fff0ed] via-[#fff9f6] to-[#ffe0d3]",
  "bg-gradient-to-br from-[#fff6e8] via-[#fffdf7] to-[#ffe9c9]",
  "bg-gradient-to-br from-[#fff1e6] via-[#fffaf7] to-[#ffe6d8]",
  "bg-gradient-to-br from-[#fff5e8] via-[#fffaf3] to-[#ffe8d2]",
  "bg-gradient-to-br from-[#fff0eb] via-[#fff9f5] to-[#ffdfce]",
];

const getFlashCardBackground = (index = 0) => FLASH_CARD_BACKGROUNDS[index % FLASH_CARD_BACKGROUNDS.length];

const MobileFlashCard = ({ product, navigate, prefetchRoute, formatCurrency, toggleProductLike, addToCart }) => {
  const originalPrice = getPriceValue(product.price);
  const offerPrice = getPriceValue(product.offerPrice || product.price);
  const [liked, setLiked] = useState(Boolean(product.likedByCurrentUser));
  const [adding, setAdding] = useState(false);
  const [plusRoll, setPlusRoll] = useState(0);

  useEffect(() => {
    setLiked(Boolean(product.likedByCurrentUser));
  }, [product.likedByCurrentUser]);

  const likeProduct = async (event) => {
    event.stopPropagation();
    const nextLiked = !liked;
    setLiked(nextLiked);
    const result = await toggleProductLike(product._id);
    if (!result?.success) setLiked(!nextLiked);
    else if (typeof result.product?.likedByCurrentUser === "boolean") setLiked(result.product.likedByCurrentUser);
  };

  const addProduct = async (event) => {
    event.stopPropagation();
    if (adding) return;
    setPlusRoll((tick) => tick + 1);
    setAdding(true);
    try {
      await addToCart?.(product._id);
    } finally {
      setAdding(false);
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onKeyDown={(event) => { if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); navigate(`/product/${product._id}`); } }}
      onClick={() => navigate(`/product/${product._id}`)}
      onMouseEnter={() => prefetchRoute(`/product/${product._id}`)}
      onFocus={() => prefetchRoute(`/product/${product._id}`)}
      className="relative isolate flex h-full min-w-0 flex-col rounded-[1.5rem] bg-white p-2.5 text-left text-gray-950 shadow-[0_10px_28px_rgba(28,42,64,0.08)] interactive-lift"
    >
      {getDisplayDiscountPercent(product) ? <span className="absolute left-2 top-2 z-20 rounded-md bg-[#f36a0a] px-1.5 py-0.5 text-[10px] font-bold text-white">
        -{getDisplayDiscountPercent(product)}%
      </span> : null}
      <span onClick={likeProduct} className={`absolute right-2 top-2 z-20 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 shadow-sm backdrop-blur-sm ${liked ? "text-red-600" : "text-gray-500"}`}>
        <HeartGlyph filled={liked} />
      </span>
      <span className="relative z-0 flex aspect-square items-center justify-center rounded-[1.1rem] bg-white/85 p-2">
        <ProductImage product={product} alt={product.name} width={150} height={150} className="h-full w-full object-contain" />
      </span>
      <span className="mt-2 line-clamp-2 min-h-8 text-[12px] font-semibold leading-4 text-gray-950">{product.name}</span>
      <span className="mt-1 flex min-w-0 flex-wrap items-baseline gap-x-1.5">
        <span className="truncate text-[15px] font-black text-[#f36a0a]">{formatCurrency(offerPrice)}</span>
        {originalPrice > offerPrice ? <span className="truncate text-[10px] text-gray-400 line-through">{formatCurrency(originalPrice)}</span> : null}
      </span>
      <button type="button" onClick={addProduct} disabled={adding} aria-busy={adding} className="mt-auto flex min-h-10 w-full items-center justify-between rounded-full bg-gradient-to-r from-[#fff0e4] to-[#ffe7d3] px-2.5 pl-3 text-xs font-bold text-[#17233e] transition hover:from-[#ffe6d4]">
        <span className="flex-1 text-center">Add to Cart</span>
        <span key={plusRoll} className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-sm ${plusRoll ? "animate-plus-roll" : ""}`}><svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg></span>
      </button>
    </div>
  );
};

const MobileProductCard = ({ product, navigate, prefetchRoute, formatCurrency, toggleProductLike, compact = false, addToCart, plusColor }) => {
  const originalPrice = getPriceValue(product.price);
  const offerPrice = getPriceValue(product.offerPrice || product.price);
  const [liked, setLiked] = useState(Boolean(product.likedByCurrentUser));
  const [adding, setAdding] = useState(false);
  const [addPulse, setAddPulse] = useState(0);
  const add = async (event) => {
    event.stopPropagation();
    if (adding) return;
    setAddPulse((pulse) => pulse + 1);
    setAdding(true);
    try {
      await addToCart?.(product._id);
    } finally {
      setAdding(false);
    }
  };

  useEffect(() => {
    setLiked(Boolean(product.likedByCurrentUser));
  }, [product.likedByCurrentUser]);

  const likeProduct = async (event) => {
    event.stopPropagation();
    const nextLiked = !liked;
    setLiked(nextLiked);
    const result = await toggleProductLike(product._id);
    if (!result?.success) setLiked(!nextLiked);
    else if (typeof result.product?.likedByCurrentUser === "boolean") setLiked(result.product.likedByCurrentUser);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onKeyDown={(event) => { if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); navigate(`/product/${product._id}`); } }}
      onClick={() => navigate(`/product/${product._id}`)}
      onMouseEnter={() => prefetchRoute(`/product/${product._id}`)}
      onFocus={() => prefetchRoute(`/product/${product._id}`)}
      className={`relative isolate flex h-full min-w-0 flex-col bg-white text-left ${compact ? "rounded-lg p-1 shadow-[0_5px_16px_rgba(15,23,42,0.08)]" : "rounded-[1.2rem] p-2.5 shadow-[0_10px_28px_rgba(28,42,64,0.08)]"}`}
    >
      <span onClick={likeProduct} className={`absolute right-1.5 top-1.5 z-20 flex items-center justify-center rounded-full bg-white/95 shadow-sm ${compact ? "h-5 w-5" : "h-6 w-6"} ${liked ? "text-red-600" : "text-gray-400"}`}>
        <HeartGlyph filled={liked} />
      </span>
      <span className={`relative z-0 flex items-center justify-center overflow-hidden bg-white ${compact ? "aspect-square rounded-lg" : "aspect-[1.12/1] rounded-xl"}`}>
        <ProductImage product={product} alt={product.name} width={240} height={220} className="h-full w-full object-contain" />
        {!compact ? <span className={`absolute bottom-1.5 right-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br ${plusColor || "from-[#ff7a1a] to-[#e85d04]"} text-white shadow-[0_4px_12px_rgba(28,42,64,0.2)]`}><button type="button" onClick={add} disabled={adding} aria-label={`Add ${product.name} to cart`} className="flex h-full w-full items-center justify-center rounded-full transition-transform duration-200 hover:brightness-105 active:scale-90 disabled:opacity-70"><svg key={addPulse} className={`h-4 w-4 ${addPulse ? "animate-cart-bump" : ""}`} viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg></button></span> : null}
      </span>
      {!compact ? <span className="mt-2 line-clamp-2 min-h-10 text-[14px] font-semibold leading-[1.2rem] text-[#111b3a]">{product.name}</span> : null}
      <span className="mt-auto flex min-w-0 flex-wrap items-baseline gap-x-1 pt-1.5">
        <span className={`truncate font-black text-[#f36a0a] ${compact ? "text-[9px]" : "text-[18px] leading-tight"}`}>{formatCurrency(offerPrice)}</span>
        {!compact && originalPrice > offerPrice ? <span className="truncate text-[11px] text-gray-400 line-through">{formatCurrency(originalPrice)}</span> : null}
      </span>
    </div>
  );
};

const MobileHome = ({
  heroSlides,
  activeHeroIndex,
  setActiveHeroIndex,
  activePromo,
  marketingBanners,
  featuredBanners = [],
  sidebarBanners = [],
  dealOfDayBanners = [],
  dealProducts,
  recommendedProducts,
  sortedProducts,
  categoryShelfProducts = sortedProducts,
  storeCards,
  storeLoadMoreRef,
  dealDeadline = 0,
  categoryTiles = [],
  recentlyViewedProducts = [],
  brands = [],
  brandShowcases = [],
  addToCart,
  navigate,
  prefetchRoute,
  formatCurrency,
  toggleProductLike,
  user,
  secondHandEnabled = false,
}) => {
  const activeDealIndex = activePromo?._activeDealIndex || 0;
  // No fallback to an arbitrary product. Deal of the Day only shows when a
  // real active flash deal exists, otherwise the section is hidden.
  const activeDealOfDayBanner = dealOfDayBanners.length
    ? dealOfDayBanners[activeDealIndex % dealOfDayBanners.length]
    : null;
  const dealOfDay = activeDealOfDayBanner
    ? sortedProducts.find((product) => product._id === activeDealOfDayBanner.productId) || null
    : (dealProducts[activeDealIndex % Math.max(dealProducts.length, 1)] || null);
  const dealOfDayActivity = dealOfDay ? getProductActivitySnapshot(dealOfDay) : null;
  const topStoreCards = storeCards;
  const promoHref = getContentHref(activePromo, "/all-products?sort=newest");
  const hasRealPromo = Boolean(activePromo?.imageUrl);
  // Slideshow pool: featured + sidebar banners ONLY. Promo cards are never
  // included (they belong to the promocard), and anything matching a promo
  // slide's image is filtered so no banner can ever appear twice on the page.
  const promoImageUrls = new Set(
    (Array.isArray(marketingBanners) ? marketingBanners : [])
      .filter((item) => item?.imageUrl && !featuredBanners.includes(item))
      .map((item) => item.imageUrl)
  );
  const slideshowBanners = [...featuredBanners, ...sidebarBanners]
    .filter((item) => item?.imageUrl && !promoImageUrls.has(item.imageUrl));

  // Endless product feed under the stores: 10 more items stream in each time
  // the sentinel scrolls near the viewport.
  const [feedCount, setFeedCount] = useState(10);
  const [activeProductTab, setActiveProductTab] = useState("bestsellers");
  const feedLoadMoreRef = useRef(null);
  const discoveryProducts = useMemo(() => {
    const sorted = [...recommendedProducts];
    if (activeProductTab === "newest") {
      sorted.sort((a, b) => (Number(b.date) || 0) - (Number(a.date) || 0));
    } else if (activeProductTab === "rating") {
      sorted.sort((a, b) => {
        const left = getProductActivitySnapshot(a);
        const right = getProductActivitySnapshot(b);
        return Number(right.hasRating) - Number(left.hasRating)
          || right.displayRating - left.displayRating
          || (Number(b.soldCount) || 0) - (Number(a.soldCount) || 0);
      });
    } else if (activeProductTab === "popular") {
      sorted.sort((a, b) => (Number(b.likesCount) || 0) - (Number(a.likesCount) || 0));
    } else {
      sorted.sort((a, b) => (Number(b.soldCount) || 0) - (Number(a.soldCount) || 0));
    }
    return sorted;
  }, [activeProductTab, recommendedProducts]);

  useEffect(() => {
    const node = feedLoadMoreRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return undefined;

    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setFeedCount((current) => Math.min(current + 10, sortedProducts.length));
      }
    }, { rootMargin: "600px 0px" });

    observer.observe(node);
    return () => observer.disconnect();
  }, [sortedProducts.length, feedCount]);

  return (
    <main className="bg-[#fffdfb] px-3 pb-6 pt-3 md:hidden">
      {heroSlides.length ? (
        <HeroImageSlider
          slides={heroSlides}
          currentIndex={activeHeroIndex % Math.max(heroSlides.length, 1)}
          onSelect={setActiveHeroIndex}
          navigate={navigate}
          priority
          className="aspect-[2.9/1] rounded-[1.35rem] bg-gray-100 shadow-[0_10px_28px_rgba(15,23,42,0.1)]"
        />
      ) : (
        <PromoPlaceholder navigate={navigate} className="aspect-[2.9/1] w-full rounded-[1.35rem] shadow-sm" />
      )}

      <section className="-mx-3 mt-1 overflow-x-auto bg-white px-3 pt-2 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label="Shop by category">
        <div className="flex gap-2.5 pb-1">
          {categoryTiles.map((category) => (
            <MobileRoundCategory key={category.value} label={category.label} category={category.value} icon={category.icon} imageUrl={category.imageUrl} navigate={navigate} />
          ))}
          <button type="button" onClick={() => navigate("/categories")} aria-label="More categories" className="flex h-[6.25rem] w-[5rem] shrink-0 flex-col items-center justify-between rounded-[1.25rem] bg-[#fff7f1] px-2 py-2 text-[#172b4d] shadow-[0_6px_18px_rgba(120,53,15,0.08)]">
            <span className="flex h-[3.65rem] w-full items-center justify-center rounded-[1rem] bg-[#ffe5d1]"><UtilityIcon type="grid" /></span>
            <span className="text-[11px] font-bold leading-3.5">More</span>
          </button>
        </div>
      </section>

      {secondHandEnabled ? <SecondHandHomeSections navigate={navigate} user={user} placement="finds" /> : null}

      {secondHandEnabled ? <section className="relative mt-2 flex min-h-28 items-center justify-between gap-3 overflow-hidden rounded-2xl border border-orange-100 bg-gradient-to-r from-[#fff1e7] via-white to-[#fff5ed] px-4 py-4 shadow-sm sm:mt-3 sm:px-6"><div className="flex min-w-0 items-center gap-3"><span className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-orange-100 text-3xl text-orange-700 sm:flex" aria-hidden="true">⌕</span><div><h2 className="text-lg font-black text-[#17243a] sm:text-xl">Looking for Something?</h2><p className="mt-1 text-xs text-gray-600 sm:text-sm">Can&apos;t find what you need? Post a request and let sellers find you.</p><button type="button" onClick={() => navigate("/buyer-requests")} className="mt-2 text-xs font-bold text-orange-700 underline underline-offset-2">Browse Buyer Requests</button></div></div><button type="button" onClick={() => navigate(user ? "/buyer-requests/post" : `/sign-in?redirect_url=${encodeURIComponent("/buyer-requests/post")}`)} className="min-h-10 shrink-0 rounded-full bg-orange-600 px-4 text-xs font-bold text-white sm:px-5">Post a Request</button></section> : null}

      {dealProducts.length ? (
        <section className="-mx-3 mt-0 bg-white px-3 pt-1 pb-2">
          <div className="-mx-1 mb-3 grid min-w-0 grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] items-center gap-2 rounded-[1.8rem] bg-gradient-to-br from-[#fff2e5] via-[#fff5ed] to-[#ffe4d0] px-3 py-3.5 shadow-[0_10px_26px_rgba(206,99,27,0.12)]">
            <button type="button" onClick={() => navigate("/all-products?filter=flash")} className="flex min-w-0 flex-col items-start text-left">
              <span className="flex items-center gap-1.5 text-[27px] font-black leading-[0.96] tracking-tight text-[#17233e]">
                <span className="text-orange-500 [&>svg]:h-8 [&>svg]:w-8"><UtilityIcon type="bolt" /></span>
                <span>Flash<br /><span className="text-[#f36a0a]">Sale</span></span>
              </span>
              <span className="mt-2 text-[11px] font-medium text-[#76523b]">Limited-time deals</span>
            </button>
            {dealDeadline ? <FlashCountdown deadline={dealDeadline} size="sm" /> : null}
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {dealProducts.slice(0, 6).map((product, index) => (
              <MobileFlashCard key={`mobile-flash-${index}-${product._id || product.name}`} product={product} navigate={navigate} prefetchRoute={prefetchRoute} formatCurrency={formatCurrency} toggleProductLike={toggleProductLike} addToCart={addToCart} />
            ))}
          </div>
        </section>
      ) : null}

      {homeCategoryValues.map((category) => {
        const categoryProducts = categoryShelfProducts.filter((product) => categoryMatchesSelection(product.category, category)).slice(0, 8);
        if (!categoryProducts.length) return null;
        const shelfStyle = categoryShelfStyles[category] || categoryShelfStyles.Fashion;
        return (
          <section key={`mobile-category-shelf-${category}`} className={`mt-5 -mx-1 min-w-0 overflow-hidden rounded-2xl px-3 py-3 shadow-[0_8px_22px_rgba(28,42,64,0.045)] ${shelfStyle.shell}`}>
            <SectionHeader title={getCategoryMeta(category).label} accent={shelfStyle.accent} linkAccent={shelfStyle.link} onViewAll={() => navigate(`/all-products?category=${encodeURIComponent(category)}`)} />
            <div className="flex min-w-0 snap-x snap-mandatory gap-2.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {categoryProducts.map((product, index) => (
                <div className="w-[42vw] max-w-[11rem] shrink-0 snap-start" key={`category-shelf-${category}-${product._id || index}`}>
                  <MobileProductCard product={product} navigate={navigate} prefetchRoute={prefetchRoute} formatCurrency={formatCurrency} toggleProductLike={toggleProductLike} addToCart={addToCart} plusColor={shelfStyle.plus} />
                </div>
              ))}
            </div>
          </section>
        );
      })}

      <section className="mt-6">
        <SectionHeader title="Today's For You" onViewAll={() => navigate("/all-products")} />
        <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
          {[
            ["Bestsellers", "bestsellers"],
            ["New Arrivals", "newest"],
            ["Top Rated", "rating"],
            ["Popular", "popular"],
          ].map(([item, sortKey]) => (
            <button key={item} type="button" onClick={() => setActiveProductTab(sortKey)} aria-pressed={activeProductTab === sortKey} className={`shrink-0 rounded-full border px-4 py-2 text-xs font-bold ${activeProductTab === sortKey ? "border-[#f36a0a] bg-[#f36a0a] text-white shadow-sm" : "border-orange-100 bg-[#fff8f3] text-gray-800"}`}>
              {item}
            </button>
          ))}
        </div>
        <div className="-mx-3 flex snap-x snap-mandatory gap-2 overflow-x-auto px-3 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {discoveryProducts.slice(0, 4).map((product, index) => (
            <div className="w-[39vw] max-w-[10rem] shrink-0 snap-start" key={`mobile-reco-${index}-${product._id || product.name}`}>
              <MobileProductCard product={product} navigate={navigate} prefetchRoute={prefetchRoute} formatCurrency={formatCurrency} toggleProductLike={toggleProductLike} addToCart={addToCart} />
            </div>
          ))}
        </div>
      </section>

      <section className="mt-6">
        <SectionHeader title="Top Categories" onViewAll={() => navigate("/all-products")} />
        <div className="-mx-3 flex snap-x snap-mandatory gap-2 overflow-x-auto px-3 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {categoryTiles.map((tile) => (
            <MobileTopCategory key={tile.label} label={tile.label} category={tile.category} imageUrl={tile.imageUrl} icon={tile.icon} products={sortedProducts} navigate={navigate} />
          ))}
        </div>
      </section>

      {hasRealPromo ? (
        <button
          type="button"
          onClick={() => navigate(promoHref)}
          className="relative mt-4 block aspect-[8/1] w-full overflow-hidden rounded-lg bg-gray-100 shadow-[0_8px_22px_rgba(15,23,42,0.1)]"
        >
          <ContentImage src={activePromo.imageUrl} alt={activePromo.title || "Promotion"} width={720} height={346} className="h-full w-full transition-opacity duration-500" />
        </button>
      ) : null}

      {!dealProducts.length && dealOfDay && dealOfDayActivity?.flashDealActive ? (
        <section
          onClick={() => navigate(`/product/${dealOfDay._id}`)}
          className="relative mt-6 h-44 cursor-pointer overflow-hidden rounded-lg bg-[#101923] text-white shadow-sm"
        >
          {/* Keyed by product so each rotation crossfades in at the exact
              same card size, no jumping between deals. */}
          <div key={dealOfDay._id} className="animate-deal-swap flex h-full w-full items-stretch">
            {activeDealOfDayBanner ? (
              <>
                <ContentImage
                  src={activeDealOfDayBanner.imageUrl}
                  alt={dealOfDay.name}
                  width={720}
                  height={360}
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                {dealOfDayActivity.flashDealCountdownLabel ? (
                  <div className="relative z-10 flex items-end p-6">
                    <FlashCountdown deadline={dealOfDayActivity.flashDealEndsAt} size="sm" />
                  </div>
                ) : null}
              </>
            ) : (
              <>
                <span className="flex w-2/5 shrink-0 items-center justify-center bg-white p-3">
                  <ProductImage product={dealOfDay} alt={dealOfDay.name} width={230} height={230} className="h-full w-full object-contain" />
                </span>
                <div className="relative z-10 flex min-w-0 flex-1 flex-col justify-center px-5 py-4">
                  {dealOfDayActivity.flashDealCountdownLabel ? (
                    <FlashCountdown deadline={dealOfDayActivity.flashDealEndsAt} size="sm" />
                  ) : null}
                  <p className="mt-2.5 line-clamp-2 min-h-[2.5rem] text-sm font-bold leading-5">{dealOfDay.name}</p>
                  <p className="mt-1 truncate text-lg font-extrabold">{formatCurrency(getPriceValue(dealOfDay.offerPrice || dealOfDay.price))}</p>
                  <p className="mt-0.5 min-h-[1.25rem] text-sm font-extrabold text-orange-400">
                    {getDisplayDiscountPercent(dealOfDay) ? `${getDisplayDiscountPercent(dealOfDay)}% OFF` : ""}
                  </p>
                  <span className="block truncate text-[11px] text-white/75">{getProductStockSnapshot(dealOfDay).label}</span>
                </div>
              </>
            )}
          </div>
          {secondHandEnabled ? <SecondHandHomeSections navigate={navigate} user={user} placement="sell" /> : null}
        </section>
      ) : null}

      <section className="mt-6">
        <SectionHeader title="Best Selling Stores" onViewAll={() => navigate("/all-products?sort=popular")} />
        <div className="scrollbar-none -mx-3 flex snap-x gap-2.5 overflow-x-auto px-3 pb-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:px-0 lg:grid-cols-3">
          {topStoreCards.map((store) => (
            <button
              key={store.id}
              type="button"
              onClick={() => navigate(store.href)}
              className="group flex h-[3.5rem] w-[17rem] shrink-0 snap-start items-center gap-2 rounded-2xl border border-[#f0ece8]/80 bg-white p-1.5 text-left shadow-[0_4px_14px_rgba(23,36,58,0.045)] transition duration-200 hover:-translate-y-0.5 hover:border-orange-100 hover:shadow-[0_9px_22px_rgba(23,36,58,0.09)] sm:w-auto sm:min-w-0"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#fff0e5] bg-[#fff8f2]">
                {store.avatarUrl ? (
                  <img src={store.avatarUrl} alt={store.name} className="h-full w-full object-cover" />
                ) : (
                  <span className="text-sm font-bold text-[#17243a]">{store.name.slice(0, 1)}</span>
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex min-w-0 items-center gap-1">
                  <span className="block truncate text-[12px] font-bold tracking-[-0.01em] text-[#17243a]">{store.name}</span>
                  {store.isVerified ? <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-[#fff0e5] text-[9px] font-bold text-[#f36a0a]" aria-label="Verified seller">✓</span> : null}
                </span>
                <span className="mt-0.5 flex items-center gap-1.5 truncate text-[10px] leading-none text-gray-500">
                  {store.rating > 0 ? <span className="shrink-0"><span className="text-[#f36a0a]">★</span> {store.rating.toFixed(1)}</span> : null}
                  <span className="truncate">{store.productCount} products{store.location ? ` · ${store.location}` : ""}</span>
                </span>
              </span>
              <svg className="h-4 w-4 shrink-0 text-gray-300 transition group-hover:translate-x-0.5 group-hover:text-[#f36a0a]" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m9 5 7 7-7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </button>
          ))}
        </div>
        <div ref={storeLoadMoreRef} className="h-1 w-full" aria-hidden="true" />
      </section>

      {sortedProducts.length ? (
        <section className="mt-6">
          <SectionHeader title="More To Explore" onViewAll={() => navigate("/all-products")} />
          <div className="scrollbar-none -mx-3 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-3 pb-1">
            {sortedProducts.slice(0, feedCount).map((product, index) => (
              <div key={`feed-${index}-${product._id || product.name}`} className="w-[45vw] max-w-[12rem] shrink-0 snap-start">
                <MobileProductCard product={product} navigate={navigate} prefetchRoute={prefetchRoute} formatCurrency={formatCurrency} toggleProductLike={toggleProductLike} addToCart={addToCart} />
              </div>
            ))}
          </div>
          {feedCount < sortedProducts.length ? (
            <div ref={feedLoadMoreRef} className="flex justify-center py-5" aria-hidden="true">
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-orange-200 border-t-orange-600" />
            </div>
          ) : null}
        </section>
      ) : null}

      <MobileBrandDisplay brands={brands} showcases={brandShowcases} navigate={navigate} />

      <ProductStripRail
        title="Recently viewed"
        products={recentlyViewedProducts}
        navigate={navigate}
        prefetchRoute={prefetchRoute}
        formatCurrency={formatCurrency}
        className="mt-6"
      />

      <BannerSlideshow banners={slideshowBanners} navigate={navigate} className="mt-6" />
    </main>
  );
};

const SecondHandHomeSections = ({ navigate, user, placement = "finds" }) => {
  const [recent, setRecent] = useState([]);
  useEffect(() => {
    if (placement === "sell") return undefined;
    let alive = true;
    fetch("/api/second-hand?limit=6&sort=newest").then((response) => response.json()).then((result) => {
      if (alive && result.success) setRecent(result.listings || []);
    }).catch(() => {});
    return () => { alive = false; };
  }, []);
  if (placement === "sell") return <section className="relative mt-3 flex min-h-[9.875rem] items-center justify-between gap-3 overflow-hidden rounded-[1.5rem] bg-gradient-to-r from-[#ffd2b7] via-[#fff0e8] to-[#ffe1d3] px-4 py-4 shadow-[0_7px_20px_rgba(206,99,27,0.08)] sm:mt-4 sm:min-h-[9rem] sm:px-7">
      <span className="hidden shrink-0 text-5xl drop-shadow sm:block" aria-hidden="true">🎁</span>
      <div className="relative z-10 min-w-0 flex-1 sm:flex-none"><h2 className="max-w-[22rem] text-lg font-black leading-tight tracking-tight text-[#17233e] sm:text-2xl">Have something<br className="hidden sm:block" /> you&apos;re no longer using?</h2><p className="mt-1 text-xs font-medium text-[#39445a] sm:text-sm">Sell it on Wilwa. Post your item for free!</p></div>
      <button type="button" onClick={() => navigate(user ? "/second-hand/post" : `/sign-in?redirect_url=${encodeURIComponent("/second-hand/post")}`)} className="relative z-10 inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full bg-[#f36a0a] px-4 text-xs font-bold text-white shadow-sm transition hover:bg-orange-700 sm:min-h-12 sm:px-6 sm:text-sm">Sell for Free <span aria-hidden="true">→</span></button>
      <span aria-hidden="true" className="pointer-events-none absolute -right-5 -top-8 h-36 w-36 rounded-full border-[18px] border-white/30" />
    </section>;

  return <div className="-mx-3 mt-0 bg-white px-3 pt-1 pb-2">
    <section className="-mx-1 h-[12.5rem] overflow-hidden rounded-[1.25rem] bg-gradient-to-br from-[#ffd2b9] via-[#fff0e8] to-[#ffe1d5] p-2 shadow-[0_6px_18px_rgba(206,99,27,0.08)] sm:h-auto sm:min-h-[12.5rem] sm:p-3">
      <div className="grid h-full min-h-0 grid-cols-[minmax(0,0.9fr)_minmax(0,1.5fr)] items-center gap-2 sm:grid-cols-[minmax(13rem,0.9fr)_minmax(0,1.5fr)] sm:gap-3">
        <div className="flex min-w-0 flex-col justify-center px-0.5 sm:px-2">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="shrink-0 text-[2.55rem] leading-none text-[#f36a0a] sm:text-5xl" aria-hidden="true">♻︎</span>
            <div className="min-w-0"><h2 className="text-[1.05rem] font-black leading-[1.02] tracking-tight text-[#17233e] sm:text-xl">Second-Hand<br /> Finds</h2><span className="mt-0.5 inline-flex rounded-full bg-[#f36a0a] px-1.5 py-0.5 text-[7px] font-extrabold text-white sm:px-2 sm:text-[8px]">PRE-OWNED</span></div>
          </div>
          <p className="mt-1 text-[10px] font-medium leading-3 text-[#17233e] sm:text-sm">Great items. Better prices.</p>
          <button type="button" onClick={() => navigate("/second-hand")} className="mt-1.5 inline-flex min-h-7 w-fit items-center gap-1 rounded-full border border-[#f36a0a] bg-white/50 px-2 text-[8px] font-bold text-[#f36a0a] transition hover:bg-white sm:min-h-9 sm:gap-2 sm:px-3 sm:text-xs">View all Second-Hand <svg aria-hidden="true" className="h-3 w-3" viewBox="0 0 20 20" fill="none"><path d="M3.5 10h12m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg></button>
        </div>
        {recent.length ? <div className="min-w-0">
          <div className="scrollbar-none flex h-[11rem] snap-x snap-mandatory gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:h-auto sm:gap-2">
            {recent.map((item) => <button key={item._id} type="button" onClick={() => navigate(`/second-hand/${item._id}`)} className="w-[7.75rem] shrink-0 snap-start overflow-hidden rounded-[0.85rem] bg-white p-1 text-left shadow-[0_3px_10px_rgba(23,36,58,0.05)] sm:w-[8.5rem] sm:rounded-[1rem] sm:p-1.5">
              <span className="relative block h-[4.5rem] overflow-hidden rounded-md bg-[#f8f7f5] sm:h-auto sm:aspect-square sm:rounded-lg">{item.images?.[0] ? <img src={item.images[0]} alt={item.title || ""} loading="lazy" className="h-full w-full object-cover" /> : <span className="flex h-full items-center justify-center text-[8px] text-gray-400 sm:text-xs">No photo</span>}<span className="absolute bottom-1 left-1 rounded-full bg-[#ffc9ad] px-1.5 py-0.5 text-[7px] font-bold leading-3 text-[#17233e]">{item.condition === "LIKE_NEW" ? "Like New" : item.condition === "FAIR" ? "Fair" : "Good"}</span><span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-white/90 text-[12px] leading-none text-[#17233e] sm:h-5 sm:w-5 sm:text-sm">♡</span></span>
              <span className="mt-1 block truncate text-[9px] font-semibold leading-3 text-[#17233e] sm:mt-1.5 sm:text-xs">{item.title}</span>
              <span className="mt-0.5 block truncate text-[10px] font-black leading-3 text-[#e85c08] sm:text-sm">UGX {Number(item.price || 0).toLocaleString("en-UG")}</span>
              <span className="mt-0.5 block truncate text-[8px] leading-3 text-[#17233e] sm:mt-1 sm:text-[10px]">⌖ {item.location?.area || item.location?.district || "Uganda"}</span>
            </button>)}
          </div>
          <div className="mt-1 flex justify-center gap-1" aria-hidden="true">{Array.from({ length: Math.max(1, Math.ceil(recent.length / 3)) }, (_, i) => <span key={i} className={`h-1.5 w-1.5 rounded-full ${i === 0 ? "bg-[#f36a0a]" : "bg-gray-300"}`} />)}</div>
        </div> : <button type="button" onClick={() => navigate("/second-hand")} className="flex min-h-24 items-center justify-center rounded-xl bg-white/60 px-1 text-center text-[10px] font-bold text-orange-700 sm:min-h-32 sm:rounded-2xl sm:text-sm">Browse Second-Hand finds →</button>}
      </div>
    </section>

  </div>;
};

const CompactProduct = ({ product, navigate, prefetchRoute }) => (
  <button
    type="button"
    onClick={() => navigate(`/product/${product._id}`)}
    onMouseEnter={() => prefetchRoute(`/product/${product._id}`)}
    onFocus={() => prefetchRoute(`/product/${product._id}`)}
    className="grid min-w-0 grid-cols-[50px_minmax(0,1fr)] items-center gap-2 rounded-lg bg-white px-2 py-1.5 text-left shadow-sm transition hover:-translate-y-0.5 hover:bg-gray-50 hover:shadow-[0_12px_26px_rgba(15,23,42,0.08)]"
  >
    <span className="flex h-11 w-11 items-center justify-center bg-white">
      <ProductImage product={product} alt={product.name} width={64} height={64} className="h-full w-full object-contain" />
    </span>
    <span className="min-w-0">
      <span className="block truncate text-[11px] font-semibold text-gray-950">{product.name}</span>
      <span className="mt-1 block text-[11px] text-gray-500">
        From <Price product={product} className="text-[11px]" />
      </span>
    </span>
  </button>
);

const DealCard = ({ product, navigate, prefetchRoute, formatCurrency, cardIndex = 0 }) => {
  const activity = getProductActivitySnapshot(product);
  const originalPrice = getPriceValue(product.price);
  const offerPrice = getPriceValue(product.offerPrice || product.price);

  return (
    <button
      type="button"
      onClick={() => navigate(`/product/${product._id}`)}
      onMouseEnter={() => prefetchRoute(`/product/${product._id}`)}
      onFocus={() => prefetchRoute(`/product/${product._id}`)}
      className={`relative isolate min-w-0 rounded-xl p-2.5 text-left shadow-md interactive-lift ${getFlashCardBackground(cardIndex)}`}
    >
      <span className="absolute left-2.5 top-2.5 z-20 rounded-md bg-gray-950/80 px-1.5 py-0.5 text-[9px] font-bold text-white backdrop-blur-sm">
        {getDisplayDiscountPercent(product) ? `-${getDisplayDiscountPercent(product)}%` : "Offer"}
      </span>
      <span className="relative z-0 flex aspect-[1.15/1] items-center justify-center rounded-lg bg-white/75 p-1.5 shadow-inner backdrop-blur-sm">
        <ProductImage product={product} alt={product.name} width={140} height={118} className="h-full w-full object-contain" />
      </span>
      <span className="mt-2 line-clamp-2 min-h-8 text-[12px] font-semibold leading-4 text-gray-950">{product.name}</span>
      <span className="mt-2 flex flex-wrap items-center gap-1.5">
        {activity.hasDiscount ? (
          <span className="text-[11px] text-gray-800/60 line-through">{formatCurrency(originalPrice)}</span>
        ) : null}
        <span className="text-[12px] font-bold text-gray-950">{formatCurrency(offerPrice)}</span>
      </span>
    </button>
  );
};

const DesktopServiceStrip = () => {
  const services = [
    ["delivery", "Fast Delivery", "Across Uganda"],
    ["shield", "Secure Payments", "100% Protected"],
    ["support", "24/7 Support", "We're here to help"],
    ["returns", "Easy Returns", "7-day return policy"],
    ["badge", "Verified Sellers", "Quality you can trust"],
  ];

  return (
    <section className="grid grid-cols-5 overflow-hidden rounded-xl bg-white shadow-[0_10px_30px_rgba(15,23,42,0.06)]">
      {services.map(([icon, title, text], index) => (
        <div key={title} className={`flex items-center gap-3 px-5 py-4 ${index > 0 ? "border-l border-gray-100" : ""}`}>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-50 text-orange-600 shadow-sm">
            <UtilityIcon type={icon} />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[13px] font-extrabold text-gray-950">{title}</span>
            <span className="mt-0.5 block truncate text-[11px] text-gray-500">{text}</span>
          </span>
        </div>
      ))}
    </section>
  );
};

const DesktopPromoStack = ({ items, navigate, prefetchRoute }) => {
  const cards = uniqueById(items.filter((item) => item?.imageUrl)).slice(0, 3);

  if (!cards.length) {
    return (
      <div className="grid h-[390px] gap-3">
        {["Fashion offers", "Electronics deals", "Grocery savings"].map((label, index) => (
          <PromoPlaceholder key={label} navigate={navigate} className="h-full rounded-lg" label={label} href={index === 1 ? "/all-products?category=Phones%20%26%20Tablets" : "/all-products"} />
        ))}
      </div>
    );
  }

  return (
    <div className="grid h-[390px] gap-3">
      {cards.map((item, index) => (
        <MarketingBannerTile
          key={getMarketingBannerKey(item, index)}
          item={item}
          navigate={navigate}
          prefetchRoute={prefetchRoute}
          priority={index === 0}
          className="h-full rounded-lg"
        />
      ))}
    </div>
  );
};

const DesktopCategoryIcon = ({ category, className = "h-5 w-5" }) => {
  if (category.imageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={category.imageUrl} alt="" className="h-full w-full object-contain" />
    );
  }

  return <CategoryLineIcon category={category.value} className={className} />;
};

// Fixed-width category panel beside the hero. Hovering a row only changes that
// row: the panel never widens, opens a flyout, or covers the hero, so the hero
// stays put. Everything beyond the rows that fit lives behind "View more",
// which opens the CategoryMegaMenu overlay on top of the marketplace.
const SIDEBAR_CATEGORY_COUNT = 8;

const DesktopCategorySidebar = ({ categories, navigate, prefetchRoute }) => {
  const visibleCategories = categories.slice(0, SIDEBAR_CATEGORY_COUNT);
  const hiddenCount = Math.max(categories.length - visibleCategories.length, 0);
  const [browserOpen, setBrowserOpen] = useState(false);

  return (
    <aside
      aria-label="Product categories"
      className="z-30 flex flex-col rounded-xl bg-white p-2 shadow-[0_10px_30px_rgba(15,23,42,0.06)] lg:h-[390px]"
    >
      <h2 className="px-3 pb-1.5 pt-1 text-[10px] font-black uppercase tracking-[0.14em] text-gray-400">
        Categories
      </h2>

      {/* overflow-hidden so a row can never spill over the buttons below if the
          category data or panel height changes. */}
      <nav className="flex min-h-0 flex-1 flex-col gap-1 overflow-hidden">
        {visibleCategories.map((category) => (
          <button
            key={category.value}
            type="button"
            onMouseEnter={() => prefetchRoute(`/all-products?category=${encodeURIComponent(category.value)}`)}
            onClick={() => navigate(`/all-products?category=${encodeURIComponent(category.value)}`)}
            className="group flex w-full shrink-0 items-center justify-between rounded-lg px-3 py-1 text-left text-[13px] font-semibold text-gray-800 transition-colors hover:bg-gray-50 hover:text-gray-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
          >
            <span className="flex min-w-0 items-center gap-3">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden text-gray-700 transition-colors group-hover:text-orange-600">
                <DesktopCategoryIcon category={category} className="h-4 w-4" />
              </span>
              <span className="truncate">{category.label}</span>
            </span>
            <span className="shrink-0 text-gray-300 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-orange-600">
              <ChevronRight />
            </span>
          </button>
        ))}
      </nav>

      <button
        type="button"
        onClick={() => navigate("/all-products?filter=flash")}
        className="mt-1 flex shrink-0 items-center justify-between rounded-lg bg-orange-600 px-3 py-2 text-left text-[13px] font-extrabold text-white shadow-sm transition hover:bg-orange-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2"
      >
        <span className="flex items-center gap-3">
          <span className="flex h-5 w-5 items-center justify-center"><UtilityIcon type="bolt" /></span>
          Deals &amp; Clearance
        </span>
        <ChevronRight />
      </button>

      {/* Opens the browser as an overlay on top of the marketplace rather than
          routing away, so the shopper keeps their place on the page. */}
      <div className="mt-1 shrink-0 border-t border-gray-100 pt-1">
        <button
          type="button"
          onClick={() => setBrowserOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={browserOpen}
          className="group flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-bold text-orange-600 transition-colors hover:bg-orange-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
        >
          View more
          {hiddenCount ? <span className="text-[11px] font-semibold text-gray-400">({hiddenCount})</span> : null}
          <span className="transition-transform duration-150 group-hover:translate-x-0.5"><ChevronRight /></span>
        </button>
      </div>

      <CategoryMegaMenu open={browserOpen} onClose={() => setBrowserOpen(false)} />
    </aside>
  );
};

const DesktopDealCountdown = ({ deadline }) => {
  const [remainingMs, setRemainingMs] = useState(() =>
    Number.isFinite(deadline) && deadline > Date.now() ? deadline - Date.now() : 0
  );

  useEffect(() => {
    if (!Number.isFinite(deadline) || deadline <= Date.now()) {
      setRemainingMs(0);
      return undefined;
    }

    setRemainingMs(deadline - Date.now());
    const interval = window.setInterval(() => {
      setRemainingMs(Math.max(0, deadline - Date.now()));
    }, 1000);

    return () => window.clearInterval(interval);
  }, [deadline]);

  const time = getTimeParts(remainingMs || (2 * 60 * 60 * 1000 + 45 * 60 * 1000 + 30 * 1000));
  const units = [
    [padTime(time.hours + time.days * 24), "HRS"],
    [padTime(time.minutes), "MINS"],
    [padTime(time.seconds), "SECS"],
  ];

  return (
    <div className="grid grid-cols-3 gap-2">
      {units.map(([value, label]) => (
        <span key={label} className="rounded-md bg-white/15 px-2 py-2 text-center shadow-inner ring-1 ring-white/10">
          <span className="block text-2xl font-extrabold leading-none">{value}</span>
          <span className="mt-1 block text-[10px] font-bold text-white/90">{label}</span>
        </span>
      ))}
    </div>
  );
};

const DesktopFlashDealCard = ({ product, navigate, prefetchRoute, formatCurrency }) => {
  const activity = getProductActivitySnapshot(product);
  const originalPrice = getPriceValue(product.price);
  const offerPrice = getPriceValue(product.offerPrice || product.price);

  return (
    <button
      type="button"
      onClick={() => navigate(`/product/${product._id}`)}
      onMouseEnter={() => prefetchRoute(`/product/${product._id}`)}
      onFocus={() => prefetchRoute(`/product/${product._id}`)}
      className="group relative min-w-0 rounded-xl bg-white p-3 text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:bg-white hover:shadow-[0_16px_34px_rgba(15,23,42,0.12)]"
    >
      {getDisplayDiscountPercent(product) ? <span className="absolute left-3 top-3 z-20 rounded bg-red-600 px-2 py-1 text-[10px] font-bold leading-none text-white">
        -{getDisplayDiscountPercent(product)}%
      </span> : null}
      <span className="flex h-28 items-center justify-center rounded-md bg-gray-50 transition group-hover:bg-orange-50/40">
        <ProductImage product={product} alt={product.name} width={190} height={160} className="h-full w-full object-contain p-2" />
      </span>
      <span className="mt-2 line-clamp-1 text-[12px] font-semibold text-gray-950">{product.name}</span>
      <span className="mt-0.5 block truncate text-[10.5px] text-gray-500">{product.shortDescription || product.category || "Marketplace deal"}</span>
      <span className="mt-2 flex items-center gap-2">
        <span className="text-[12px] font-extrabold text-gray-950">{formatCurrency(offerPrice)}</span>
        {originalPrice > offerPrice ? <span className="text-[10px] text-gray-400 line-through">{formatCurrency(originalPrice)}</span> : null}
      </span>
      <span className="mt-2 flex items-center justify-between text-[10px] text-gray-500">
        <span className="text-orange-500">★★★★★</span>
        <span>{activity.hasRating ? activity.displayRating.toFixed(1) : "4.6"} ({activity.reviewCount || 96})</span>
        <span className="flex h-7 w-7 items-center justify-center rounded-md bg-orange-50 text-orange-600 transition group-hover:bg-orange-600 group-hover:text-white">
          <UtilityIcon type="cart" />
        </span>
      </span>
    </button>
  );
};

const DesktopFlashDealsPanel = ({ products, deadline, navigate, prefetchRoute, formatCurrency, topRailTiles, sortedProducts }) => {
  if (!products.length) return null;

  const categoryItems = topRailTiles.slice(0, 5).map((tile) => ({
    ...tile,
    product: productForCategory(sortedProducts, tile.category),
  }));

  return (
    <section className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="rounded-lg bg-gradient-to-br from-orange-50 via-rose-50 to-white p-4 ring-1 ring-orange-100">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xl font-extrabold text-gray-950">
            <span className="text-orange-600"><UtilityIcon type="bolt" /></span>
            Flash Deals
          </h2>
          <button type="button" onClick={() => navigate("/all-products?filter=flash")} className="text-xs font-bold text-blue-600">
            See all deals -&gt;
          </button>
        </div>
        <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-[170px_repeat(3,minmax(0,1fr))] xl:grid-cols-[190px_repeat(5,minmax(0,1fr))]">
          <div className="flex min-h-[235px] flex-col justify-between rounded-lg bg-gradient-to-br from-orange-500 via-orange-600 to-orange-500 p-4 text-white shadow-[0_12px_28px_rgba(234,88,12,0.20)]">
            <div>
              <p className="flex items-center gap-2 text-lg font-extrabold"><UtilityIcon type="bolt" /> Flash Deals</p>
              <p className="mt-1 text-[12px] font-medium text-white/90">Limited time offer</p>
            </div>
            <DesktopDealCountdown deadline={deadline} />
            <button type="button" onClick={() => navigate("/all-products?filter=flash")} className="rounded-md bg-white px-4 py-2.5 text-[12px] font-extrabold text-orange-600 shadow-sm transition hover:scale-[1.02]">
              View all deals
            </button>
          </div>
          {products.slice(0, 5).map((product) => (
            <DesktopFlashDealCard key={`desktop-flash-${product._id}`} product={product} navigate={navigate} prefetchRoute={prefetchRoute} formatCurrency={formatCurrency} />
          ))}
        </div>
      </div>

      <aside className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-gray-950">Top Categories</h2>
          <button type="button" onClick={() => navigate("/categories")} className="text-xs font-bold text-blue-600">See all</button>
        </div>
        <div className="space-y-3">
          {categoryItems.map((tile) => (
            <button key={tile.label} type="button" onClick={() => navigate(`/all-products?category=${encodeURIComponent(tile.category)}`)} className="flex w-full items-center gap-3 text-left">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-md bg-orange-50 text-orange-600">
                {tile.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={tile.imageUrl} alt={tile.label} className="h-full w-full object-contain p-1" />
                ) : tile.product ? (
                  <ProductImage product={tile.product} alt={tile.label} width={34} height={34} className="h-full w-full object-contain p-0.5" />
                ) : (
                  <CategoryLineIcon category={tile.category} className="h-4 w-4" />
                )}
              </span>
              <span className="truncate text-[13px] font-semibold text-gray-950">{tile.label}</span>
            </button>
          ))}
        </div>
      </aside>
    </section>
  );
};

const getMarketingBannerKey = (item, index) => {
  const baseId = item?._id || item?.href || item?.title || item?.imageUrl || "";
  const imageId = item?.imageUrl || "";
  return baseId ? `${baseId}-${index}-${imageId}` : `market-banner-${index}-${imageId}`;
};

function MarketingBannerTile({ item, navigate, prefetchRoute, className = "", priority = false }) {
  const href = getContentHref(item, item?.href || "/all-products");

  if (!item?.imageUrl) {
    return null;
  }

  return (
    <button
      type="button"
      onClick={() => navigate(href)}
      onMouseEnter={() => prefetchRoute(href)}
      onFocus={() => prefetchRoute(href)}
      className={`group relative block overflow-hidden rounded-lg bg-gray-100 text-left shadow-sm ring-1 ring-gray-100 ${className}`}
    >
      <ContentImage
        src={item.imageUrl}
        alt={item.title || "Marketplace promotion"}
        width={900}
        height={420}
        priority={priority}
        className="h-full w-full transition duration-500 group-hover:scale-[1.02]"
      />
      {item.showOverlay && (item.title || item.buttonText) ? (
        <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/55 via-black/5 to-transparent p-3 text-white">
          {item.title ? <p className="line-clamp-2 text-sm font-bold leading-snug">{item.title}</p> : null}
          {item.buttonText ? (
            <span className="mt-2 inline-flex w-fit items-center rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-gray-950">
              {item.buttonText}
            </span>
          ) : null}
        </div>
      ) : null}
    </button>
  );
}

const MarketingBannerGrid = ({ items, navigate, prefetchRoute, className = "" }) => {
  const banners = uniqueById(items.filter((item) => item?.imageUrl)).slice(0, 5);

  if (!banners.length) {
    return null;
  }

  return (
    <section className={`grid gap-2.5 md:grid-cols-2 xl:grid-cols-6 ${className}`}>
      {banners.map((item, index) => (
        <MarketingBannerTile
          key={getMarketingBannerKey(item, index)}
          item={item}
          navigate={navigate}
          prefetchRoute={prefetchRoute}
          priority={index === 0}
          className={
            index < 2
              ? "aspect-[2.45/1] xl:col-span-3"
              : "aspect-[1.85/1] md:aspect-[2.1/1] xl:col-span-2"
          }
        />
      ))}
    </section>
  );
};

const HomeStorefrontSkeleton = () => (
  <>
    <main className="bg-white px-3 pb-8 pt-3 md:hidden" aria-hidden="true">
      <Skeleton className="aspect-[2.9/1] w-full rounded-[1.35rem]" />
      <section className="-mx-3 mt-3 flex gap-2.5 overflow-hidden bg-white px-3 pt-3 pb-3">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={`mobile-category-${index}`} className="flex h-[6.25rem] w-[5rem] shrink-0 flex-col items-center justify-between rounded-[1.25rem] border border-orange-100/70 bg-orange-50/50 p-2">
            <Skeleton className="h-[3.65rem] w-full rounded-[1rem]" />
            <Skeleton className="h-3 w-12 rounded-full" />
          </div>
        ))}
      </section>

      <section className="-mx-3 mt-0 bg-white px-3 pt-1 pb-2">
        <div className="-mx-1 mb-3 grid min-w-0 grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] items-center gap-2 rounded-[1.8rem] bg-orange-50 px-3 py-3.5">
          <div className="space-y-2">
            <Skeleton className="h-7 w-24 rounded-lg" />
            <Skeleton className="h-3 w-24 rounded-full" />
          </div>
          <div className="rounded-[1.3rem] bg-white/80 px-2.5 py-2">
            <Skeleton className="mb-2 h-3 w-14 rounded-full" />
            <div className="flex gap-1">{[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-9 min-w-0 flex-1 rounded-xl" />)}</div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={`mobile-flash-${index}`} className="space-y-2 rounded-[1.5rem] border border-gray-100 bg-white p-2.5">
              <Skeleton className="aspect-square w-full rounded-[1.1rem]" />
              <Skeleton className="h-4 w-full rounded-full" />
              <Skeleton className="h-4 w-3/4 rounded-full" />
              <Skeleton className="h-5 w-24 rounded-full" />
              <Skeleton className="h-10 w-full rounded-full" />
            </div>
          ))}
        </div>
      </section>
    </main>

    <main className="hidden bg-white px-4 pb-16 pt-4 md:block" aria-hidden="true">
      <div className="mx-auto max-w-[1420px]">
        <section className="grid grid-cols-1 gap-3 lg:grid-cols-[220px_minmax(0,1fr)_245px]">
          <aside className="h-[260px] rounded-md border border-gray-200 bg-white p-2.5">
            <div className="space-y-2">
              {Array.from({ length: 6 }).map((_, index) => (
                <Skeleton key={`side-category-${index}`} className="h-9 w-full rounded-md" />
              ))}
            </div>
          </aside>

          <Skeleton className="h-[260px] rounded-md" />
          <Skeleton className="h-[260px] rounded-md" />
        </section>

        <section className="mt-3 grid gap-3 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={`feature-banner-${index}`} className="h-[132px] rounded-md" />
          ))}
        </section>

        <section className="mt-7">
          <div className="mb-4 flex items-end justify-between">
            <div className="space-y-2">
              <Skeleton className="h-6 w-40 rounded-xl" />
              <Skeleton className="h-3 w-64 rounded-full" />
            </div>
            <Skeleton className="h-10 w-44 rounded-md" />
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-7">
            {Array.from({ length: 7 }).map((_, index) => (
              <div key={`deal-skeleton-${index}`} className="space-y-2 rounded-md border border-gray-200 bg-white p-2">
                <Skeleton className="aspect-[1.18/1] w-full rounded-md" />
                <Skeleton className="h-4 w-full rounded-full" />
                <Skeleton className="h-4 w-3/4 rounded-full" />
                <Skeleton className="h-4 w-20 rounded-full" />
              </div>
            ))}
          </div>
        </section>

        <section className="mt-8">
          <Skeleton className="mb-3 h-6 w-44 rounded-xl" />
          <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-5">
            {Array.from({ length: 10 }).map((_, index) => (
              <div key={`market-item-skeleton-${index}`} className="space-y-3 rounded-md border border-gray-200 bg-white p-2.5">
                <Skeleton className="aspect-square w-full rounded-md" />
                <Skeleton className="h-4 w-full rounded-full" />
                <Skeleton className="h-4 w-3/4 rounded-full" />
                <Skeleton className="h-5 w-24 rounded-full" />
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  </>
);

const RecommendedCard = ({ product, navigate, prefetchRoute, formatCurrency }) => {
  const activity = getProductActivitySnapshot(product);
  const activityLabel = activity.hasRating
    ? `${activity.displayRating}/5 from ${activity.reviewCount} review${activity.reviewCount === 1 ? "" : "s"}`
    : activity.likesCount > 0
      ? `${activity.likesCount} like${activity.likesCount === 1 ? "" : "s"}`
      : activity.freshnessLabel || `Available in ${activity.localTrend}`;

  return (
    <button
      type="button"
      onClick={() => navigate(`/product/${product._id}`)}
      onMouseEnter={() => prefetchRoute(`/product/${product._id}`)}
      onFocus={() => prefetchRoute(`/product/${product._id}`)}
      className="rounded-xl bg-white p-2.5 text-left shadow-sm transition hover:-translate-y-1 hover:bg-gray-50 hover:shadow-[0_16px_34px_rgba(15,23,42,0.10)]"
    >
      <span className="flex aspect-square items-center justify-center">
        <ProductImage product={product} alt={product.name} width={190} height={190} className="h-full w-full object-contain" />
      </span>
      <span className="mt-3 line-clamp-2 min-h-[2rem] text-[12px] font-semibold leading-4 text-gray-950">{product.name}</span>
      <span className="mt-1 block text-[11px] text-gray-400">SKU: {product._id.slice(-8).toUpperCase()}</span>
      <span className="mt-2.5 flex items-center gap-2">
        <span className="text-sm font-bold text-orange-600">{formatCurrency(getPriceValue(product.offerPrice || product.price))}</span>
        {activity.hasDiscount ? <span className="text-xs text-gray-400 line-through">{formatCurrency(getPriceValue(product.price))}</span> : null}
      </span>
      <span className="mt-1.5 block text-[11px] text-gray-500">{activityLabel}</span>
    </button>
  );
};

const getTimeParts = (milliseconds) => {
  const safeMilliseconds = Math.max(0, milliseconds);
  const totalSeconds = Math.floor(safeMilliseconds / 1000);

  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
};

const padTime = (value) => String(value).padStart(2, "0");

// Self-ticking countdown: takes an absolute `deadline` timestamp and keeps
// its own 1s interval, so the per-second re-render is confined to this tiny
// component instead of the whole homepage tree (a major win on low-end
// phones). Renders null once the deadline passes or is invalid.
const FlashCountdown = ({ deadline, size = "md" }) => {
  const [remainingMs, setRemainingMs] = useState(() =>
    Number.isFinite(deadline) ? Math.max(0, deadline - Date.now()) : 0
  );

  useEffect(() => {
    if (!Number.isFinite(deadline) || deadline <= Date.now()) {
      setRemainingMs(0);
      return undefined;
    }

    setRemainingMs(Math.max(0, deadline - Date.now()));
    const interval = window.setInterval(() => {
      setRemainingMs(Math.max(0, deadline - Date.now()));
    }, 1000);

    return () => window.clearInterval(interval);
  }, [deadline]);

  const timeLeft = getTimeParts(remainingMs);
  const hasTime = remainingMs > 0;

  if (!hasTime) {
    return null;
  }

  const units = timeLeft.days > 0
    ? [
        [padTime(timeLeft.days), "Days"],
        [padTime(timeLeft.hours), "Hrs"],
        [padTime(timeLeft.minutes), "Min"],
        [padTime(timeLeft.seconds), "Sec"],
      ]
    : [
        [padTime(timeLeft.hours), "Hrs"],
        [padTime(timeLeft.minutes), "Min"],
        [padTime(timeLeft.seconds), "Sec"],
      ];

  if (size === "sm") {
    const smallUnits = units;

    return (
      <div className="w-full min-w-0 max-w-full rounded-[1.3rem] bg-white px-2 py-2 text-[#17233e] shadow-[0_5px_16px_rgba(120,53,15,0.08)]">
        <div className="mb-1.5 flex min-w-0 items-center gap-1.5 text-[10px] font-bold text-orange-700">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-orange-100 text-orange-600">
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
              <path d="M12 7v5l3 2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <span className="truncate uppercase tracking-[0.12em]">Ends in</span>
        </div>
        <div className="grid min-w-0 gap-1" style={{ gridTemplateColumns: `repeat(${smallUnits.length}, minmax(0, 1fr))` }}>
          {smallUnits.map(([value, label]) => (
            <span key={label} className="min-w-0 text-center">
              <span aria-label={label} className="flash-time-pill w-full rounded-[0.75rem] px-0.5 py-1 text-[clamp(0.75rem,3.5vw,0.875rem)] font-extrabold text-[#e85d04]">
                <span key={value} className="flip-digit">{value}</span>
              </span>
              <span className="mt-0.5 block text-[8px] font-semibold text-slate-600">{label}</span>
            </span>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-1.5 rounded-xl border border-orange-100 bg-orange-50/80 px-2.5 py-2 shadow-sm">
      <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-orange-700">Ends in</span>
      <div className="flex items-start gap-1">
        {units.map(([value, label], index) => (
          <div key={label} className="flex items-start gap-1">
            {index > 0 ? <span className="pt-0.5 text-[12px] font-black leading-[1.35rem] text-gray-400">:</span> : null}
            <div className="text-center">
              <span className="flash-time-pill text-[12px] font-extrabold">
                <span key={value} className="flip-digit">{value}</span>
              </span>
              <span className="mt-0.5 block text-[8.5px] font-semibold uppercase tracking-wide text-gray-500">{label}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const MegaStoreHome = ({ siteContent, initialProducts = [], secondHandEnabled = false }) => {
  const { products, loadingProducts, navigate, prefetchRoute, formatCurrency, toggleProductLike, addToCart, customTopCategories, subcategoriesByParent, brands, user } = useAppContext();
  const [recentlyViewedIds, setRecentlyViewedIds] = useState([]);
  const [flashClockTick, setFlashClockTick] = useState(0);

  useEffect(() => {
    setRecentlyViewedIds(getRecentlyViewedIds());
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setFlashClockTick((tick) => tick + 1);
    }, 1000);

    return () => window.clearInterval(interval);
  }, []);
  const resolvedContent = useMemo(() => resolveSiteContent(siteContent), [siteContent]);
  // Real top-level categories (the static marketplace list plus any the admin
  // added), each with its icon/image. Replaces the old hardcoded category
  // rails so what shows is always real, admin-manageable categories. Admins
  // attach an uploaded PNG to any static category by creating a top-level
  // Category record of the same name with an image; it's merged in here.
  const homeCategoryRail = useMemo(() => buildTopCategoryRail(customTopCategories), [customTopCategories]);
  const topRailTiles = useMemo(() => {
    const categoryByValue = new Map(homeCategoryRail.map((category) => [category.value, category]));
    const normalizeName = (value) => String(value || "").trim().toLocaleLowerCase();
    const configuredByName = new Map(
      (subcategoriesByParent?.get(TOP_RAIL_PARENT) || [])
        .filter((record) => record.isActive !== false)
        .map((record) => [normalizeName(record.name), record])
    );
    return [
      { value: "Fashion", label: "Fashion", imageNames: ["Fashion"] },
      { value: "Beauty & Cosmetics", label: "Beauty", imageNames: ["Beauty", "Beauty & Cosmetics"] },
      { value: "Computers & Electronics", label: "Electronics", imageNames: ["Electronics", "Computers & Electronics"] },
      { value: "Home & Living", label: "Home & Living", imageNames: ["Home & Living"] },
      { value: "Phones & Tablets", label: "Phones & Tablets", imageNames: ["Phones & Tablets"] },
      { value: "Accessories", label: "Bags", imageNames: ["Bags", "Bags & Accessories", "Accessories"] },
    ].map(({ value, label, imageNames }) => {
      const baseCategory = categoryByValue.get(value) || { value, icon: "" };
      const configuredCategory = imageNames
        .map((name) => configuredByName.get(normalizeName(name)))
        .find(Boolean);

      return {
        ...baseCategory,
        category: value,
        label,
        imageUrl: configuredCategory?.imageUrl || baseCategory.imageUrl || "",
        icon: configuredCategory?.icon || baseCategory.icon || "",
      };
    });
  }, [homeCategoryRail, subcategoriesByParent]);
  // Recently viewed products, most recent first (needs 2+ to feel like a rail).
  const recentlyViewedProducts = useMemo(() => {
    if (recentlyViewedIds.length < 2 || !products.length) return [];
    const productsById = new Map(products.map((product) => [String(product._id), product]));
    return recentlyViewedIds
      .map((id) => productsById.get(id))
      .filter(Boolean)
      .slice(0, 10);
  }, [recentlyViewedIds, products]);
  const storefrontProducts = products.length
    ? products
    : initialProducts.length
      ? initialProducts
      : [];
  const sortedProducts = sortProductsForLiveShowcase(storefrontProducts);
  const inStockProducts = sortedProducts.filter((product) => getProductStockSnapshot(product).status !== "out");
  const heroProduct = sortedProducts[0];
  // Flash Deals only ever shows products that are genuinely flagged as an
  // active flash deal (real discount, within its start/end window, see
  // getProductActivitySnapshot). Products merely marked "featured" or
  // "discount" promotionType are a different concept and must not appear
  // here, or the countdown has nothing real to count down to.
  const flashDealProducts = useMemo(
    () => inStockProducts.filter((product) => getProductActivitySnapshot(product).flashDealActive),
    [flashClockTick, inStockProducts]
  );
  const dealProducts = takeProducts(
    uniqueById(flashDealProducts)
      .sort((leftProduct, rightProduct) => (Number(rightProduct.date) || 0) - (Number(leftProduct.date) || 0)),
    5
  );
  const homeProducts = productsInCategories(inStockProducts, ["Home & Living", "Appliances", "Construction & Tools"], 10);
  const electronicsProducts = productsInCategories(inStockProducts, ["Computers & Electronics", "Phones & Tablets", "Audio", "Watches & Wearables", "Accessories"], 10);
  const recommendedProducts = inStockProducts;
  const exploreProducts = inStockProducts.slice(6).length ? inStockProducts.slice(6) : inStockProducts;
  const heroSlides = resolvedContent.heroSlides.filter((slide) => slide.imageUrl);
  const promoSlides = resolvedContent.promoBanners.filter((banner) => banner.imageUrl);
  const featuredCards = resolvedContent.featuredCards.filter((card) => card.imageUrl);
  const sidebarBanners = resolvedContent.sidebarPromoBanners.filter((banner) => banner.imageUrl);
  const brandShowcases = resolvedContent.brandShowcases || [];
  // A "Deal of the Day" banner is any admin-uploaded promo/sidebar banner
  // pointed at a product (via productId) that currently has a genuinely
  // active flash deal. The countdown shown for it is that specific
  // product's own deal, not a generic site-wide timer.
  const dealOfDayBanners = [...promoSlides, ...sidebarBanners].filter((banner) => {
    if (!banner.productId) return false;
    const linkedProduct = sortedProducts.find((product) => product._id === banner.productId);
    return linkedProduct ? getProductActivitySnapshot(linkedProduct).flashDealActive : false;
  });
  const storeCards = Object.entries(
    inStockProducts.reduce((acc, product) => {
      const storeId = product.userId || product.sellerProfile?.id || product.sellerProfile?._id;
      if (!storeId) {
        return acc;
      }

      if (!acc[storeId]) {
        acc[storeId] = [];
      }

      acc[storeId].push(product);
      return acc;
    }, {})
  )
    .filter(([, storeProducts]) => storeProducts.length >= 2)
    .map(([storeId, storeProducts]) => {
      const sortedStoreProducts = sortProductsForLiveShowcase(storeProducts);
      const primaryProduct = sortedStoreProducts[0];
      return {
        id: storeId,
        name: primaryProduct?.sellerProfile?.name || "Marketplace store",
        avatarUrl: primaryProduct?.sellerProfile?.avatarUrl || "",
        location: primaryProduct?.sellerProfile?.location || primaryProduct?.sellerLocation || "Location pending",
        isVerified: Boolean(primaryProduct?.sellerProfile?.isVerified),
        rating: Number(primaryProduct?.sellerProfile?.ratingSummary?.overall) || 0,
        reviewCount: Number(primaryProduct?.sellerProfile?.ratingSummary?.totalReviews) || 0,
        productCount: sortedStoreProducts.length,
        href: `/store/${encodeURIComponent(storeId)}`,
      };
    })
    .sort((left, right) => right.productCount - left.productCount)
    ;
  const [activeHeroIndex, setActiveHeroIndex] = useState(0);
  const [activePromoIndex, setActivePromoIndex] = useState(0);
  const [activeDealIndex, setActiveDealIndex] = useState(0);
  const [visibleStoreCount, setVisibleStoreCount] = useState(8);
  const storeLoadMoreRef = useRef(null);

  const visibleStoreCards = storeCards.slice(0, visibleStoreCount);

  useEffect(() => {
    if (heroSlides.length < 2) {
      return undefined;
    }

    const interval = window.setInterval(() => {
      setActiveHeroIndex((current) => (current + 1) % heroSlides.length);
    }, 6000);

    return () => window.clearInterval(interval);
  }, [heroSlides.length]);

  useEffect(() => {
    if (promoSlides.length < 2) {
      return undefined;
    }

    const interval = window.setInterval(() => {
      setActivePromoIndex((current) => (current + 1) % promoSlides.length);
    }, 6000);

    return () => window.clearInterval(interval);
  }, [promoSlides.length]);

  useEffect(() => {
    if (dealProducts.length < 2) {
      return undefined;
    }

    const interval = window.setInterval(() => {
      setActiveDealIndex((current) => (current + 1) % dealProducts.length);
    }, 4200);

    return () => window.clearInterval(interval);
  }, [dealProducts.length]);

  const earliestDealDeadline = useMemo(() => {
    const deadlines = dealProducts
      .map((product) => getProductActivitySnapshot(product).flashDealEndsAt)
      .filter((value) => Number.isFinite(value) && value > Date.now());

    return deadlines.length ? Math.min(...deadlines) : 0;
  }, [dealProducts]);

  const activePromo = {
    ...(promoSlides[activePromoIndex % Math.max(promoSlides.length, 1)] || resolvedContent.promoBanner),
    _activeDealIndex: activeDealIndex,
  };
  const marketingBanners = [...promoSlides, ...featuredCards];
  const desktopPromoCards = [...sidebarBanners, ...promoSlides, ...featuredCards];
  const desktopDealProducts = takeProducts(uniqueById(dealProducts), 5);

  useEffect(() => {
    setVisibleStoreCount(Math.min(8, storeCards.length || 8));
  }, [storeCards.length]);

  useEffect(() => {
    if (!storeLoadMoreRef.current || visibleStoreCount >= storeCards.length) {
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (!entry?.isIntersecting) {
          return;
        }

        setVisibleStoreCount((current) => Math.min(current + 4, storeCards.length));
      },
      { rootMargin: "180px 0px" }
    );

    observer.observe(storeLoadMoreRef.current);

    return () => observer.disconnect();
  }, [storeCards.length, visibleStoreCount]);

  if (!heroProduct && loadingProducts) {
    return <HomeStorefrontSkeleton />;
  }

  if (!heroProduct) {
    return (
      <main className="bg-white px-4 pb-16 pt-4">
        <div className="mx-auto max-w-[1420px]">
          <section className="rounded-md border border-gray-200 bg-gray-50 px-6 py-14 text-center">
            <h1 className="text-2xl font-bold text-gray-950">No marketplace products yet</h1>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-gray-600">
              Deals, offers, images, names, and prices will appear here automatically as sellers or admins add products to the database.
            </p>
          </section>
        </div>
      </main>
    );
  }

  return (
    <>
    <MobileHome
      heroSlides={heroSlides}
      activeHeroIndex={activeHeroIndex}
      setActiveHeroIndex={setActiveHeroIndex}
      activePromo={activePromo}
      marketingBanners={marketingBanners}
      featuredBanners={featuredCards}
      sidebarBanners={sidebarBanners}
      dealOfDayBanners={dealOfDayBanners}
      dealProducts={dealProducts}
      recommendedProducts={recommendedProducts}
      sortedProducts={exploreProducts}
      categoryShelfProducts={inStockProducts}
      storeCards={visibleStoreCards}
      storeLoadMoreRef={storeLoadMoreRef}
      dealDeadline={earliestDealDeadline}
      categoryTiles={topRailTiles}
      recentlyViewedProducts={recentlyViewedProducts}
      brands={brands}
      brandShowcases={brandShowcases}
      navigate={navigate}
      prefetchRoute={prefetchRoute}
      formatCurrency={formatCurrency}
      toggleProductLike={toggleProductLike}
      addToCart={addToCart}
      user={user}
      secondHandEnabled={secondHandEnabled}
    />
    <main className="hidden bg-[#f8fafc] px-4 pb-16 pt-4 md:block">
      <div className="mx-auto max-w-[1420px]">
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-[250px_minmax(0,1fr)_320px]">
          <DesktopCategorySidebar categories={homeCategoryRail} navigate={navigate} prefetchRoute={prefetchRoute} />

          {heroSlides.length ? (
            <div className="relative">
              <HeroImageSlider
                slides={heroSlides}
                currentIndex={activeHeroIndex % Math.max(heroSlides.length || 1, 1)}
                onSelect={setActiveHeroIndex}
                navigate={navigate}
                priority
                className="h-[390px] rounded-lg bg-gray-100 shadow-sm"
              />
              {heroSlides.length > 1 ? (
                <>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      setActiveHeroIndex((current) => (current - 1 + heroSlides.length) % heroSlides.length);
                    }}
                    className="group absolute left-2 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-gray-700 shadow-sm ring-1 ring-black/5 backdrop-blur-sm transition duration-300 hover:scale-110 hover:bg-orange-600 hover:text-white hover:shadow-[0_12px_28px_rgba(234,88,12,0.28)] active:scale-95"
                    aria-label="Previous offer"
                  >
                    <svg className="h-5 w-5 transition-transform duration-300 group-hover:-translate-x-0.5" viewBox="0 0 24 24" fill="none"><path d="m15 5-7 7 7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </button>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      setActiveHeroIndex((current) => (current + 1) % heroSlides.length);
                    }}
                    className="group absolute right-2 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-gray-700 shadow-sm ring-1 ring-black/5 backdrop-blur-sm transition duration-300 hover:scale-110 hover:bg-orange-600 hover:text-white hover:shadow-[0_12px_28px_rgba(234,88,12,0.28)] active:scale-95"
                    aria-label="Next offer"
                  >
                    <svg className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-0.5" viewBox="0 0 24 24" fill="none"><path d="m9 5 7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </button>
                </>
              ) : null}
            </div>
          ) : (
            <PromoPlaceholder navigate={navigate} className="h-[390px] w-full rounded-lg" label="Shop the Wilwa marketplace" />
          )}

          <DesktopPromoStack items={desktopPromoCards} navigate={navigate} prefetchRoute={prefetchRoute} />
        </section>

        <div className="mt-4 grid gap-4 lg:grid-cols-[250px_minmax(0,1fr)]">
          <div aria-hidden="true" />
          <DesktopServiceStrip />
        </div>

        <DesktopFlashDealsPanel
          products={desktopDealProducts}
          deadline={earliestDealDeadline}
          navigate={navigate}
          prefetchRoute={prefetchRoute}
          formatCurrency={formatCurrency}
          topRailTiles={topRailTiles}
          sortedProducts={sortedProducts}
        />

        {secondHandEnabled ? <section className="mt-6"><SecondHandHomeSections navigate={navigate} user={user} /></section> : null}

        {homeProducts.length ? (
          <section className="mt-6 rounded-md bg-orange-50 p-4">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-950">Home and outdoor products</h2>
              <button type="button" onClick={() => navigate("/all-products?category=Home%20%26%20Living")} className="text-xs font-semibold text-orange-600">Explore all -&gt;</button>
            </div>
            <div className="grid gap-2.5 md:grid-cols-2 lg:grid-cols-5">
              {homeProducts.map((product, index) => (
                <CompactProduct key={`home-${index}-${product._id || product.name}`} product={product} navigate={navigate} prefetchRoute={prefetchRoute} />
              ))}
            </div>
          </section>
        ) : null}

        {electronicsProducts.length ? (
          <section className="mt-7">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-950">Consumer electronics and gadgets</h2>
              <button type="button" onClick={() => navigate("/all-products?category=Computers%20%26%20Electronics")} className="text-xs font-semibold text-orange-600">Explore all -&gt;</button>
            </div>
            <div className="grid gap-2.5 md:grid-cols-2 lg:grid-cols-5">
              {electronicsProducts.map((product, index) => (
                <CompactProduct key={`electronics-${index}-${product._id || product.name}`} product={product} navigate={navigate} prefetchRoute={prefetchRoute} />
              ))}
            </div>
          </section>
        ) : null}

        <ProductStripRail
          title="Recently viewed"
          products={recentlyViewedProducts}
          navigate={navigate}
          prefetchRoute={prefetchRoute}
          formatCurrency={formatCurrency}
          className="mt-8"
        />

        <section className="mt-8">
          <h2 className="mb-3 text-lg font-bold text-gray-950">All marketplace items</h2>
          <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-5 xl:grid-cols-5">
            {recommendedProducts.map((product, index) => (
              <RecommendedCard key={`recommended-${index}-${product._id || product.name}`} product={product} navigate={navigate} prefetchRoute={prefetchRoute} formatCurrency={formatCurrency} />
            ))}
          </div>
        </section>

        {visibleStoreCards.length ? (
          <section className="mt-8">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-950">Best Selling Stores</h2>
                <p className="text-xs text-gray-500">Quick access to active stores with current listings.</p>
              </div>
              <button type="button" onClick={() => navigate("/all-products?sort=popular")} className="text-xs font-semibold text-orange-600">
                View all stores →
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {visibleStoreCards.map((store) => (
                <button
                  key={store.id}
                  type="button"
                  onClick={() => navigate(store.href)}
                  onMouseEnter={() => prefetchRoute(store.href)}
                  onFocus={() => prefetchRoute(store.href)}
                  className="group flex min-h-[3.5rem] w-full items-center gap-2 rounded-2xl border border-[#f0ece8]/80 bg-white p-2 text-left shadow-[0_4px_14px_rgba(23,36,58,0.045)] transition duration-200 hover:-translate-y-0.5 hover:border-orange-100 hover:shadow-[0_10px_24px_rgba(23,36,58,0.09)]"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#fff0e5] bg-[#fff8f2]">
                    {store.avatarUrl ? (
                      <Image src={store.avatarUrl} alt={store.name} width={36} height={36} className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-lg font-bold text-[#17243a]">{store.name.slice(0, 1)}</span>
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex min-w-0 items-center gap-1">
                      <span className="block truncate text-[12px] font-bold tracking-[-0.01em] text-[#17243a]">{store.name}</span>
                      {store.isVerified ? <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-[#fff0e5] text-[9px] font-bold text-[#f36a0a]" aria-label="Verified seller">✓</span> : null}
                    </span>
                    <span className="mt-0.5 flex min-w-0 items-center gap-1.5 truncate text-[10px] leading-none text-gray-500">
                      {store.rating > 0 ? <span className="shrink-0"><span className="text-[#f36a0a]">★</span> {store.rating.toFixed(1)}</span> : null}
                      <span className="truncate">{store.productCount} products{store.location ? ` · ${store.location}` : ""}</span>
                    </span>
                  </span>
                  <svg className="h-4 w-4 shrink-0 text-gray-300 transition group-hover:translate-x-0.5 group-hover:text-[#f36a0a]" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m9 5 7 7-7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
                </button>
              ))}
            </div>
            <div ref={storeLoadMoreRef} className="h-1 w-full" aria-hidden="true" />
          </section>
        ) : null}
      </div>
    </main>
    </>
  );
};

export default MegaStoreHome;
