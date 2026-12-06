'use client'

import React from "react";
import MarketplaceIcon from "@/components/MarketplaceIcon";
import { CartIcon } from "@/assets/assets";
import { useAppContext } from "@/context/AppContext";

// Every step below describes what the app actually does today. Cash and
// mobile money are both collected on delivery, orders split per seller, and
// the return window is the 7 days enforced in lib/orderLifecycle.
const Icon = ({ type, className = "h-5 w-5" }) => type === "cart" ? <CartIcon className={className} /> : <MarketplaceIcon type={type} className={className} />;

const steps = [
  {
    icon: "search",
    title: "Find what you need",
    body: "Search by product, brand or category from the top bar, or browse Categories. Filters let you narrow by price, brand, rating and condition.",
    cta: { label: "Browse products", href: "/all-products" },
  },
  {
    icon: "cart",
    title: "Add it to your cart",
    body: "Pick your options on the product page and tap Add to Cart. Your cart is saved to your account, so it follows you between phone and desktop.",
    cta: { label: "Open cart", href: "/cart" },
  },
  {
    icon: "address",
    title: "Choose delivery or pickup",
    body: "At checkout, pick a saved address and choose Delivery or Pickup. Delivery fees are calculated from how far the seller is from your area, so pickup is always free.",
    cta: { label: "Manage addresses", href: "/address-book" },
  },
  {
    icon: "pay",
    title: "Pay on delivery",
    body: "Choose Cash on Delivery and pay the rider in cash when your order reaches you. Nothing is charged when you place it.",
    cta: { label: "Payment methods", href: "/payment-methods" },
  },
  {
    icon: "track",
    title: "Track it to your door",
    body: "Follow your order in My Orders through Placed, Accepted, Processing, Ready, Out for delivery and Delivered. Rider contact appears once they accept the job.",
    cta: { label: "Track order", href: "/track-order" },
  },
  {
    icon: "confirm",
    title: "Confirm you received it",
    body: "Once the items are in your hands, tap Confirm received. That completes the order and lets you rate the seller.",
    cta: { label: "My orders", href: "/my-orders" },
  },
];

const goodToKnow = [
  {
    icon: "split",
    title: "One cart can become several orders",
    body: "If your cart holds items from different sellers, we split it into one order per seller so each can be prepared and delivered on its own timeline. You still check out once.",
  },
  {
    icon: "clock",
    title: "Delivery timing",
    body: "Most deliveries within a city arrive inside 24 hours. Orders travelling between regions usually take two to three days.",
  },
  {
    icon: "returns",
    title: "You have 7 days to return",
    body: "Request a return from the order page within 7 days of delivery. The seller reviews it, and approved returns are refunded through the way you paid.",
  },
];

const StepCard = ({ step, index, onNavigate }) => (
  <li
    style={{ "--reveal-delay": `${Math.min(index, 5) * 60}ms` }}
    className="reveal-up premium-card flex min-w-0 gap-3 p-4"
  >
    <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
      <Icon type={step.icon} />
      <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-orange-600 text-[10px] font-black text-white">
        {index + 1}
      </span>
    </span>

    <div className="min-w-0 flex-1">
      <h3 className="text-[13.5px] font-bold text-gray-950">{step.title}</h3>
      <p className="mt-1 text-[12.5px] leading-[19px] text-gray-600">{step.body}</p>
      <button
        type="button"
        onClick={() => onNavigate(step.cta.href)}
        className="mt-2 inline-flex items-center gap-1 text-[11.5px] font-bold text-orange-600 transition hover:gap-1.5 hover:text-orange-700"
      >
        {step.cta.label}
        <span aria-hidden="true">&rarr;</span>
      </button>
    </div>
  </li>
);

const ShoppingHelpPage = () => {
  const { navigate } = useAppContext();

  return (
    <main className="min-h-screen bg-[#fffaf6] pb-10">
      <section className="bg-gradient-to-br from-orange-600 via-orange-500 to-amber-500 px-4 pb-8 pt-7 text-white sm:px-6 md:pb-10 md:pt-10">
        <div className="mx-auto max-w-4xl">
          <h1 className="animate-page-enter text-[24px] font-black leading-tight tracking-tight md:text-[34px]">
            Shopping on Wilwa
          </h1>
          <p className="mt-2 max-w-2xl text-[12.5px] leading-5 text-white/85 md:text-[15px]">
            From finding a product to confirming delivery &mdash; here is exactly how it works.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-3 sm:px-6">
        <ol className="-mt-5 grid grid-cols-1 gap-3 md:-mt-6 md:grid-cols-2">
          {steps.map((step, index) => (
            <StepCard key={step.title} step={step} index={index} onNavigate={navigate} />
          ))}
        </ol>

        <section className="reveal-up premium-card mt-4 p-4">
          <h2 className="text-[15px] font-bold text-gray-950">Good to know</h2>
          <ul className="mt-3 space-y-3">
            {goodToKnow.map((item) => (
              <li key={item.title} className="flex min-w-0 gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gray-50 text-gray-600">
                  <Icon type={item.icon} className="h-[18px] w-[18px]" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-[12.5px] font-bold text-gray-950">{item.title}</h3>
                  <p className="mt-0.5 text-[12px] leading-[18px] text-gray-600">{item.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="reveal-up premium-card mt-3 flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
              <Icon type="chat" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[13.5px] font-bold text-gray-950">Still stuck on something?</h2>
              <p className="mt-0.5 text-[12px] leading-[17px] text-gray-500">
                Our team can look up your order and sort it with you.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={() => navigate("/help")}
              className="rounded-full bg-gray-100 px-4 py-2.5 text-[12px] font-bold text-gray-700 transition hover:bg-gray-200"
            >
              Help Center
            </button>
            <button
              type="button"
              onClick={() => navigate("/inbox?tab=support")}
              className="rounded-full bg-orange-600 px-4 py-2.5 text-[12px] font-bold text-white transition hover:bg-orange-700"
            >
              Chat with us
            </button>
          </div>
        </section>
      </div>
    </main>
  );
};

export default ShoppingHelpPage;
