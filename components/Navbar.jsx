"use client"

import React, { useEffect, useMemo, useRef, useState } from "react";
import { assets, BagIcon, BoxIcon, CartIcon, HomeIcon } from "@/assets/assets";
import Link from "next/link"
import { useAppContext } from "@/context/AppContext";
import Image from "next/image";
import { useClerk, UserButton, useUser, useAuth } from "@clerk/nextjs";
import { NavbarUserSkeleton } from "@/components/dashboard/DashboardSkeletons";
import { usePathname } from "next/navigation";
import { buildCategoryHref, homeCategoryValues, getCategoryMeta } from "@/lib/marketplaceCategories";
import CategoryLineIcon from "@/components/CategoryLineIcon";
import SearchPanel, { MobileSearchBody } from "@/components/SearchPanel";
import { getRecentSearches, addRecentSearch, removeRecentSearch, clearRecentSearches } from "@/lib/recentSearches";
import InstallWilwaButton from "@/components/InstallWilwaButton";

// Tolerates a single typo (one insertion, deletion, or substitution) so
// searches like "nkie" still find "nike".
const isWithinOneEdit = (a, b) => {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i += 1; j += 1; continue; }
    edits += 1;
    if (edits > 1) return false;
    if (a.length > b.length) i += 1;
    else if (b.length > a.length) j += 1;
    else { i += 1; j += 1; }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
};

// Ranking per marketplace convention: exact > prefix > word-boundary >
// substring > fuzzy (typo-tolerant). -1 means no match.
const getTextMatchScore = (rawText, query) => {
  const text = String(rawText || "").toLowerCase();
  if (!text) return -1;
  if (text === query) return 0;
  if (text.startsWith(query)) return 1;
  if (text.includes(` ${query}`)) return 2;
  if (text.includes(query)) return 3;
  if (query.length >= 4) {
    for (const token of text.split(/\s+/)) {
      if (isWithinOneEdit(token, query)) return 4;
    }
  }
  return -1;
};

const userButtonAppearance = {
  elements: {
    avatarBox: "h-9 w-9 rounded-full ring-1 ring-gray-200 shadow-sm overflow-hidden",
    userButtonTrigger: "focus:shadow-none",
  },
};

const formatBadgeCount = (count) => {
  if (count > 99) return "99+";
  return String(count);
};

const NotificationIcon = ({ className = "h-[21px] w-[21px] text-gray-900" }) => (
  <svg className={className} aria-hidden="true" viewBox="0 0 24 24" fill="none">
    <path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M12 3V2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
  </svg>
);

const HeartIcon = () => (
  <svg className="h-5 w-5" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
    <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" d="M20.8 4.6a5.4 5.4 0 0 0-7.6 0L12 5.8l-1.2-1.2a5.4 5.4 0 0 0-7.6 7.6L12 21l8.8-8.8a5.4 5.4 0 0 0 0-7.6Z" />
  </svg>
);

const UserLineIcon = ({ className = "h-5 w-5" }) => (
  <svg className={className} aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
    <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" d="M20 21a8 8 0 0 0-16 0m12-13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z" />
  </svg>
);

const MenuIcon = () => (
  <svg className="h-[22px] w-[22px]" aria-hidden="true" viewBox="0 0 24 24" fill="none">
    <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
  </svg>
);

const AccountMenuIcon = ({ type, className = "h-5 w-5" }) => {
  if (type === "cart") return <CartIcon className={className} />;
  const paths = {
    profile: "M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4Zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4Z",
    address: "M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z",
    payment: "M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2Zm0 14H4v-7h16v7Zm0-10H4V6h16v2Z",
    admin: "M12 1 3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4Zm-1 16-4-4 1.41-1.41L11 14.17l5.59-5.59L18 10l-7 7Z",
    seller: "M20 4H4v2l-2 7v2h2v5h16v-5h2v-2l-2-7V4Zm-2 14H6v-3h12v3Zm-14-5 1.43-5h11.14L18 13H4Z",
    vendor: "M20 4H4v16h16V4ZM9 8h6v2H9V8Zm0 4h6v2H9v-2Zm0 4h4v2H9v-2Z",
    orders: "M19 2H5c-1.1 0-2 .9-2 2v18l3-1.5L9 22l3-1.5 3 1.5 3-1.5 3 1.5V4c0-1.1-.9-2-2-2Zm-2 14H7v-2h10v2Zm0-4H7v-2h10v2Zm0-4H7V6h10v2Z",
    track: "M20 8h-3V4H3c-1.1 0-2 .9-2 2v11h2a4 4 0 0 0 8 0h4a4 4 0 0 0 8 0h2v-5l-5-4Zm-13 11a2 2 0 1 1 0-4 2 2 0 0 1 0 4Zm11-9h1.5l2.5 3H18v-3Zm-7 7H9a4 4 0 0 0-4-3.9V6h10v9.1A4 4 0 0 0 11 17Zm7 2a2 2 0 1 1 0-4 2 2 0 0 1 0 4Z",
    delivery: "M20 8h-3V4H3c-1.1 0-2 .9-2 2v11h2a4 4 0 0 0 8 0h4a4 4 0 0 0 8 0h2v-5l-5-4ZM7 19a2 2 0 1 1 0-4 2 2 0 0 1 0 4Zm11 0a2 2 0 1 1 0-4 2 2 0 0 1 0 4Zm-1-7V9h2l3 3h-5Z",
    returns: "M12.5 8c-2.65 0-5.05 1.09-6.77 2.83L2 7v10h10l-3.86-3.86A6.49 6.49 0 0 1 18.5 16h2A8.5 8.5 0 0 0 12.5 8Z",
    wishlist: "M12 21.35 10.55 20C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09A5.98 5.98 0 0 1 16.5 3C19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.51L12 21.35Z",
    help: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm1 17h-2v-2h2v2Zm2.07-7.75-.9.92C13.45 12.9 13 13.5 13 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26A2 2 0 1 0 10 9H8a4 4 0 1 1 7.07 2.25Z",
    chat: "M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2Zm-3 11H7v-2h10v2Zm0-4H7V7h10v2Z",
    bell: "M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2Zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4a1.5 1.5 0 0 0-3 0v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2Z",
    globe: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm6.92 9h-3.03a15.7 15.7 0 0 0-1.38-6.02A8.02 8.02 0 0 1 18.92 11ZM12 4c.97 1.4 1.7 4.05 1.88 7h-3.76c.18-2.95.91-5.6 1.88-7ZM9.49 4.98A15.7 15.7 0 0 0 8.11 11H5.08a8.02 8.02 0 0 1 4.41-6.02ZM5.08 13h3.03a15.7 15.7 0 0 0 1.38 6.02A8.02 8.02 0 0 1 5.08 13ZM12 20c-.97-1.4-1.7-4.05-1.88-7h3.76c-.18 2.95-.91 5.6-1.88 7Zm2.51-.98A15.7 15.7 0 0 0 15.89 13h3.03a8.02 8.02 0 0 1-4.41 6.02Z",
    settings: "M19.14 12.94c.04-.31.06-.62.06-.94s-.02-.63-.07-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.61-.22l-2.39.96a7.3 7.3 0 0 0-1.63-.94l-.36-2.54A.49.49 0 0 0 13.88 2h-3.76a.49.49 0 0 0-.49.42L9.27 4.96c-.59.23-1.13.55-1.63.94l-2.39-.96a.5.5 0 0 0-.61.22L2.72 8.48a.5.5 0 0 0 .12.64l2.03 1.58c-.05.31-.07.64-.07.96s.02.63.07.94l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32c.12.21.37.3.61.22l2.39-.96c.5.39 1.04.71 1.63.94l.36 2.54c.04.24.24.42.49.42h3.76c.25 0 .45-.18.49-.42l.36-2.54c.59-.23 1.13-.55 1.63-.94l2.39.96c.24.09.49-.01.61-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.02-1.58ZM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7Z",
    logout: "M10 17v-3H3v-4h7V7l5 5-5 5Zm9-13H11v2h8v12h-8v2h8c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2Z",
    account: "M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4Zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4Z",
    plus: "M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2Z",
  };

  return (
    <svg className={className} aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
      <path d={paths[type] || paths.profile} />
    </svg>
  );
};

const AccountMenuArrow = () => (
  <svg className="h-4 w-4 text-[#a6acb6] transition-transform group-hover:translate-x-0.5 group-hover:text-[#f36a0a]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="m9 5.5 6.5 6.5L9 18.5 7.5 17l5-5-5-5L9 5.5Z" />
  </svg>
);

const SearchIcon = ({ className = "h-5 w-5" }) => (
  <svg className={className} aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
    <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="m21 21-4.3-4.3m1.3-5.2a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0Z" />
  </svg>
);

// Animated placeholder overlay: shows "Search "<product name>"" where the
// name rotates and each new name rolls up + fades in (via .animate-search-hint,
// re-mounted by the `key`). Owns its own 2.6s ticker so the rotation only
// re-renders this tiny overlay, not the entire Navbar.
const AnimatedSearchHint = ({ visible, words = [], textSize = "text-[13px]" }) => {
  const [wordIndex, setWordIndex] = useState(0);

  useEffect(() => {
    if (words.length < 2) return undefined;

    const interval = window.setInterval(() => {
      setWordIndex((current) => (current + 1) % words.length);
    }, 2600);

    return () => window.clearInterval(interval);
  }, [words]);

  const word = words.length ? words[wordIndex % words.length] : "";
  if (!visible || !word) return null;
  return (
    <span className={`pointer-events-none absolute inset-0 flex items-center overflow-hidden whitespace-nowrap text-gray-400 ${textSize}`} aria-hidden="true">
      <span className="shrink-0">Search </span>
      <span key={word} className="animate-search-hint ml-1 inline-block min-w-0 truncate font-medium text-gray-500">&ldquo;{word}&rdquo;</span>
    </span>
  );
};

const ChevronDown = () => (
  <svg className="h-4 w-4" aria-hidden="true" viewBox="0 0 24 24" fill="none">
    <path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const ChevronRight = () => (
  <svg className="h-4 w-4" aria-hidden="true" viewBox="0 0 24 24" fill="none">
    <path d="m9 5 7 7-7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const UgandaFlag = ({ className = "h-6 w-6" }) => (
  <span className={`inline-flex shrink-0 overflow-hidden rounded-full border border-gray-200 bg-white shadow-sm ${className}`} aria-hidden="true">
    <span className="grid h-full w-full grid-rows-6">
      <span className="bg-black" />
      <span className="bg-[#fcd116]" />
      <span className="bg-[#d21034]" />
      <span className="bg-black" />
      <span className="bg-[#fcd116]" />
      <span className="bg-[#d21034]" />
    </span>
  </span>
);

const CategoryGlyph = ({ category, className = "h-5 w-5" }) => {
  const iconPaths = {
    Fashion: "M8 4 5 6.5 3 11l3 1.5V20h12v-7.5l3-1.5-2-4.5L16 4l-2 2h-4L8 4Z",
    "Beauty & Cosmetics": "M9 14.5 16.5 7a2.1 2.1 0 0 1 3 3L12 17.5 8 18.5l1-4ZM5 20h14M6 8h5M7 4h3v10H7V4Z",
    "Health & Personal Care": "M12 21s7-4.4 7-11a4 4 0 0 0-7-2.6A4 4 0 0 0 5 10c0 6.6 7 11 7 11ZM12 8v6M9 11h6",
    "Home & Living": "M4 11.5 12 5l8 6.5M6.5 10v9h11v-9M10 19v-5h4v5",
    "Phones & Tablets": "M8 3h8a1.3 1.3 0 0 1 1.3 1.3v15.4A1.3 1.3 0 0 1 16 21H8a1.3 1.3 0 0 1-1.3-1.3V4.3A1.3 1.3 0 0 1 8 3Zm3 15h2",
    "Computers & Electronics": "M5 6h14v9H5V6Zm-2 12h18M9 18l1-3m5 3-1-3",
    Audio: "M5 14v-2a7 7 0 0 1 14 0v2M5 14h3v5H5v-5Zm11 0h3v5h-3v-5Z",
    "Watches & Wearables": "M9 3h6l1 4a6 6 0 0 1 0 10l-1 4H9l-1-4A6 6 0 0 1 8 7l1-4Zm3 5v4l2.5 1.5",
    Accessories: "M8 7V5a2 2 0 0 1 4 0v2m4 0V5a2 2 0 0 1 4 0v2M7 7h14v6a5 5 0 0 1-5 5h-4a5 5 0 0 1-5-5V7ZM4 12h3",
    Appliances: "M7 4h10v16H7V4Zm2 3h6m-5 10h4m-5-6h6v4H9v-4Z",
    "Baby Products": "M8 10a4 4 0 0 1 8 0v2h1.5A2.5 2.5 0 0 1 20 14.5V19H4v-4.5A2.5 2.5 0 0 1 6.5 12H8v-2Zm2 7h.1M14 17h.1M10 9h4",
    "Office & Stationery": "M5 19l4-1 10-10-3-3L6 15l-1 4Zm10-13 3 3M5 5h6M5 9h3",
    "Sports & Outdoors": "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-18v18M4.5 8h15M4.5 16h15",
    Automotive: "M5 17h14l-1.2-5.2A3 3 0 0 0 14.9 9H9.1a3 3 0 0 0-2.9 2.8L5 17Zm2 0v2m10-2v2M7.5 13h9",
    "Books & Learning": "M5 5.5A2.5 2.5 0 0 1 7.5 3H20v16H7.5A2.5 2.5 0 0 0 5 21V5.5Zm0 0A2.5 2.5 0 0 0 7.5 8H20",
    "Construction & Tools": "m14 6 4 4M4 20l8.5-8.5m2-6.5 4.5 4.5-3 3-4.5-4.5 3-3ZM5 7l4 4",
  };

  return (
    <svg className={className} aria-hidden="true" viewBox="0 0 24 24" fill="none">
      <path d={iconPaths[category] || iconPaths.Accessories} stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

const getCategoryChildren = (category) => ([
  ["Top deals", `${buildCategoryHref(category)}&filter=flash`],
  ["New arrivals", `${buildCategoryHref(category)}&sort=newest`],
  ["Best sellers", `${buildCategoryHref(category)}&sort=popular`],
]);

// Category thumb inside the desktop hover dropdown: the admin-uploaded
// product PNG when one exists (same image as the homepage rail), line icon
// only as a fallback.
const DropdownCategoryThumb = ({ category, imageUrl, boxClassName, iconClassName }) => (
  <span className={`flex shrink-0 items-center justify-center overflow-hidden rounded-md ${boxClassName}`}>
    {imageUrl ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={imageUrl} alt="" className="h-full w-full object-contain p-0.5" loading="lazy" />
    ) : (
      <CategoryLineIcon category={category} className={iconClassName} />
    )}
  </span>
);

const CategoryDropdown = ({ categories, activeCategory, setActiveCategory, goTo, imagesByName, className = "" }) => {
  const selectedCategory = activeCategory || categories[0];
  const selectedMeta = getCategoryMeta(selectedCategory);
  const getCategoryImage = (category) => imagesByName?.get(String(category || "").trim().toLocaleLowerCase()) || "";

  return (
    <div className={`grid overflow-hidden rounded-xl border border-gray-100 bg-white text-sm font-medium shadow-[0_20px_50px_rgba(15,23,42,0.14)] ${className}`}>
      <div className="max-h-[24rem] overflow-y-auto border-r border-gray-100 p-1.5">
        {categories.map((category) => {
          const meta = getCategoryMeta(category);
          const isActive = selectedCategory === category;

          return (
            <button
              key={category}
              type="button"
              onMouseEnter={() => setActiveCategory(category)}
              onFocus={() => setActiveCategory(category)}
              onClick={() => goTo(buildCategoryHref(category))}
              className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition ${isActive ? "bg-orange-50 text-orange-700" : "text-gray-700 hover:bg-orange-50 hover:text-orange-600"}`}
            >
              <DropdownCategoryThumb
                category={category}
                imageUrl={getCategoryImage(category)}
                boxClassName="h-7 w-7 bg-gray-50 text-orange-600"
                iconClassName="h-3.5 w-3.5"
              />
              <span className="min-w-0 flex-1 truncate text-[12px]">{meta.label}</span>
              <span className="shrink-0 text-gray-300"><ChevronRight /></span>
            </button>
          );
        })}
      </div>
      <div className="min-w-0 p-2.5">
        <div className="mb-1.5 flex items-center gap-2.5 rounded-lg bg-gray-50 px-2.5 py-2.5">
          <DropdownCategoryThumb
            category={selectedCategory}
            imageUrl={getCategoryImage(selectedCategory)}
            boxClassName="h-9 w-9 bg-white text-orange-600 shadow-sm"
            iconClassName="h-4 w-4"
          />
          <div className="min-w-0">
            <p className="truncate text-[12.5px] font-bold text-gray-950">{selectedMeta.label}</p>
            <p className="line-clamp-2 text-[11px] font-normal leading-4 text-gray-500">{selectedMeta.description}</p>
          </div>
        </div>
        <div className="grid gap-0.5">
          {getCategoryChildren(selectedCategory).map(([label, href]) => (
            <button
              key={label}
              type="button"
              onClick={() => goTo(href)}
              className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[12px] text-gray-700 transition hover:bg-orange-50 hover:text-orange-600"
            >
              {label}
              <span className="shrink-0 text-gray-300"><ChevronRight /></span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

const StoreLogo = ({ hasScrolled = false }) => (
  <Image className="h-auto w-28 md:w-32" src={hasScrolled ? "/icons/logo-aginst-orange.png" : assets.logo} alt="Wilwa" priority width={128} height={48} />
);

const MobileStoreMark = ({ hasScrolled = false }) => (
  <span className="relative block h-10 w-[min(36vw,9rem)] shrink-0">
    <Image className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-[400ms] ease-out ${hasScrolled ? "opacity-0" : "opacity-100"}`} src={assets.logo} alt="Wilwa" priority width={144} height={48} />
    <Image className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-[400ms] ease-out ${hasScrolled ? "opacity-100" : "opacity-0"}`} src="/icons/logo-aginst-orange.png" alt="" aria-hidden="true" priority width={144} height={48} />
  </span>
);

const DockIcon = ({ type, className = "h-6 w-6" }) => {
  if (type === "cart") return <CartIcon className={className} />;
  const paths = {
    home: "m4 12 8-8 8 8M6 10.5V20h4v-4h4v4h4v-9.5",
    categories: "M4 4h6v6H4V4Zm10 0h6v6h-6V4ZM4 14h6v6H4v-6Zm10 0h6v6h-6v-6Z",
    orders: "M6 8h12l-1 13H7L6 8Zm3 0a3 3 0 0 1 6 0",
    account: "M20 21a8 8 0 0 0-16 0m12-13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  };

  return (
    <svg className={className} aria-hidden="true" viewBox="0 0 24 24" fill="none">
      <path d={paths[type]} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

const NavAction = ({ children, label, onClick, badge }) => (
  <button
    type="button"
    onClick={onClick}
    className="relative flex min-w-[4.25rem] flex-col items-center gap-1 text-xs font-medium text-gray-900 transition hover:text-orange-600"
  >
    <span className="relative">
      {children}
      {badge > 0 && (
        <span className="absolute -right-2.5 -top-2.5 inline-flex min-w-[1.1rem] items-center justify-center rounded-full bg-orange-600 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
          {formatBadgeCount(badge)}
        </span>
      )}
    </span>
    {label}
  </button>
);

const NotificationPopover = ({ unreadCount, notifications, onNavigate, onMarkAllRead }) => {
  const [open, setOpen] = useState(false);
  const closeTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const handleOpen = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setOpen(true);
  };

  const handleClose = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = setTimeout(() => {
      setOpen(false);
      closeTimerRef.current = null;
    }, 120);
  };

  return (
    <div className="relative" onMouseEnter={handleOpen} onMouseLeave={handleClose}>
      <NavAction label="Alerts" onClick={() => onNavigate('/inbox')} badge={unreadCount}>
        <NotificationIcon />
      </NavAction>

      {open ? (
        <div className="absolute right-0 top-[4.05rem] z-50 w-[21rem] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-[0_18px_45px_rgba(15,23,42,0.15)]">
          <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
            <div>
              <p className="text-[14px] font-semibold text-gray-950">Notifications</p>
              <p className="text-[11px] text-gray-500">{unreadCount > 0 ? `${unreadCount} unread updates` : "You're all caught up"}</p>
            </div>
            <button type="button" onClick={() => onNavigate('/inbox')} className="text-[11px] font-semibold text-blue-600 hover:text-blue-700">
              View all
            </button>
          </div>

          <div className="max-h-[18rem] overflow-y-auto">
            {notifications.length ? notifications.map((notification) => (
              <button
                key={notification._id}
                type="button"
                onClick={() => onNavigate('/inbox')}
                className="flex w-full items-start gap-3 border-b border-gray-100 px-4 py-3 text-left transition hover:bg-gray-50"
              >
                <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${notification.read ? "bg-gray-300" : "bg-blue-500"}`} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium text-gray-950">{notification.title}</span>
                  <span className="mt-0.5 line-clamp-1 text-[11px] text-gray-500">{notification.message}</span>
                </span>
                <span className="shrink-0 text-[11px] text-gray-400">
                  {notification.date ? new Date(notification.date).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : ""}
                </span>
              </button>
            )) : (
              <div className="px-4 py-8 text-center text-[12px] text-gray-500">No notifications yet.</div>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-gray-100 px-4 py-3">
            <button type="button" onClick={onMarkAllRead} className="text-[11px] font-semibold text-gray-700 hover:text-gray-950">
              Mark all as read
            </button>
            <button type="button" onClick={() => onNavigate('/inbox')} className="text-[11px] font-semibold text-blue-600 hover:text-blue-700">
              Open inbox
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
};

const AccountMenuSection = ({ title, items, onNavigate }) => (
  <section className="overflow-hidden rounded-[1.35rem] bg-white shadow-[0_8px_24px_rgba(23,36,58,0.055)]">
    <h2 className="flex items-center gap-2 px-3.5 pb-1 pt-3 text-[10px] font-bold uppercase tracking-[0.12em] text-[#8991a0]">
      <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-br from-[#ff8a36] to-[#f36a0a]" aria-hidden="true" />{title}
    </h2>
    <div className="divide-y divide-[#f4f1ee]">
      {items.map((item) => (
        <button
          key={item.label}
          type="button"
          onClick={() => onNavigate(item.href)}
          className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left transition-colors hover:bg-[#fffaf6] active:bg-[#fff4eb]"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#fff3e9] to-[#ffe5d1] text-[#ed650a] shadow-[0_3px_8px_rgba(200,91,24,0.09)]">
            <AccountMenuIcon type={item.icon} className="h-[17px] w-[17px]" />
          </span>
          <span className="min-w-0 flex-1 text-[13px] font-semibold text-[#17243a]">{item.label}</span>
          {item.badge ? (
            <span className="rounded-md bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-orange-600">{item.badge}</span>
          ) : null}
          <AccountMenuArrow />
        </button>
      ))}
    </div>
  </section>
);

const MobilePageHeader = ({ title, showSearch, onSearch, variant = "default", hasScrolled = false }) => {
  const isStore = variant === "store";
  const isDirectory = variant === "directory";
  const isCompact = variant === "compact";
  const isInverted = hasScrolled && !isDirectory && !isCompact;
  const stateColors = isDirectory
    ? "border-gray-100 bg-white"
    : isCompact
      ? "border-[#f0ece8] bg-white shadow-[0_3px_12px_rgba(23,36,58,0.035)]"
    : hasScrolled
      ? "border-orange-700/30 bg-[#f36a0a] text-white shadow-[0_5px_18px_rgba(136,55,0,0.16)]"
      : isStore
      ? "border-transparent bg-[radial-gradient(ellipse_at_100%_0%,rgba(255,122,26,0.14),transparent_40%),#fffdfb]"
      : "border-gray-100 bg-white";

  return (
    <div className={`sticky top-0 z-40 border-b md:hidden ${stateColors} ${isDirectory ? "h-14 px-4" : isCompact ? "h-12 px-3" : isStore ? "px-5 pb-4 pt-[max(1.5rem,env(safe-area-inset-top))]" : "px-3 pb-1.5 pt-2.5"}`}>
      <div className={`grid items-center ${isDirectory || isCompact ? "h-full grid-cols-[2.5rem_minmax(0,1fr)_2.5rem]" : isStore ? "grid-cols-[2.5rem_minmax(0,1fr)_2.5rem] gap-3" : "grid-cols-[1.75rem_minmax(0,1fr)_1.75rem] gap-2"}`}>
        <button type="button" onClick={() => window.history.back()} aria-label="Go back" className={`flex items-center justify-center rounded-full ${isCompact ? "h-8 w-8 bg-[#fff0e5] text-[#17243a]" : `${isInverted ? "text-white" : "text-[#111b3a]"} ${isDirectory || isStore ? "h-10 w-10" : "h-7 w-7"}`} `}>
          <svg className={isDirectory ? "h-6 w-6" : "h-[18px] w-[18px]"} viewBox="0 0 24 24" fill="none"><path d="M15 5 8 12l7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        <h1 className={`truncate text-center font-bold ${isInverted ? "text-white" : "text-[#111b3a]"} ${isDirectory ? "text-[19px] tracking-[-0.025em]" : isStore ? "text-[21px] tracking-tight" : isCompact ? "text-[16px] tracking-tight" : "text-[13px]"}`}>{title}</h1>
        {showSearch ? (
          <button type="button" onClick={onSearch} aria-label="Open search" className={`flex items-center justify-center rounded-full ${isCompact ? "h-8 w-8 bg-[#fff0e5] text-[#17243a]" : `${isInverted ? "text-white" : "text-[#111b3a]"} ${isDirectory || isStore ? "h-10 w-10" : "h-7 w-7"}`} `}>
            <span className={isStore ? "scale-110" : ""}><SearchIcon className={isDirectory ? "h-6 w-6" : undefined} /></span>
          </button>
        ) : <span aria-hidden="true" />}
      </div>
    </div>
  );
};

const Navbar = ({ hideMobileHeader = false, mobilePageTitle = "", showMobilePageSearch = true, mobilePageHeaderVariant = "default" }) => {
  const appContext = useAppContext();
  if (!appContext) {
    return null;
  }

  const {
    isSeller,
    isAdmin,
    isRider,
    navigate,
    resolvedRole,
    setIsRouteLoading,
    getCartCount,
    unreadNotificationsCount,
    recentNotifications,
    markAllNotificationsAsRead,
    products,
    formatCurrency,
    cartIconRef,
    cartBumpTick,
    brands,
    customTopCategories,
  } = appContext;
  const headerRef = useRef(null);
  const { user, isLoaded: isUserLoaded } = useUser();
  const { isLoaded: isAuthLoaded } = useAuth();
  const { openSignIn, openUserProfile, signOut } = useClerk();
  const pathname = usePathname();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [hasScrolled, setHasScrolled] = useState(false);
  const [isDesktopViewport, setIsDesktopViewport] = useState(null);
  const [openDropdown, setOpenDropdown] = useState(null);
  const [activeCategory, setActiveCategory] = useState(homeCategoryValues[0]);
  const [isMobileAccountOpen, setIsMobileAccountOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const clerkReady = isUserLoaded && isAuthLoaded;
  const cartCount = getCartCount();
  const isAuthenticated = Boolean(user);
  const userRole = resolvedRole || user?.publicMetadata?.role;
  const showAdmin = isAdmin || userRole === 'admin';
  const showRider = isRider || userRole === 'rider';
  const showSeller = isSeller || userRole === 'seller' || userRole === 'admin';

  // Smart search placeholder. Cycles through real product names instead of
  // static text, so the search bar hints at what's actually in the catalog.
  const searchPlaceholderNames = useMemo(() => {
    const names = products.map((product) => product?.name).filter(Boolean);
    return [...new Set(names)].slice(0, 15);
  }, [products]);
  const hasPlaceholderWords = searchPlaceholderNames.length > 0;

  // Predictive results while typing, grouped and ranked like a real
  // marketplace search (exact > prefix > keyword > fuzzy typo-match), with
  // matching brands, categories, and seller stores alongside products.
  const predictiveMatches = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return { products: [], brands: [], categories: [], stores: [] };

    const scoredProducts = [];
    for (const product of products) {
      const score = getTextMatchScore(product?.name, query);
      if (score >= 0) scoredProducts.push({ product, score });
    }
    const productMatches = scoredProducts
      .sort((a, b) => a.score - b.score)
      .slice(0, 5)
      .map((entry) => entry.product);

    const brandMatches = (brands || [])
      .map((brand) => ({ brand, score: getTextMatchScore(brand?.name, query) }))
      .filter((entry) => entry.score >= 0)
      .sort((a, b) => a.score - b.score)
      .slice(0, 3)
      .map((entry) => entry.brand);

    // Admin-added top-level categories can share names with the static
    // defaults (e.g. a "Fashion" record created just to hold an uploaded
    // icon). De-duplicate case-insensitively so search never lists a
    // category twice (also keeps React keys unique).
    const seenCategoryValues = new Set();
    const categoryOptions = [
      ...homeCategoryValues.map((value) => ({ value, label: getCategoryMeta(value).label })),
      ...(customTopCategories || []).map((category) => ({ value: category.name, label: category.name })),
    ].filter((category) => {
      const dedupeKey = String(category.value || "").toLowerCase();
      if (!dedupeKey || seenCategoryValues.has(dedupeKey)) return false;
      seenCategoryValues.add(dedupeKey);
      return true;
    });
    const imageByCategoryName = new Map(
      (customTopCategories || []).map((category) => [String(category.name || "").trim().toLocaleLowerCase(), category.imageUrl || ""])
    );
    const categoryMatches = categoryOptions
      .map((category) => ({ category, score: getTextMatchScore(category.label, query) }))
      .filter((entry) => entry.score >= 0)
      .sort((a, b) => a.score - b.score)
      .slice(0, 3)
      .map((entry) => ({ ...entry.category, imageUrl: imageByCategoryName.get(String(entry.category.value || "").trim().toLocaleLowerCase()) || "" }));

    const storesByName = new Map();
    for (const product of products) {
      const storeName = product?.sellerProfile?.name;
      const sellerId = product?.userId;
      if (!storeName || !sellerId || storesByName.has(storeName)) continue;
      storesByName.set(storeName, { id: String(sellerId), name: storeName, avatarUrl: product?.sellerProfile?.avatarUrl || "" });
    }
    const storeMatches = [...storesByName.values()]
      .map((store) => ({ store, score: getTextMatchScore(store.name, query) }))
      .filter((entry) => entry.score >= 0)
      .sort((a, b) => a.score - b.score)
      .slice(0, 2)
      .map((entry) => entry.store);

    return { products: productMatches, brands: brandMatches, categories: categoryMatches, stores: storeMatches };
  }, [products, brands, customTopCategories, searchQuery]);

  // Empty-state recommendations for the desktop panel's Top Suggestions
  // column: proven sellers first.
  const recommendedProducts = useMemo(
    () => [...products].sort((a, b) => (Number(b?.soldCount) || 0) - (Number(a?.soldCount) || 0)).slice(0, 5),
    [products]
  );

  // Trending searches derived from the real catalog (top categories + top
  // brands by listing count), never hardcoded, so it can't drift from what
  // actually exists in the store.
  const trendingSearchTerms = useMemo(() => {
    const categoryCounts = new Map();
    products.forEach((product) => {
      const category = product?.category;
      if (!category) return;
      categoryCounts.set(category, (categoryCounts.get(category) || 0) + 1);
    });
    const topCategories = [...categoryCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([value]) => getCategoryMeta(value).label);
    const topBrands = (brands || []).slice(0, 3).map((brand) => brand.name).filter(Boolean);
    return [...new Set([...topCategories, ...topBrands])].slice(0, 6);
  }, [products, brands]);

  // Admin-uploaded category PNGs by category name (same images the homepage
  // rail uses). Shared by the search panel and the hover category dropdowns.
  const categoryImagesByName = useMemo(
    () => new Map((customTopCategories || []).map((category) => [String(category.name || "").trim().toLocaleLowerCase(), category.imageUrl || ""])),
    [customTopCategories]
  );

  // Popular category tiles show the admin-uploaded PNG whenever one exists;
  // the line icon is only a fallback.
  const popularCategoryTiles = useMemo(
    () => homeCategoryValues.slice(0, 8).map((value) => ({
      value,
      label: getCategoryMeta(value).label,
      imageUrl: categoryImagesByName.get(String(value || "").trim().toLocaleLowerCase()) || "",
    })),
    [categoryImagesByName]
  );

  const featuredBrandTiles = useMemo(() => (brands || []).slice(0, 6), [brands]);

  const [recentSearches, setRecentSearches] = useState([]);
  const [isMobileSearchActive, setIsMobileSearchActive] = useState(false);
  const [isNavHidden, setIsNavHidden] = useState(false);
  const lastScrollYRef = useRef(0);
  useEffect(() => {
    setRecentSearches(getRecentSearches());
  }, []);

  const recordSearchTerm = (term) => {
    if (!term?.trim()) return;
    setRecentSearches(addRecentSearch(term));
  };

  const closeSearchPanel = () => {
    setSearchFocused(false);
    setIsMobileSearchActive(false);
    if (typeof document !== 'undefined') document.activeElement?.blur?.();
  };

  const pickSuggestedProduct = (product) => {
    setSearchQuery('');
    closeSearchPanel();
    navigate(`/product/${product._id}`);
  };

  const submitSearchQuery = () => {
    if (!searchQuery.trim()) return;
    recordSearchTerm(searchQuery);
    navigate(`/all-products?search=${encodeURIComponent(searchQuery)}`);
    setSearchQuery('');
    closeSearchPanel();
  };

  const pickSearchTerm = (term) => {
    recordSearchTerm(term);
    navigate(`/all-products?search=${encodeURIComponent(term)}`);
    setSearchQuery('');
    closeSearchPanel();
  };

  const removeSearchTerm = (term) => setRecentSearches(removeRecentSearch(term));
  const clearSearchTerms = () => setRecentSearches(clearRecentSearches());

  const pickSearchCategory = (categoryValue) => {
    setSearchQuery('');
    closeSearchPanel();
    navigate(buildCategoryHref(categoryValue));
  };

  const pickSearchBrand = (brand) => {
    setSearchQuery('');
    closeSearchPanel();
    navigate(`/all-products?brand=${encodeURIComponent(brand.name)}`);
  };

  const pickSearchStore = (store) => {
    setSearchQuery('');
    closeSearchPanel();
    navigate(`/store/${encodeURIComponent(store.id)}`);
  };

  const goToAllCategories = () => {
    setSearchQuery('');
    closeSearchPanel();
    navigate('/categories');
  };

  // Shared prop bundle for the desktop mega panel + mobile overlay body.
  const searchPanelProps = {
    query: searchQuery,
    recentSearches,
    trendingTerms: trendingSearchTerms,
    popularCategories: popularCategoryTiles,
    featuredBrands: featuredBrandTiles,
    recommendedProducts,
    productMatches: predictiveMatches.products,
    brandMatches: predictiveMatches.brands,
    categoryMatches: predictiveMatches.categories,
    storeMatches: predictiveMatches.stores,
    onPickTerm: pickSearchTerm,
    onRemoveRecent: removeSearchTerm,
    onClearRecent: clearSearchTerms,
    onPickProduct: pickSuggestedProduct,
    onPickBrand: pickSearchBrand,
    onPickCategory: pickSearchCategory,
    onPickStore: pickSearchStore,
    onViewAllCategories: goToAllCategories,
    onSubmit: submitSearchQuery,
    formatCurrency,
  };
  const showSearchHint = !searchQuery && !searchFocused && hasPlaceholderWords;
  // Static fallback placeholder kept on the input for accessibility; the
  // animated overlay covers it when visible.
  const searchInputPlaceholder = showSearchHint ? "" : "Search for products, brands...";

  const handleSearch = (e) => {
    e.preventDefault();
    closeDropdown();
    if (searchQuery.trim()) {
      recordSearchTerm(searchQuery);
      navigate(`/all-products?search=${encodeURIComponent(searchQuery)}`);
      setSearchQuery('');
      closeSearchPanel();
    }
  };

  const openNearbySearch = () => {
    closeSearchPanel();
    navigate('/all-products?nearMe=1');
  };

  const closeDropdown = () => setOpenDropdown(null);

  const toggleDropdown = (name) => {
    setOpenDropdown((current) => current === name ? null : name);
  };

  const goTo = (href) => {
    closeDropdown();
    setIsMobileAccountOpen(false);
    setIsMobileMenuOpen(false);
    navigate(href);
  };

  const requireAuthNavigation = (href) => {
    if (!isAuthenticated) {
      navigate(`/sign-in?redirect_url=${encodeURIComponent(href)}`);
      return;
    }

    goTo(href);
  };

  const openMobileAccount = () => {
    if (!user) {
      openSignIn();
      return;
    }

    closeDropdown();
    setIsMobileMenuOpen(false);
    setIsMobileAccountOpen(true);
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    setSearchQuery(params.get('search') || '');
    setIsMobileAccountOpen(false);
    setIsMobileSearchActive(false);
  }, [pathname]);

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;

    document.body.style.overflow = (isMobileAccountOpen || isMobileSearchActive || isMobileMenuOpen) ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobileAccountOpen, isMobileMenuOpen, isMobileSearchActive]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    let ticking = false;
    const shouldPinNav = () => Boolean(openDropdown || searchFocused || isMobileAccountOpen || isMobileSearchActive || isMobileMenuOpen);
    const syncNavVisibility = () => {
      const currentY = Math.max(0, window.scrollY || 0);
      const delta = currentY - lastScrollYRef.current;
      setHasScrolled(currentY > 24);

      if (shouldPinNav() || currentY < 80) {
        setIsNavHidden(false);
      } else if (Math.abs(delta) > 8) {
        setIsNavHidden(delta > 0 && currentY > 150);
      }

      lastScrollYRef.current = currentY;
      ticking = false;
    };

    const handleScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(syncNavVisibility);
      }
    };

    syncNavVisibility();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isMobileAccountOpen, isMobileMenuOpen, isMobileSearchActive, openDropdown, searchFocused]);

  // Publishes the sticky header's real height as --app-header-h so pages that
  // pin their own bars beneath it (the legal center's tab rail, for one) can
  // offset off a live measurement instead of a magic number that silently
  // breaks every time the navbar's padding changes.
  useEffect(() => {
    const node = headerRef.current;
    if (!node || typeof ResizeObserver === 'undefined') return undefined;

    const publishHeight = () => {
      const height = node.getBoundingClientRect().height;
      if (height > 0) {
        document.documentElement.style.setProperty('--app-header-h', `${Math.round(height)}px`);
      }
    };

    publishHeight();
    const observer = new ResizeObserver(publishHeight);
    observer.observe(node);

    return () => observer.disconnect();
  }, [hideMobileHeader]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const mediaQuery = window.matchMedia('(min-width: 768px)');
    const syncViewport = (event) => setIsDesktopViewport(event.matches);
    setIsDesktopViewport(mediaQuery.matches);

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', syncViewport);
      return () => mediaQuery.removeEventListener('change', syncViewport);
    }

    mediaQuery.addListener(syncViewport);
    return () => mediaQuery.removeListener(syncViewport);
  }, []);

  const beginLinkNavigation = (href) => {
    if (href !== pathname) setIsRouteLoading(true);
  };

  const isDockActive = (item) => {
    if (item.key === "home") return pathname === "/";
    if (item.key === "categories") return pathname === "/categories";
    if (item.key === "cart") return pathname === "/cart";
    if (item.key === "orders") return pathname === "/my-orders";
    return false;
  };

  const renderUserButton = ({ showName = false, includeMobileLinks = false, badgeClassName }) => (
    <div className="relative inline-flex items-center justify-center pr-1 pt-1">
      {unreadNotificationsCount > 0 && (
        <span className={badgeClassName}>
          {formatBadgeCount(unreadNotificationsCount)}
        </span>
      )}
      <UserButton showName={showName} userProfileMode="modal" appearance={userButtonAppearance}>
        <UserButton.MenuItems>
          {includeMobileLinks ? <UserButton.Link label="Home" labelIcon={<HomeIcon />} href="/" /> : null}
          {includeMobileLinks ? <UserButton.Link label="Products" labelIcon={<BoxIcon />} href="/all-products" /> : null}
          <UserButton.Link label="Cart" labelIcon={<CartIcon />} href="/cart" />
          <UserButton.Link label="My Orders" labelIcon={<BagIcon />} href="/my-orders" />
          <UserButton.Link label="Inbox" labelIcon={<NotificationIcon />} href="/inbox" />
        </UserButton.MenuItems>
      </UserButton>
    </div>
  );

  const accountSections = [
    {
      title: "Account & Management",
      items: [
        { label: "My Profile", href: "profile", icon: "profile" },
        { label: "Address Book", href: "/address-book", icon: "address" },
        { label: "My Payment Methods", href: "/payment-methods", icon: "payment" },
        showAdmin ? { label: "Admin Dashboard", href: "/admin", icon: "admin", badge: "Admin" } : null,
        showSeller ? { label: "Seller Dashboard", href: "/seller", icon: "seller", badge: "Seller" } : null,
        showSeller && process.env.NEXT_PUBLIC_SECOND_HAND_ENABLED === "true" ? { label: "Buyer Requests", href: "/seller/buyer-requests", icon: "orders" } : null,
        showRider ? { label: "Delivery Dashboard", href: "/dashboard/rider", icon: "delivery", badge: "Rider" } : null,
      ].filter(Boolean),
    },
    {
      title: "Orders & Services",
      items: [
        { label: "My Orders", href: "/my-orders", icon: "orders" },
        ...(process.env.NEXT_PUBLIC_SECOND_HAND_ENABLED === "true" ? [{ label: "My Purchase Requests", href: "/account/purchase-requests", icon: "orders" }] : []),
        { label: "Track Order", href: "/track-order", icon: "track" },
        // Riders get their own dashboard here; for everyone else this pointed
        // at /my-orders and was a straight duplicate of the row above it.
        showRider ? { label: "Deliveries", href: "/dashboard/rider", icon: "delivery" } : null,
        { label: "Returns & Refunds", href: "/legal#terms", icon: "returns" },
        { label: "Wishlist", href: "/wishlist", icon: "wishlist" },
      ].filter(Boolean),
    },
    {
      title: "Support & More",
      items: [
        ...(process.env.NEXT_PUBLIC_SECOND_HAND_ENABLED === "true" ? [{ label: "Second-Hand", href: "/second-hand", icon: "shopping" }] : []),
        { label: "Help Center", href: "/help", icon: "help" },
        { label: "Become a Vendor", href: "/become-a-vendor", icon: "seller" },
        { label: "Chat with Us", href: "/inbox?tab=support", icon: "chat" },
        { label: "Notifications", href: "/inbox", icon: "bell" },
        // "Language & Currency" lived here but pointed at /about. The app has
        // no i18n and prices are UGX-only, so a switcher would be a control
        // that changes nothing. Re-add it when there is a second locale.
        { label: "Shopping Help", href: "/help/shopping", icon: "help" },
      ],
    },
  ];

  const handleAccountNavigate = (href) => {
    if (href === "profile") {
      setIsMobileAccountOpen(false);
      openUserProfile?.();
      return;
    }

    goTo(href);
  };

  const handleMobileLogout = async () => {
    setIsMobileAccountOpen(false);
    // Let Clerk own the redirect: it navigates to "/" only after the session
    // is actually torn down, so the app never briefly renders the signed-in
    // UI on the next page. The old code called navigate('/') immediately after
    // signOut(), before Clerk's `user` had flipped to null, which is why the
    // account state used to linger until a manual refresh.
    try {
      await signOut?.({ redirectUrl: '/' });
    } catch {
      // If Clerk's redirect is unavailable for any reason, fall back to a hard
      // navigation so the user is never stranded in a half-logged-out state.
      if (typeof window !== 'undefined') {
        window.location.assign('/');
      }
    }
  };

  return (
    <>
      {isMobileAccountOpen && user ? (
        <div className="fixed inset-x-0 top-0 bottom-[var(--app-dock-h)] z-[47] overflow-y-auto bg-[#fffaf6] md:hidden">
          <div className="sticky top-0 z-10 bg-white px-3.5 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))] shadow-[0_5px_18px_rgba(23,36,58,0.045)]">
            <div className="flex items-center justify-between">
              <button type="button" onClick={() => setIsMobileAccountOpen(false)} aria-label="Close account menu" className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f7f4f1] text-[#17243a] transition hover:bg-[#fff0e5] hover:text-[#e85c08]">
                <svg className="h-5 w-5" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2Z" />
                </svg>
              </button>
              <h1 className="text-[15px] font-bold tracking-tight text-[#17243a]">My Account</h1>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => handleAccountNavigate("/inbox")} aria-label="Notifications" className="relative flex h-9 w-9 items-center justify-center rounded-full bg-[#fff0e5] text-[#e85c08] transition hover:bg-[#ffe4d0]">
                  <AccountMenuIcon type="bell" className="h-[18px] w-[18px]" />
                  {unreadNotificationsCount > 0 ? (
                    <span className="absolute -right-0.5 -top-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#e9232e] px-1 text-[10px] font-extrabold leading-none text-white shadow-sm ring-2 ring-white">
                      {formatBadgeCount(unreadNotificationsCount)}
                    </span>
                  ) : null}
                </button>
                <button type="button" onClick={() => openUserProfile?.()} aria-label="Account settings" className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f3f4f6] text-[#17243a] transition hover:bg-[#fff0e5] hover:text-[#e85c08]">
                  <AccountMenuIcon type="settings" className="h-[18px] w-[18px]" />
                </button>
              </div>
            </div>
          </div>

          <div className="mx-auto max-w-xl px-3.5 pb-5 pt-3">
            <section className="relative isolate flex items-center gap-3 overflow-hidden rounded-[1.4rem] bg-gradient-to-br from-white via-white to-[#fff0e5] p-3 shadow-[0_10px_26px_rgba(206,99,27,0.10)]">
              <span aria-hidden="true" className="pointer-events-none absolute -right-7 -top-8 -z-10 h-24 w-24 rounded-full bg-[#ffbd8a]/25 blur-2xl" />
              <Image
                src={user.imageUrl || assets.user_icon}
                alt={user.fullName || "Account avatar"}
                width={60}
                height={60}
                className="h-12 w-12 rounded-full object-cover shadow-[0_0_0_3px_white,0_0_0_5px_#ffd7bd]"
              />
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-sm font-bold text-[#17243a]">{user.fullName || user.username || "Wilwa shopper"}</h2>
                <p className="mt-0.5 truncate text-[11px] font-medium text-[#737d8e]">{user.primaryEmailAddress?.emailAddress || "No email added"}</p>
                <p className="mt-1 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#737d8e]"><UgandaFlag className="h-3.5 w-3.5" />Uganda, UGX</p>
              </div>
              <button type="button" onClick={() => openUserProfile?.()} className="shrink-0 rounded-full bg-gradient-to-r from-[#ff7a1a] to-[#f36a0a] px-3 py-2 text-[10px] font-bold text-white shadow-[0_4px_12px_rgba(243,106,10,0.24)] transition hover:brightness-105 active:scale-95">
                View Profile
              </button>
            </section>

            <div className="mt-3 space-y-3">
              {accountSections.map((section) => (
                <AccountMenuSection key={section.title} title={section.title} items={section.items} onNavigate={handleAccountNavigate} />
              ))}

              <button
                type="button"
                onClick={() => void handleMobileLogout()}
                className="flex w-full items-center justify-between rounded-2xl bg-white px-3.5 py-3 text-left text-rose-700 shadow-[0_6px_18px_rgba(23,36,58,0.05)] transition hover:bg-rose-50"
              >
                <span className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                    <AccountMenuIcon type="logout" className="h-5 w-5" />
                  </span>
                  <span className="text-[13px] font-semibold text-rose-700">Logout</span>
                </span>
                <AccountMenuArrow />
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {isMobileSearchActive ? (
        <div className="fixed inset-0 z-[45] flex flex-col bg-[#fffdfb] md:hidden">
          <form onSubmit={handleSearch} className="flex shrink-0 items-center gap-2.5 border-b border-orange-50 bg-[#fffaf5] px-3 py-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
            <div className="flex h-12 min-w-0 flex-1 items-center rounded-full border border-white bg-white px-4 shadow-[0_5px_18px_rgba(31,41,55,0.07)]">
              <span className="shrink-0 text-gray-400"><SearchIcon /></span>
              <div className="relative min-w-0 flex-1 px-2">
                <AnimatedSearchHint visible={!searchQuery && hasPlaceholderWords} words={searchPlaceholderNames} textSize="text-xs" />
                <input
                  autoFocus
                  type="text"
                  enterKeyHint="search"
                  placeholder={hasPlaceholderWords ? "" : "Search for products, brands..."}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="min-w-0 w-full py-2 text-base outline-none placeholder:text-gray-400"
                />
              </div>
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-500"
                >
                  <svg className="h-2.5 w-2.5" viewBox="0 0 24 24" fill="none"><path d="m6 6 12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                </button>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => { setSearchQuery(''); closeSearchPanel(); }}
              className="shrink-0 text-[14px] font-bold text-orange-600"
            >
              Cancel
            </button>
          </form>
          <div className="flex shrink-0 items-center gap-3 border-b border-orange-50 px-4 py-3">
            <button type="button" onClick={openNearbySearch} className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#fff0e2] px-3 py-2 text-[12px] font-bold text-orange-700 transition hover:bg-orange-100">
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20 10c0 5.1-8 11-8 11S4 15.1 4 10a8 8 0 1 1 16 0Z" stroke="currentColor" strokeWidth="1.8"/><circle cx="12" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.8"/></svg>
              Search near me
            </button>
            <span className="min-w-0 border-l border-orange-200 pl-3 text-[11px] leading-4 text-gray-600">Use your location to sort nearby listings.</span>
          </div>
          {/* pb clears the bottom dock + raised cart FAB, which stay on top */}
          <div className="flex-1 overflow-y-auto overscroll-contain pb-20">
            <MobileSearchBody {...searchPanelProps} />
          </div>
        </div>
      ) : null}

      <div className={`fixed inset-0 z-[47] bg-black/35 transition-opacity duration-300 md:hidden ${isMobileMenuOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"}`} onClick={() => setIsMobileMenuOpen(false)} aria-hidden={!isMobileMenuOpen}>
          <aside className={`h-full w-[82vw] max-w-[20rem] overflow-y-auto bg-white shadow-2xl transition-transform duration-300 ease-out ${isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"}`} onClick={(event) => event.stopPropagation()}>
            <div className="sticky top-0 z-10 flex items-center gap-2.5 border-b border-gray-100 bg-white px-3.5 py-3">
              <button type="button" onClick={() => setIsMobileMenuOpen(false)} aria-label="Close menu" className="flex h-8 w-8 items-center justify-center rounded-full text-gray-950">
                <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
              </button>
              <MobileStoreMark />
            </div>
            <div className="divide-y divide-gray-100">
              <section className="px-3.5 py-2">
              <button type="button" onClick={() => goTo('/help')} className="flex w-full items-center justify-between py-2.5 text-left text-[11px] font-bold uppercase tracking-wide text-gray-500">
                  Need help?
                  <ChevronRight />
                </button>
                <button type="button" onClick={() => user ? openMobileAccount() : openSignIn()} className="flex w-full items-center justify-between py-2.5 text-left text-[11px] font-bold uppercase tracking-wide text-gray-500">
                  My Wilwa account
                  <ChevronRight />
                </button>
              </section>
              <section className="px-3.5 py-2">
                {[
                  ["Orders", "/my-orders", "orders"],
                  ["Inbox", "/inbox", "bell"],
                  ["Wishlist", "/wishlist", "wishlist"],
                  ["Become a Vendor", "/become-a-vendor", "seller"],
                ].map(([label, href, icon]) => (
                  <button key={label} type="button" onClick={() => requireAuthNavigation(href)} className="flex w-full items-center gap-3 py-2.5 text-left text-sm font-medium text-gray-900">
                    <AccountMenuIcon type={icon} className="h-5 w-5 text-gray-800" />
                    {label}
                  </button>
                ))}
              </section>
              <section className="px-3.5 py-2.5">
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="text-[11px] font-bold uppercase tracking-wide text-gray-500">Our categories</h2>
                  <button type="button" onClick={() => goTo('/categories')} className="text-xs font-semibold text-orange-600">See All</button>
                </div>
                {popularCategoryTiles.slice(0, 8).map((category) => (
                  <button key={category.value} type="button" onClick={() => goTo(buildCategoryHref(category.value))} className="flex w-full items-center gap-3 py-2.5 text-left text-sm font-medium text-gray-900">
                    <DropdownCategoryThumb
                      category={category.value}
                      imageUrl={category.imageUrl}
                      boxClassName="h-6 w-6 bg-white text-gray-900"
                      iconClassName="h-5 w-5"
                    />
                    {category.label}
                  </button>
                ))}
              </section>
              {/* Company pages sit after the categories, led by About as
                  requested. These are public routes, so no auth gate. */}
              <section className="px-3.5 py-2">
                <h2 className="mb-2 text-[11px] font-bold uppercase tracking-wide text-gray-500">Company</h2>
                {[
                  ["About", "/about", "profile"],
                  ["Press & Media", "/press", "globe"],
                  ["Partners", "/affiliates", "chat"],
                  ["Shopping Guides", "/guides", "help"],
                ].map(([label, href, icon]) => (
                  <button key={label} type="button" onClick={() => goTo(href)} className="flex w-full items-center gap-3 py-2.5 text-left text-sm font-medium text-gray-900">
                    <AccountMenuIcon type={icon} className="h-5 w-5 text-gray-800" />
                    {label}
                  </button>
                ))}
              </section>
            </div>
          </aside>
        </div>

      {hideMobileHeader && mobilePageTitle ? (
        <MobilePageHeader
          title={mobilePageTitle}
          showSearch={showMobilePageSearch}
          onSearch={() => setIsMobileSearchActive(true)}
          variant={mobilePageHeaderVariant}
          hasScrolled={hasScrolled}
        />
      ) : null}

      <header
        ref={headerRef}
        className={`relative sticky top-0 z-40 border-b border-[#f0ece8] bg-white shadow-[0_5px_18px_rgba(23,36,58,0.045)] md:border-gray-100 md:shadow-none ${hideMobileHeader ? "hidden md:block" : ""}`}
      >
        <div className="relative mx-auto flex h-[3.75rem] max-w-[1500px] items-center justify-between px-3 md:hidden">
          <div className="flex min-w-0 items-center gap-0">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Open menu"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#17243a] shadow-[0_3px_12px_rgba(23,36,58,0.07)] transition hover:bg-[#fffaf6] active:scale-95"
            >
              <MenuIcon />
            </button>
            <Link href="/" prefetch onClick={() => beginLinkNavigation("/")} className="-ml-1 min-w-0 shrink">
              <MobileStoreMark />
            </Link>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => isAuthenticated ? navigate('/inbox') : openSignIn()}
              aria-label="Open notifications"
              className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#17243a] shadow-[0_3px_12px_rgba(23,36,58,0.07)] transition hover:bg-[#fffaf6] active:scale-95"
            >
              <NotificationIcon className="h-[21px] w-[21px] text-[#17243a]" />
              {unreadNotificationsCount > 0 ? <span className="absolute -right-1 -top-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#e9232e] px-1 text-[10px] font-extrabold leading-none text-white shadow-[0_2px_6px_rgba(110,15,24,0.22)] ring-2 ring-white">{formatBadgeCount(unreadNotificationsCount)}</span> : null}
            </button>
            <button
              type="button"
              onClick={() => navigate('/cart')}
              aria-label={`Cart, ${cartCount} item${cartCount === 1 ? "" : "s"}`}
              className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#17243a] shadow-[0_3px_12px_rgba(23,36,58,0.07)] transition hover:bg-[#fffaf6] active:scale-95"
            >
              <DockIcon type="cart" className="h-[21px] w-[21px]" />
              {cartCount > 0 ? <span className="absolute -right-1 -top-1 inline-flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#ff5a0a] px-1 text-[9px] font-bold leading-none text-white ring-2 ring-white">{formatBadgeCount(cartCount)}</span> : null}
            </button>
          </div>
        </div>
        <div className="hidden border-b border-gray-100 text-xs text-gray-600 lg:block">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-3">
            <span className="font-medium text-gray-700">Uganda's marketplace for everyday essentials</span>
            <div className="flex items-center gap-10">
              <button type="button" onClick={() => goTo('/seller')} className="transition hover:text-orange-600">Sell on Wilwa</button>
              <button type="button" onClick={() => requireAuthNavigation('/track-order')} className="transition hover:text-orange-600">Track Order</button>
              <button type="button" onClick={() => navigate('/help')} className="transition hover:text-orange-600">Help Center</button>
              <button type="button" onClick={() => navigate('/become-a-vendor')} className="transition hover:text-orange-600">Become a Vendor</button>
            </div>
          </div>
        </div>

        <div className="mx-auto hidden max-w-[1500px] flex-nowrap items-center gap-x-2 px-3 py-2 md:flex md:gap-3 md:px-5 md:py-2.5 lg:gap-5">
          <Link href="/" prefetch className="hidden shrink-0 md:block" onClick={() => beginLinkNavigation("/")}>
            <StoreLogo hasScrolled={hasScrolled} />
          </Link>

          <form onSubmit={handleSearch} className="relative hidden h-11 min-w-0 flex-1 items-center rounded-full border border-gray-200 bg-white shadow-sm md:flex">
            <div
              className="relative hidden h-full shrink-0 lg:block"
              onMouseLeave={() => openDropdown === 'search-categories' ? closeDropdown() : undefined}
            >
              <button
                type="button"
                onMouseEnter={() => setOpenDropdown('search-categories')}
                onClick={() => toggleDropdown('search-categories')}
                className="flex h-full items-center gap-1.5 border-r border-gray-200 pl-4 pr-3 text-[12.5px] font-semibold text-gray-900 transition hover:text-orange-600"
              >
                All Categories
                <span className="text-gray-500"><ChevronDown /></span>
              </button>
              {openDropdown === 'search-categories' ? (
                <CategoryDropdown
                  categories={homeCategoryValues.slice(0, 12)}
                  activeCategory={activeCategory}
                  setActiveCategory={setActiveCategory}
                  goTo={goTo}
                  imagesByName={categoryImagesByName}
                  className="absolute left-0 top-full z-50 w-[min(30rem,calc(100vw-4rem))] grid-cols-[13rem_minmax(0,1fr)]"
                />
              ) : null}
            </div>
            <div className="flex h-full min-w-0 flex-1 items-center gap-2 px-4">
              <span className="text-gray-400"><SearchIcon /></span>
              <div className="relative min-w-0 flex-1">
                <AnimatedSearchHint visible={showSearchHint} words={searchPlaceholderNames} textSize="text-[13px]" />
                <input
                  type="text"
                  placeholder={searchInputPlaceholder}
                  value={searchQuery}
                  onFocus={() => { setSearchFocused(true); if (openDropdown === 'search-categories') closeDropdown(); }}
                  onBlur={() => setSearchFocused(false)}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="min-w-0 w-full py-2 text-[12.5px] outline-none placeholder:text-gray-400"
                />
              </div>
            </div>
            <button type="button" onClick={openNearbySearch} className="hidden h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold text-gray-600 transition hover:bg-orange-50 hover:text-orange-700 lg:flex" aria-label="Find products near me">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20 10c0 5.1-8 11-8 11S4 15.1 4 10a8 8 0 1 1 16 0Z" stroke="currentColor" strokeWidth="1.8"/><circle cx="12" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.8"/></svg> Near me
            </button>
            <button type="submit" className="m-1 flex h-9 shrink-0 items-center rounded-full bg-orange-600 px-5 text-[12.5px] font-semibold text-white transition hover:bg-orange-700">
              Search
            </button>
            {searchFocused ? <SearchPanel {...searchPanelProps} /> : null}
          </form>

          <div className="ml-auto hidden items-center gap-4 md:flex">
            <InstallWilwaButton />
            {isAuthenticated ? (
              <>
                <NavAction label="Orders" onClick={() => navigate('/my-orders')}><BagIcon /></NavAction>
                <NavAction label="Saved" onClick={() => navigate('/wishlist')}><HeartIcon /></NavAction>
                <NotificationPopover
                  unreadCount={unreadNotificationsCount}
                  notifications={recentNotifications}
                  onNavigate={navigate}
                  onMarkAllRead={() => void markAllNotificationsAsRead()}
                />
              </>
            ) : null}
            <NavAction label="My Cart" onClick={() => navigate('/cart')} badge={cartCount}><CartIcon /></NavAction>
            {!clerkReady || isDesktopViewport === null ? (
              <NavbarUserSkeleton showName />
            ) : user ? (
              renderUserButton({
                showName: true,
                badgeClassName: "pointer-events-none absolute right-0 top-0 z-20 inline-flex min-w-[1.15rem] items-center justify-center rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white shadow-sm",
              })
            ) : (
              <NavAction label="Sign In" onClick={openSignIn}><UserLineIcon /></NavAction>
            )}
          </div>

        </div>

        <div className="mx-auto flex max-w-[1500px] items-center px-3 pb-2 md:hidden">
          <div className="flex h-[3.25rem] min-w-0 flex-1 items-center rounded-full border border-[#f0ece8] bg-white p-1 shadow-[0_3px_12px_rgba(23,36,58,0.055)]">
            <button type="button" onClick={() => setIsMobileSearchActive(true)} aria-label="Search products" className="flex h-full min-w-0 flex-1 items-center text-left text-[#17243a]">
              <span className="flex h-full w-11 shrink-0 items-center justify-center text-[#17243a]"><SearchIcon className="h-6 w-6" /></span>
              <span className="mx-0.5 h-7 w-px shrink-0 bg-[#e5dfda]" aria-hidden="true" />
              <span className="relative min-w-0 flex-1 overflow-hidden px-2.5">
                <AnimatedSearchHint visible={!searchQuery && hasPlaceholderWords} words={searchPlaceholderNames} textSize="text-[14px]" />
                <span className={`block truncate text-[14px] ${searchQuery ? "text-gray-900" : hasPlaceholderWords ? "text-transparent" : "text-gray-500"}`}>{searchQuery || (hasPlaceholderWords ? "." : "Search products...")}</span>
              </span>
            </button>
            <span className="mx-0.5 h-7 w-px shrink-0 bg-[#e5dfda]" aria-hidden="true" />
            <button type="button" onClick={() => navigate('/all-products')} aria-label="Browse filters" className="flex h-10 w-12 shrink-0 items-center justify-center rounded-full bg-[#fff0e5] text-[#17243a] transition hover:bg-[#ffe7d5] active:scale-95">
              <svg className="h-[21px] w-[21px]" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 7h7m4 0h5M4 17h3m4 0h9M11 4v6m-4 4v6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/><circle cx="13" cy="7" r="2" fill="#fff0e5" stroke="currentColor" strokeWidth="1.8"/><circle cx="9" cy="17" r="2" fill="#fff0e5" stroke="currentColor" strokeWidth="1.8"/></svg>
            </button>
          </div>
        </div>

        <div className="hidden border-t border-gray-100 lg:block">
          <div className="mx-auto flex max-w-[1500px] items-center justify-between px-5 py-2">
            <div className="relative flex items-center gap-7 text-[13px] font-semibold text-gray-950">
              <div
                className="relative"
                onMouseLeave={() => openDropdown === 'nav-categories' ? closeDropdown() : undefined}
              >
                <button type="button" onMouseEnter={() => setOpenDropdown('nav-categories')} onClick={() => navigate('/categories')} className="flex items-center gap-2 rounded-md bg-orange-600 px-5 py-2.5 text-white transition hover:bg-orange-700">
                  <MenuIcon />
                  All category
                </button>
                {openDropdown === 'nav-categories' ? (
                  <CategoryDropdown
                    categories={homeCategoryValues.slice(0, 12)}
                    activeCategory={activeCategory}
                    setActiveCategory={setActiveCategory}
                    goTo={goTo}
                    imagesByName={categoryImagesByName}
                    className="absolute left-0 top-full z-50 w-[min(30rem,calc(100vw-4rem))] grid-cols-[13rem_minmax(0,1fr)]"
                  />
                ) : null}
              </div>
              <button type="button" onClick={() => navigate('/all-products?filter=flash')} className="transition hover:text-orange-600">Hot offers</button>
              <button type="button" onClick={() => navigate('/all-products')} className="transition hover:text-orange-600">Recommendations</button>
              <button type="button" onClick={() => navigate('/all-products?tags=new-arrival')} className="transition hover:text-orange-600">New Arrivals</button>
              <button type="button" onClick={() => navigate('/all-products?tags=trending')} className="transition hover:text-orange-600">Bestsellers</button>
              <button type="button" onClick={() => navigate('/all-products')} className="transition hover:text-orange-600">Gift boxes</button>
              <div className="relative" onMouseLeave={() => openDropdown === 'help' ? closeDropdown() : undefined}>
                <button type="button" onMouseEnter={() => setOpenDropdown('help')} onClick={() => toggleDropdown('help')} className="inline-flex items-center gap-1 transition hover:text-orange-600">Help <ChevronDown /></button>
                {openDropdown === 'help' ? (
                  <div className="absolute left-0 top-full z-50 w-52 rounded-lg border border-gray-200 bg-white p-2 text-sm font-medium shadow-xl">
                    {[
                      ['Help Center', '/help'],
                      ['Track Order', '/track-order'],
                      ['Returns & Refunds', '/legal#terms'],
                      ['Shopping Guides', '/guides'],
                      ['Contact Us', '/inbox?tab=support'],
                    ].map(([label, href]) => (
                      <button key={label} type="button" onClick={() => goTo(href)} className="block w-full rounded-md px-3 py-2 text-left text-gray-700 hover:bg-orange-50 hover:text-orange-600">
                        {label}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
              {[
                showSeller ? { href: '/seller', label: 'Seller' } : null,
                showAdmin ? { href: '/admin', label: 'Admin' } : null,
                showRider ? { href: '/dashboard/rider', label: 'Deliveries' } : null,
              ].filter(Boolean).map((link) => (
                <button key={link.href} type="button" onClick={() => navigate(link.href)} className="rounded-md border border-orange-200 px-3 py-2 text-xs text-orange-700 transition hover:bg-orange-50">
                  {link.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 rounded-md border border-gray-200 bg-white px-3 py-2 text-[13px] font-semibold text-gray-900 shadow-sm">
              <UgandaFlag />
              <span>Uganda, UGX</span>
            </div>
          </div>
        </div>
      </header>

      <nav className={`fixed inset-x-3 bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-[48] bg-transparent p-0 shadow-none transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform md:hidden ${isNavHidden || isMobileMenuOpen ? "translate-y-[calc(100%+1rem)]" : "translate-y-0"}`}>
        <div className="relative mx-auto grid max-w-xl grid-cols-5 rounded-full border border-white bg-white/95 px-2 py-2 text-xs font-semibold text-gray-600 shadow-[0_12px_34px_rgba(15,23,42,0.14)] backdrop-blur-xl">
          {[
            { key: "home", label: "Home", href: "/", icon: <DockIcon type="home" /> },
            { key: "categories", label: "Categories", href: "/categories", icon: <DockIcon type="categories" /> },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => item.href ? navigate(item.href) : openSignIn()}
              className={`relative flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl transition ${isDockActive(item) ? "text-[#f36a0a]" : "text-gray-600"}`}
            >
              {React.cloneElement(item.icon, { className: "h-6 w-6" })}
              {item.label}
              {isDockActive(item) ? <span className="absolute bottom-0 h-1 w-3/4 rounded-full bg-[#f36a0a]" aria-hidden="true" /> : null}
            </button>
          ))}

          {/* Cart: raised circular FAB. The centerpiece of the dock and the
              landing target for the fly-to-cart animation. */}
          <div className="relative flex min-h-12 flex-col items-center justify-end">
            <button
              ref={cartIconRef}
              type="button"
              onClick={() => navigate('/cart')}
              aria-label={`Cart, ${cartCount} item${cartCount === 1 ? "" : "s"}`}
              className="absolute -top-4 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#ff7a1a] to-[#f36a0a] text-white shadow-[0_8px_20px_rgba(243,106,10,0.32)] ring-[5px] ring-white transition-[transform,box-shadow] duration-200 active:scale-95"
            >
              {cartBumpTick > 0 ? (
                <span key={`burst-${cartBumpTick}`} className="pointer-events-none absolute inset-0 rounded-full animate-cart-burst" />
              ) : null}
              <span key={`icon-${cartBumpTick}`} className={cartBumpTick > 0 ? "animate-cart-bump" : ""}>
                <DockIcon type="cart" className="h-6 w-6" />
              </span>
              {cartCount > 0 && (
                <span className="absolute -right-1.5 -top-1.5 z-10 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#e9232e] px-1 text-[10px] font-extrabold leading-none text-white shadow-[0_2px_6px_rgba(110,15,24,0.22)] ring-2 ring-white">
                  {formatBadgeCount(cartCount)}
                </span>
              )}
            </button>
          </div>

          {[
            { key: "orders", label: "Orders", href: "/my-orders", icon: <DockIcon type="orders" /> },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => item.href ? requireAuthNavigation(item.href) : openSignIn()}
              className={`relative flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl transition ${isDockActive(item) ? "text-[#f36a0a]" : "text-gray-600"}`}
            >
              {React.cloneElement(item.icon, { className: "h-6 w-6" })}
              {item.label}
              {isDockActive(item) ? <span className="absolute bottom-0 h-1 w-3/4 rounded-full bg-[#f36a0a]" aria-hidden="true" /> : null}
            </button>
          ))}
          {!clerkReady ? (
            <div className="flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl text-gray-500">
              <NavbarUserSkeleton />
              <span>Account</span>
            </div>
          ) : user ? (
            <div className={`relative flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl transition ${isMobileAccountOpen ? "text-[#f36a0a]" : "text-gray-600"}`}>
              <button type="button" onClick={openMobileAccount} aria-label="Open account menu" className="relative flex flex-col items-center gap-0.5">
                <DockIcon type="account" className="h-6 w-6" />
              </button>
              <span>Account</span>
              {isMobileAccountOpen ? <span className="absolute bottom-0 h-1 w-3/4 rounded-full bg-[#f36a0a]" aria-hidden="true" /> : null}
            </div>
          ) : (
            <button
              type="button"
              onClick={openSignIn}
              className="relative flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl text-gray-600 transition hover:text-orange-600"
            >
              <UserLineIcon className="h-6 w-6" />
              Account
            </button>
          )}
        </div>
      </nav>
    </>
  );
};

export default Navbar;
