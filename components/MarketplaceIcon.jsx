const glyphs = {
  mission: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 4a6 6 0 1 1 0 12 6 6 0 0 1 0-12Zm0 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z",
  vision: "M12 5c-5.5 0-9.7 4.1-11 7 1.3 2.9 5.5 7 11 7s9.7-4.1 11-7c-1.3-2.9-5.5-7-11-7Zm0 11a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm0-2a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z",
  heart: "M12 21.35 10.55 20C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09A5.98 5.98 0 0 1 16.5 3C19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.51L12 21.35Z",
  payment: "M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2Zm0 5H4V6h16v3Zm-10 6H5v-2h5v2Z",
  delivery: "M20 8h-3V4H3c-1.1 0-2 .9-2 2v11h2a4 4 0 0 0 8 0h4a4 4 0 0 0 8 0h2v-5l-5-4ZM7 19a2 2 0 1 1 0-4 2 2 0 0 1 0 4Zm11 0a2 2 0 1 1 0-4 2 2 0 0 1 0 4Zm-1-7V9h2l3 3h-5Z",
  store: "M20 4H4v2L2 13v2h2v5h16v-5h2v-2l-2-7V4Zm-2 14H6v-3h12v3Zm-14-5 1.43-5h11.14L18 13H4Z",
  returns: "M12.5 8c-2.65 0-5.05 1.09-6.77 2.83L2 7v10h10l-3.86-3.86A6.49 6.49 0 0 1 18.5 16h2A8.5 8.5 0 0 0 12.5 8Z",
  tag: "M20.59 13.41 11 3.83A2.98 2.98 0 0 0 8.88 3H4a1 1 0 0 0-1 1v4.88c0 .8.32 1.56.88 2.12l9.59 9.59a2 2 0 0 0 2.83 0l4.29-4.29a2 2 0 0 0 0-2.89ZM7.5 8A1.5 1.5 0 1 1 7.5 5a1.5 1.5 0 0 1 0 3Z",
  support: "M12 2a8 8 0 0 0-8 8v7a3 3 0 0 0 3 3h2v-8H6v-2a6 6 0 0 1 12 0v2h-3v8h2a3 3 0 0 0 3-3v-7a8 8 0 0 0-8-8Zm-2 18h4v2h-4z",
  people: "M16 11a4 4 0 1 0-3.46-6A5.98 5.98 0 0 1 14 9c0 .72-.13 1.4-.36 2.03.72.6 1.5.97 2.36.97Zm-8 0a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0 2c-3.33 0-6 1.67-6 3.75V20h12v-3.25C14 14.67 11.33 13 8 13Zm8 .25c-.45 0-.9.03-1.32.1A4.2 4.2 0 0 1 16 16.75V20h6v-3.25c0-2.08-2.67-3.5-6-3.5Z",
  product: "M21 7.5 12 2 3 7.5V18l9 5 9-5V7.5ZM12 4.3l5.9 3.3L12 11 6.1 7.6 12 4.3ZM5 9.3l6 3.4v7.5l-6-3.3V9.3Zm8 10.9v-7.5l6-3.4v7.6l-6 3.3Z",
  clock: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm1 5v5.4l4 2.4-1 1.7-5-3V7h2Z",
  orders: "M19 2H5c-1.1 0-2 .9-2 2v18l3-1.5L9 22l3-1.5 3 1.5 3-1.5 3 1.5V4c0-1.1-.9-2-2-2Zm-2 14H7v-2h10v2Zm0-4H7v-2h10v2Zm0-4H7V6h10v2Z",
  bell: "M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2Zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4a1.5 1.5 0 0 0-3 0v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2Z",
  star: "m12 17.27 5.18 3.13-1.64-7.03L21 8.64l-7.19-.61L12 1.4 9.19 8.03 2 8.64l5.46 4.73-1.64 7.03L12 17.27Z",
  edit: "M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25Zm17.71-10.04a1 1 0 0 0 0-1.41l-2.51-2.51a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 2-1.66Z",
  delete: "M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12ZM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4Z",
  check: "M9 16.17 4.83 12 3.41 13.41 9 19l12-12-1.41-1.41z",
  arrow: "M12 4 10.59 5.41 16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8-8-8Z",
  mail: "M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2Zm0 3-8 5-8-5V6l8 5 8-5v1Z",
  linkedin: "M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2ZM8.34 18H5.67V9.4h2.67V18ZM7 8.23a1.55 1.55 0 1 1 0-3.1 1.55 1.55 0 0 1 0 3.1ZM18.33 18h-2.66v-4.18c0-1-.02-2.29-1.4-2.29-1.4 0-1.62 1.1-1.62 2.22V18H10V9.4h2.55v1.18h.04a2.8 2.8 0 0 1 2.52-1.39c2.69 0 3.19 1.77 3.19 4.07V18Z",
  close: "M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12 19 6.41Z",
  quote: "M6 17h4l2-4V7H4v6h4l-2 4Zm10 0h4l2-4V7h-8v6h4l-2 4Z",
  shield: "M12 1 3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4Zm-1 16-4-4 1.41-1.41L11 14.17l5.59-5.59L18 10l-7 7Z",
  code: "m8.7 16.6-4.6-4.6 4.6-4.6L7.3 6 1.3 12l6 6 1.4-1.4Zm6.6 0 4.6-4.6-4.6-4.6L16.7 6l6 6-6 6-1.4-1.4ZM14.7 3l-4 18h-2l4-18h2Z",
  trend: "M3 17.5 9.5 11l4 4L22 6.5V11h2V3h-8v2h4.6l-9.1 9.1-4-4L1.5 16 3 17.5Z",
  palette: "M12 3a9 9 0 1 0 0 18h1.5a2.5 2.5 0 0 0 1.9-4.1c-.6-.7-.1-1.9.9-1.9H19a2 2 0 0 0 2-2A10 10 0 0 0 12 3Zm-4 10a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm2-4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm4 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm3 4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Z",
  phone: "M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.02-.24c1.12.37 2.33.57 3.57.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.61 21 3 13.39 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1.02l-2.2 2.2Z",
  download: "M19 9h-4V3H9v6H5l7 7 7-7Zm-14 9v2h14v-2H5Z",
  copy: "M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1Zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2Zm0 16H8V7h11v14Z",
  pin: "M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z",
  grid: "M3 3h8v8H3V3Zm10 0h8v8h-8V3ZM3 13h8v8H3v-8Zm10 0h8v8h-8v-8Z",
  add: "M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2Z",
  share: "M18 16.08c-.76 0-1.44.3-1.96.77l-7.12-4.14a3.27 3.27 0 0 0 0-1.42l7.05-4.11A3 3 0 1 0 15 5c0 .24.03.47.08.69L8.03 9.8a3 3 0 1 0 0 4.4l7.12 4.15A3 3 0 1 0 18 16.08Z",
  warning: "M1 21h22L12 2 1 21Zm12-3h-2v-2h2v2Zm0-4h-2v-4h2v4Z",
  search: "M15.5 14h-.79l-.28-.27A6.5 6.5 0 1 0 14 15.5l.27.28v.79l5 5L21 20.5l-5.5-5.5Zm-5 0A4.5 4.5 0 1 1 10.5 5a4.5 4.5 0 0 1 0 9Z",
  info: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm1 15h-2v-6h2v6Zm0-8h-2V7h2v2Z",
  storefront: "M20 4H4v2L2 13v2h2v5h16v-5h2v-2l-2-7V4Zm-2 14H6v-3h12v3Zm-14-5 1.43-5h11.14L18 13H4Z",
  building: "M12 7V3L2 8v13h20V8L12 3v4Zm-4 11H6v-2h2v2Zm0-4H6v-2h2v2Zm4 4h-2v-2h2v2Zm0-4h-2v-2h2v2Zm0-4h-2V8h2v2Zm6 8h-2v-2h2v2Zm0-4h-2v-2h2v2Z",
  tune: "M3 6h8m4 0h6M3 12h3m4 0h11M3 18h10m4 0h4M11 3v6m-5 0v6m7 0v6",
};

const aliases = {
  vision: "vision", values: "heart", heart: "heart", payments: "payment", pay: "payment", delivery: "delivery", tune: "tune",
  sellers: "store", seller: "store", store: "store", returns: "returns", prices: "tag", support: "support", customers: "people", users: "people", community: "people", creator: "people",
  products: "product", box: "product", clock: "clock", check: "check", arrow: "arrow", chevron: "arrow", mail: "mail", phone: "phone", linkedin: "linkedin", x: "close", quote: "quote", shield: "shield", code: "code", growth: "trend", design: "palette", download: "download", copy: "copy", pin: "pin", grid: "grid", split: "share", warn: "warning", search: "search", address: "pin", track: "delivery", confirm: "check", chat: "support", wishlist: "heart", info: "info", business: "building", whatsapp: "support", other: "pin", home: "store", work: "building", edit: "edit", trash: "delete", plus: "add", empty: "product", pay: "payment", cart: "product", cross: "close", deliveries: "delivery", shopping: "product", account: "people", user: "people", service: "support", company: "building", vendor: "store", categories: "grid", buy: "product", shipping: "delivery", contact: "phone", about: "info", press: "store", affiliates: "share", guides: "product", terms: "shield", profile: "people", saved: "product", alerts: "bell", sell: "store", dashboard: "trend", vendorHelp: "support", joinVendor: "people", fashion: "product", beauty: "palette", health: "shield", phones: "phone", computers: "product", allCategories: "grid", secure: "shield", fastDelivery: "delivery", quality: "star", payment: "payment", orders: "orders", return: "returns", returnIcon: "returns",
};

export default function MarketplaceIcon({ type, className = "h-5 w-5" }) {
  const glyph = glyphs[aliases[type] || type] || glyphs.product;
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d={glyph} />
    </svg>
  );
}
