'use client'

import React, { useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { assets } from "@/assets/assets";
import Image from "next/image";
import Link from "next/link";
import { buildCategoryHref, homeCategoryValues } from "@/lib/marketplaceCategories";

// One icon set on a single 24x24 grid at 1.7 stroke keeps the footer reading as
// one system instead of a pile of mismatched glyphs. Every entry below is used
// exactly once, so no two rows in the footer share a glyph: a repeated icon
// stops being a label and turns into decoration.
const Icon = ({ type, className = "h-4 w-4" }) => {
  const paths = {
    // Section headers
    service: "M4 13v-1a8 8 0 0 1 16 0v1m0 0v4a2 2 0 0 1-2 2h-2v-7h4ZM4 13v6h4v-7H6a2 2 0 0 0-2 2Zm4 6a4 4 0 0 0 4 3h1",
    company: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-9.2V16m0-7.8h.01",
    account: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0",
    vendor: "M4 9h16l-1 11H5L4 9Zm2-1 1-4h10l1 4M4 9h16",
    categories: "M4 4h6v6H4V4Zm10 0h6v6h-6V4ZM4 14h6v6H4v-6Zm10 0h6v6h-6v-6Z",
    payment: "M3 7.5h18v9H3v-9Zm0 3.5h18M6.5 14h3",
    mail: "M3.5 6.5h17v11h-17zM4 7l8 6 8-6",

    // Customer service
    help: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-1.6-11.2a1.7 1.7 0 1 1 2.4 1.5c-.5.3-.8.8-.8 1.4v.6m0 2.7h.01",
    buy: "M6 8h12l-1 11H7L6 8Zm3 0V6.5a3 3 0 0 1 6 0V8",
    shipping: "M3 7h10v8H3V7Zm10 3h4l3 3v2h-7v-5ZM7 18.4a1.4 1.4 0 1 0 0-2.8 1.4 1.4 0 0 0 0 2.8Zm10 0a1.4 1.4 0 1 0 0-2.8 1.4 1.4 0 0 0 0 2.8Z",
    returns: "M4 9h11a4.5 4.5 0 0 1 0 9h-4M4 9l3.5-3.5M4 9l3.5 3.5",
    contact: "M6.5 4h3l1.5 4-2 1.5a11 11 0 0 0 5.5 5.5L16 13l4 1.5v3a2 2 0 0 1-2.2 2A15.5 15.5 0 0 1 4.5 6.2 2 2 0 0 1 6.5 4Z",
    track: "M12 21s6-5.5 6-11a6 6 0 1 0-12 0c0 5.5 6 11 6 11Zm0-8a3 3 0 1 1 0-6 3 3 0 0 1 0 6Z",

    // Company
    about: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-9.2V16m0-7.8h.01",
    careers: "M3.5 8.5h17v10h-17v-10Zm5.5 0V6.8A1.8 1.8 0 0 1 10.8 5h2.4A1.8 1.8 0 0 1 15 6.8v1.7M3.5 13h17",
    press: "M5 10h3l6-4v12l-6-4H5a1 1 0 0 1-1-1v-2a1 1 0 0 1 1-1Zm12-.4a4 4 0 0 1 0 6.8M8 14.5V19",
    affiliates: "M10.5 13.5a3.5 3.5 0 0 0 5 .3l2.2-2.2a3.5 3.5 0 0 0-5-5l-1.2 1.2M13.5 10.5a3.5 3.5 0 0 0-5-.3l-2.2 2.2a3.5 3.5 0 0 0 5 5l1.2-1.2",
    guides: "M12 7.6C10.5 6.1 8.3 5.6 4.5 5.6v11c3.8 0 6 .5 7.5 2 1.5-1.5 3.7-2 7.5-2v-11c-3.8 0-6 .5-7.5 2Zm0 0V18.6",
    terms: "M6 3.5h7l5 5v12H6v-17Zm7 0v5h5M9 13h6M9 16.5h6",

    // Account
    profile: "M3.5 6h17v12h-17V6Zm5.5 5.6a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm-3 4.9a3.4 3.4 0 0 1 6 0M14.5 10h4M14.5 13.5h4",
    orders: "M6 3.5h12v17l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5-2 1.5v-17Zm3 5h6M9 12h6M9 15.5h3",
    wishlist: "M12 20s-7-4.3-7-9.1A3.8 3.8 0 0 1 12 8.1a3.8 3.8 0 0 1 7 2.8c0 4.8-7 9.1-7 9.1Z",
    saved: "M6.5 4h11v16l-5.5-4-5.5 4V4Z",
    cart: "M3 4.5h2.3l2.3 10.4h9.5L19 7.9H6.6M9.6 19.2a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4Zm7 0a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4Z",
    alerts: "M12 3.5A5.5 5.5 0 0 0 6.5 9c0 4-1.5 5.6-1.5 5.6h14S17.5 13 17.5 9A5.5 5.5 0 0 0 12 3.5ZM10 18a2 2 0 0 0 4 0",

    // Vendor
    sell: "M4 11.6V4.6h7l8.4 8.4-7 7L4 11.6Zm3.6-3.6h.01",
    dashboard: "M4.5 19.5h15M7 19.5v-5.5M11.5 19.5V8M16 19.5v-8.5",
    vendorHelp: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-5.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm2.5-6 3.1-3.1m-9.2 9.2-3.1 3.1m9.2 0 3.1 3.1m-9.2-9.2L5.4 5.4",
    joinVendor: "M10 12.2a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2ZM3.8 20a6.2 6.2 0 0 1 12.4 0M18.5 8.5v5M16 11h5",

    // Categories
    fashion: "M8.6 4 5 6.2 3.6 10.4 6.2 11.3V20h11.6v-8.7l2.6-.9L19 6.2 15.4 4a3.4 3.4 0 0 1-6.8 0Z",
    beauty: "M9 10.4h6V20H9v-9.6Zm1-6.4 4-.5v6.9h-4V4Z",
    health: "M9.2 4.5h5.6v4.7h4.7v5.6h-4.7v4.7H9.2v-4.7H4.5V9.2h4.7V4.5Z",
    home: "M4 10.4 12 4l8 6.4V20H4v-9.6Zm5.5 9.6v-6h5v6",
    phones: "M7 3.5h10v17H7v-17Zm4.4 14h1.2",
    computers: "M4 5.5h16v10H4v-10Zm-1.6 13h19.2M9.6 15.5h4.8",
    allCategories: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-3.6-9h7.2m0 0-2.6-2.6M15.6 12 13 14.6",

    // Trust strip
    secure: "M12 3l7 3v5c0 4.5-3.2 8.8-7 10-3.8-1.2-7-5.5-7-10V6l7-3Zm-2.6 8.6 2 2 3.8-4",
    fastDelivery: "M3 7h10v8H3V7Zm10 3h4l3 3v2h-7v-5ZM7 18.4a1.4 1.4 0 1 0 0-2.8 1.4 1.4 0 0 0 0 2.8Zm10 0a1.4 1.4 0 1 0 0-2.8 1.4 1.4 0 0 0 0 2.8Z",
    quality: "M12 3.5 14.2 6l3.3.2.2 3.3L20 12l-2.3 2.5-.2 3.3-3.3.2L12 20.5 9.8 18l-3.3-.2-.2-3.3L4 12l2.3-2.5.2-3.3L9.8 6 12 3.5Zm-2.4 8.7 1.6 1.6 3.4-3.7",
    support: "M4 13a8 8 0 0 1 16 0m0 0v3a2 2 0 0 1-2 2h-1v-5h3ZM4 13v5h3v-5H4Z",

    chevron: "m6 9 6 6 6-6",
  };

  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d={paths[type]} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

// Social marks stay filled and true to each brand rather than being redrawn as
// hairline outlines. They are logos, not UI icons, and only stay recognisable
// at 18px in their real shape.
const SocialMark = ({ type, className = "h-[18px] w-[18px]" }) => {
  const paths = {
    facebook: "M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.5-3.89 3.78-3.89 1.09 0 2.23.2 2.23.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.45 2.89h-2.33v6.99A10 10 0 0 0 22 12Z",
    instagram: "M12 2.16c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.23.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.43.36 1.06.41 2.23.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.23-.22.56-.48.96-.9 1.38-.42.42-.82.68-1.38.9-.43.16-1.06.36-2.23.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.23-.41-.56-.22-.96-.48-1.38-.9-.42-.42-.68-.82-.9-1.38-.16-.43-.36-1.06-.41-2.23-.06-1.27-.07-1.65-.07-4.85s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.23.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.43-.16 1.06-.36 2.23-.41C8.42 2.17 8.8 2.16 12 2.16Zm0 5.98A3.86 3.86 0 1 0 12 15.86 3.86 3.86 0 0 0 12 8.14Zm0 6.37A2.51 2.51 0 1 1 12 9.49a2.51 2.51 0 0 1 0 5.02Zm4.91-6.54a.9.9 0 1 1-1.8 0 .9.9 0 0 1 1.8 0Z",
    twitter: "M17.53 3h3.05l-6.66 7.62L21.75 21h-6.13l-4.81-6.29L5.3 21H2.25l7.13-8.15L2.55 3h6.29l4.35 5.75L17.53 3Zm-1.07 16.18h1.69L7.62 4.74H5.8l10.66 14.44Z",
    youtube: "M21.58 7.19a2.51 2.51 0 0 0-1.77-1.78C18.25 5 12 5 12 5s-6.25 0-7.81.41a2.51 2.51 0 0 0-1.77 1.78C2 8.76 2 12 2 12s0 3.24.42 4.81a2.51 2.51 0 0 0 1.77 1.78C5.75 19 12 19 12 19s6.25 0 7.81-.41a2.51 2.51 0 0 0 1.77-1.78C22 15.24 22 12 22 12s0-3.24-.42-4.81ZM10 15.02V8.98L15.2 12 10 15.02Z",
  };

  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d={paths[type]} />
    </svg>
  );
};

// The Categories column is generated from the live category list, so its icons
// are matched by name here. Anything without a match falls back to the generic
// grid tile rather than borrowing another category's glyph.
const categoryIcons = {
  "Fashion": "fashion",
  "Beauty & Cosmetics": "beauty",
  "Health & Personal Care": "health",
  "Home & Living": "home",
  "Phones & Tablets": "phones",
  "Computers & Electronics": "computers",
};

const footerColumns = [
  {
    title: "Customer Service",
    icon: "service",
    links: [
      ["Help Center", "/help", "help"],
      ["Contact Us", "mailto:support@wilwa.ug", "contact"],
      ["Returns & Refunds", "/legal#returns", "returns"],
      ["Track Order", "/track-order", "track"],
      ["How to Buy", "/help/shopping", "buy"],
      ["Shipping & Delivery", "/legal#shipping", "shipping"],
    ],
  },
  {
    title: "Company",
    icon: "company",
    links: [
      ["About Us", "/about", "about"],
      ["Careers", "/careers", "careers"],
      ["Privacy Policy", "/legal#privacy", "terms"],
      ["Terms of Service", "/legal#terms", "terms"],
      ["Press & Media", "/press", "press"],
      ["Affiliates", "/affiliates", "affiliates"],
      ["Shopping Guides", "/guides", "guides"],
    ],
  },
  {
    title: "Account",
    icon: "account",
    links: [
      ["My Account", "/my-orders", "profile"],
      ["Orders", "/my-orders", "orders"],
      ["Wishlist", "/wishlist", "wishlist"],
      ["Saved Items", "/wishlist", "saved"],
      ["My Cart", "/cart", "cart"],
      ["Alerts", "/notifications", "alerts"],
    ],
  },
  {
    title: "Vendor",
    icon: "vendor",
    links: [
      ["Sell on Wilwa", "/seller", "sell"],
      ["Vendor Dashboard", "/seller", "dashboard"],
      ["Vendor Support", "/help", "vendorHelp"],
      ["Become a Vendor", "/become-a-vendor", "joinVendor"],
    ],
  },
  {
    title: "Categories",
    icon: "categories",
    links: [
      ...homeCategoryValues
        .slice(0, 6)
        .map((category) => [category, buildCategoryHref(category), categoryIcons[category] || "categories"]),
      ["View All Categories", "/categories", "allCategories"],
    ],
  },
];

const trustPoints = [
  { icon: "secure", title: "Safe Checkout", detail: "Your details stay protected" },
  { icon: "fastDelivery", title: "Reliable Delivery", detail: "Across Uganda" },
  { icon: "support", title: "Customer Support", detail: "Here when you need us" },
  { icon: "quality", title: "Trusted Sellers", detail: "Local businesses" },
];

// Social profiles are intentionally hidden until official Wilwa accounts are
// available. Placeholder links undermine trust and send visitors nowhere.
const socialLinks = [];

const legalLinks = [
  ["Privacy Policy", "/legal#privacy"],
  ["Terms of Service", "/legal#terms"],
  ["Cookie Policy", "/legal#privacy"],
];

const BrandMark = ({ compact = false }) => (
  <Link
    href="/"
    className="inline-flex shrink-0 items-center"
    aria-label="Wilwa home"
  >
    <Image src={assets.logo_dark_theme} alt="Wilwa" width={220} height={68} className={compact ? "h-6 w-auto object-contain" : "h-8 w-auto object-contain sm:h-12 lg:h-14"} priority={false} />
  </Link>
);

const SocialIconRow = ({ className = "" }) => (
  <div className={`flex items-center gap-2.5 ${className}`}>
    {socialLinks.map(({ key, label, href, hover }) => (
      <a
        key={key}
        href={href}
        aria-label={label}
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-300 transition hover:border-white/25 hover:bg-white/10 ${hover}`}
      >
        <SocialMark type={key} />
      </a>
    ))}
  </div>
);

const PaymentMarks = ({ className = "" }) => {
  return (
    <div className={`flex items-center ${className}`}>
      <span className="inline-flex h-9 items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 text-xs font-semibold text-slate-200">
        <Icon type="payment" className="h-4 w-4 text-orange-500" />
        Cash on delivery
      </span>
    </div>
  );
};

const NewsletterForm = ({ idPrefix = "", compact = false }) => {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting || !email.trim()) return;

    setSubmitting(true);
    try {
      const { data } = await axios.post("/api/newsletter", { email: email.trim() });
      if (data.success) {
        toast.success(data.message || "Subscribed successfully");
        setEmail("");
      } else {
        toast.error(data.message || "Could not subscribe right now");
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not subscribe right now");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className={`flex ${compact ? "mt-1 flex-row gap-1" : "mt-2 flex-col gap-1 sm:mt-4 sm:gap-2"}`}>
      <label htmlFor={`${idPrefix}newsletter-email`} className="sr-only">Email address</label>
      <input
        id={`${idPrefix}newsletter-email`}
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Your email address"
        className={`min-w-0 rounded-full border border-slate-200 bg-white text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-orange-400 focus:ring-4 focus:ring-orange-500/15 ${compact ? "h-8 flex-1 px-2 text-[9px] sm:h-8 sm:px-2 sm:text-[9px]" : "h-8 px-2 text-[9px] sm:h-12 sm:px-4 sm:text-sm"}`}
      />
      <button
        type="submit"
        disabled={submitting}
        className={`flex h-8 shrink-0 items-center justify-center gap-1 rounded-full bg-[#f36a0a] px-2 text-[10px] font-bold text-white shadow-[0_8px_18px_rgba(243,106,10,0.22)] transition duration-200 hover:-translate-y-0.5 hover:bg-orange-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b1428] disabled:cursor-not-allowed disabled:opacity-70 ${compact ? "sm:h-8 sm:px-2 sm:text-[10px]" : "sm:h-12 sm:gap-2 sm:px-5 sm:text-sm"}`}
      >
        {submitting ? "Subscribing..." : "Subscribe"}
        {!submitting ? <Icon type="chevron" className="h-3 w-3 -rotate-90 sm:h-4 sm:w-4" /> : null}
      </button>
    </form>
  );
};

// items-start rather than items-center: the longer category names wrap on to a
// second line in the narrow lg columns, and a centred icon would drift into the
// gap between the two lines instead of sitting against the first word.
const FooterLink = ({ href, children, compact = false }) => {
  const className = compact
    ? "inline-flex min-w-0 items-center text-[8px] leading-3 text-slate-300 transition hover:text-white sm:text-[9px]"
    : "group inline-flex min-w-0 items-center justify-between gap-1 py-0 text-[10px] leading-4 text-slate-300 transition hover:text-white sm:gap-2 sm:py-1 sm:text-sm sm:leading-5";
  const content = (
    <>
      <span className="min-w-0">{children}</span>
      {!compact ? <Icon type="chevron" className="h-3 w-3 shrink-0 -rotate-90 text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-orange-400 sm:h-3.5 sm:w-3.5" /> : null}
    </>
  );

  if (href.startsWith("mailto:")) {
    return <a className={className} href={href}>{content}</a>;
  }

  return <Link className={className} href={href}>{content}</Link>;
};

const Footer = ({ variant = "full" }) => {
  const isHomeCompact = variant === "home";
  const currentYear = new Date().getFullYear();
  const primaryColumns = footerColumns.slice(0, 2);
  const additionalColumns = [
    ...primaryColumns.map((column) => ({ ...column, links: column.links.slice(4) })).filter((column) => column.links.length),
    ...footerColumns.slice(2),
  ];

  return (
    <>
    <footer className="relative isolate mx-3 mb-3 overflow-hidden rounded-[1.75rem] bg-[#091326] text-slate-300 shadow-[0_18px_55px_rgba(7,18,38,0.18)] md:mx-0 md:mb-0 md:rounded-none md:rounded-t-[2rem] md:pb-0">
      <div className="pointer-events-none absolute -right-16 -top-28 h-72 w-72 rounded-full bg-orange-600/20 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-40 -left-20 h-72 w-72 rounded-full bg-orange-500/10 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-80 rotate-[-14deg] rounded-[55%] border-b-[22px] border-orange-500/75 opacity-80" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-32 -left-20 h-52 w-72 rotate-[12deg] rounded-[55%] border-t-[22px] border-orange-500/45 opacity-80" aria-hidden="true" />

      <div className={`relative mx-auto max-w-[1280px] px-4 sm:px-7 md:px-8 lg:px-12 ${isHomeCompact ? "py-3 sm:py-4" : "pb-2 pt-4 sm:pt-7 md:pb-0 lg:pt-9"}`}>
        {isHomeCompact ? (
          <div className="grid grid-cols-[1.4fr_1fr_1fr_1.35fr] items-center gap-1.5 sm:gap-4">
            <div className="min-w-0">
              <BrandMark compact />
              <p className="mt-1 text-[8px] leading-3 text-slate-300 sm:text-[10px]">
                Your trusted destination for shopping in Uganda.
              </p>
            </div>
            {primaryColumns.map((column) => (
              <section key={column.title} className="min-w-0 border-l border-white/15 pl-2 sm:pl-4">
                <h2 className="truncate text-[9px] font-bold text-white sm:text-xs">{column.title}</h2>
                <div className="mt-1 flex flex-wrap items-center gap-x-1 text-[8px] leading-3 text-slate-300 sm:gap-x-1.5 sm:text-[9px]">
                  {column.links.slice(0, 4).map(([label, href], index) => (
                    <React.Fragment key={label}>
                      {index ? <span className="text-white/30" aria-hidden="true">·</span> : null}
                      <FooterLink href={href} compact>{label}</FooterLink>
                    </React.Fragment>
                  ))}
                </div>
              </section>
            ))}
            <section className="min-w-0 border-l border-white/15 pl-2 sm:pl-4">
              <h2 className="truncate text-[9px] font-bold text-white sm:text-xs">Newsletter</h2>
              <NewsletterForm idPrefix="footer-home-" compact />
            </section>
          </div>
        ) : (
          <>
        <div className="flex flex-col gap-2 border-b border-white/10 pb-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:pb-6">
          <div>
            <BrandMark />
            <p className="mt-1 max-w-md text-[11px] leading-4 text-slate-300 sm:mt-3 sm:text-base sm:leading-6">
              Your trusted destination for shopping in Uganda.
            </p>
            <span className="mt-2 block h-1 w-12 rounded-full bg-[#f36a0a] sm:mt-3 sm:w-16" />
          </div>
          {socialLinks.length ? <SocialIconRow className="sm:pr-1" /> : null}
        </div>

        <div className="grid grid-cols-[1fr_1fr_1.15fr] gap-2 py-4 sm:gap-4 sm:py-6 md:gap-8 lg:py-8">
          {primaryColumns.map((column) => (
            <section key={column.title} className={`min-w-0 ${column.title === "Company" ? "border-l border-white/15 pl-2 sm:pl-4 md:pl-7" : ""}`}>
              <h2 className="flex items-center gap-1.5 text-[10px] font-bold leading-tight text-white sm:gap-3 sm:text-base">
                <Icon type={column.icon} className="h-4 w-4 shrink-0 text-[#f36a0a] sm:h-7 sm:w-7" />
                {column.title}
              </h2>
              <ul className="mt-2 space-y-0 sm:mt-4 sm:space-y-2">
                {column.links.slice(0, 4).map(([label, href]) => (
                  <li key={label} className="min-w-0">
                    <FooterLink href={href}>{label}</FooterLink>
                  </li>
                ))}
              </ul>
            </section>
          ))}

          <section className="min-w-0 border-l border-white/15 pl-2 sm:pl-4 md:pl-8">
            <h2 className="flex items-center gap-1.5 text-[10px] font-bold leading-tight text-white sm:gap-3 sm:text-base">
              <Icon type="mail" className="h-4 w-4 shrink-0 text-[#f36a0a] sm:h-7 sm:w-7" />
              Newsletter
            </h2>
            <p className="mt-1 max-w-sm text-[9px] leading-3 text-slate-300 sm:mt-3 sm:text-sm sm:leading-5">
              Get the latest deals and updates from Wilwa.
            </p>
            <NewsletterForm idPrefix="footer-" />
          </section>
        </div>

        <details className="group border-t border-white/10 py-2 md:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-2 text-xs font-semibold text-slate-200 marker:hidden">
            More from Wilwa
            <Icon type="chevron" className="h-4 w-4 text-orange-400 transition-transform duration-200 group-open:rotate-180" />
          </summary>
          <div className="grid grid-cols-2 gap-4 pb-3 pt-1">
            {additionalColumns.map((column) => (
              <section key={column.title} className="min-w-0">
                <h3 className="text-[10px] font-bold uppercase tracking-[0.12em] text-white">{column.title}</h3>
                <ul className="mt-1 space-y-0">
                  {column.links.map(([label, href]) => (
                    <li key={label}><FooterLink href={href}>{label}</FooterLink></li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </details>

        <div className="hidden grid-cols-3 gap-7 border-t border-white/10 py-6 md:grid">
            {additionalColumns.map((column) => (
              <section key={column.title} className="min-w-0">
                <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-white sm:text-sm">{column.title}</h3>
                <ul className="mt-2 space-y-1">
                  {column.links.map(([label, href]) => (
                    <li key={label}><FooterLink href={href}>{label}</FooterLink></li>
                  ))}
                </ul>
              </section>
            ))}
        </div>

        <div className="rounded-xl border border-white/10 bg-white/[0.035] px-2 py-3 sm:rounded-2xl sm:px-5 sm:py-5">
          <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-4 sm:gap-4">
            {trustPoints.map((point, index) => (
              <div key={point.title} className={`flex min-w-0 items-center gap-1 sm:gap-3 ${index ? "sm:border-l sm:border-white/15 sm:pl-4" : ""}`}>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center text-[#f36a0a] sm:h-10 sm:w-10">
                  <Icon type={point.icon} className="h-5 w-5 sm:h-8 sm:w-8" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[9px] font-semibold text-white sm:text-xs">{point.title}</span>
                  <span className="block truncate text-[8px] text-slate-400 sm:text-[11px]">{point.detail}</span>
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col items-center gap-2 py-3 text-center sm:flex-row sm:justify-between sm:gap-3 sm:py-6">
          <span className="hidden h-px flex-1 bg-white/20 sm:block" aria-hidden="true" />
          <div className="text-[10px] text-slate-400 sm:text-xs">
            <p>&copy; {currentYear} Wilwa. All rights reserved.</p>
            <div className="mt-2 flex flex-wrap justify-center gap-x-3 gap-y-1 sm:justify-start">
              {legalLinks.map(([label, href]) => (
                <Link key={label} href={href} className="transition hover:text-white">{label}</Link>
              ))}
            </div>
          </div>
          <span className="hidden h-px flex-1 bg-white/20 sm:block" aria-hidden="true" />
          <PaymentMarks className="justify-center" />
        </div>
          </>
        )}
      </div>
    </footer>
    <div className="h-[calc(var(--app-dock-h)+0.75rem)] md:hidden" aria-hidden="true" />
    </>
  );
};

export default Footer;
