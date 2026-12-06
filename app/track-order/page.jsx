'use client'

import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useAppContext } from "@/context/AppContext";
import { CUSTOMER_TRACKING_STEPS, getCustomerTrackingStepIndex } from "@/lib/orderTracking";
import { isTerminalOrderStatus } from "@/lib/orderLifecycle";
import { getOrderStatusBadgeClass, getOrderStatusDisplay } from "@/lib/orderUi";
import Skeleton from "@/components/Skeleton";

const formatDateTime = (value) => {
  if (!value) return "Just now";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Just now";
  return date.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
};

const OrderCode = ({ order }) => `#${String(order?._id || "").slice(-8).toUpperCase()}`;

const TrackOrderPage = () => {
  const { authReady, user, getToken, navigate, formatCurrency } = useAppContext();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrderId, setSelectedOrderId] = useState("");

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      navigate("/sign-in?redirect_url=/track-order");
      return;
    }

    const fetchOrders = async () => {
      try {
        setLoading(true);
        const token = await getToken();
        const { data } = await axios.get("/api/order/list", {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (data.success) {
          const nextOrders = data.orders || [];
          setOrders(nextOrders);
          setSelectedOrderId((current) => current || nextOrders.find((order) => !isTerminalOrderStatus(order.status))?._id || nextOrders[0]?._id || "");
        } else {
          toast.error(data.message || "Unable to load orders");
        }
      } catch (error) {
        toast.error(error?.response?.data?.message || error.message || "Unable to load orders");
      } finally {
        setLoading(false);
      }
    };

    void fetchOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user]);

  const selectedOrder = useMemo(
    () => orders.find((order) => order._id === selectedOrderId) || orders[0] || null,
    [orders, selectedOrderId]
  );

  const currentStepIndex = selectedOrder ? getCustomerTrackingStepIndex(selectedOrder.status) : -1;
  const events = (selectedOrder?.trackingEvents || []).slice().reverse();

  return (
    <>
      <Navbar hideMobileHeader mobilePageTitle="Track Order" showMobilePageSearch={false} mobilePageHeaderVariant="compact" />
      <main className="min-h-screen bg-[#fffaf6] px-3 pb-10 pt-4 sm:px-6 md:px-10">
        <div className="mx-auto max-w-6xl">
          <header className="reveal-up relative isolate overflow-hidden rounded-[1.5rem] bg-gradient-to-br from-[#fff0e2] via-[#fff8f2] to-[#ffe3ce] p-5 text-[#17243a] shadow-[0_12px_30px_rgba(206,99,27,0.12)] md:p-7">
            <span aria-hidden="true" className="pointer-events-none absolute -right-8 -top-12 -z-10 h-40 w-40 rounded-full bg-[#ffb579]/25 blur-2xl" />
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#e85c08]">Live order tracking</p>
            <div className="mt-2 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <h1 className="text-2xl font-black tracking-tight text-[#17243a] md:text-4xl">Follow every handoff</h1>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-[#606b7e]">
                  See where your order is, who is handling it, and what changed most recently.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate("/my-orders")}
                className="w-fit rounded-full bg-gradient-to-r from-[#ff7a1a] to-[#f36a0a] px-5 py-2.5 text-xs font-bold text-white shadow-[0_5px_14px_rgba(243,106,10,0.24)] transition hover:brightness-105"
              >
                View all orders
              </button>
            </div>
          </header>

          {loading ? (
            <section className="mt-4 grid items-start gap-4 lg:grid-cols-[19rem_minmax(0,1fr)]" aria-busy="true" aria-label="Loading order tracking">
              <div className="rounded-2xl bg-white p-3 shadow-[0_7px_22px_rgba(23,36,58,0.055)]">
                <Skeleton className="h-3 w-16 rounded-full" />
                <div className="mt-3 space-y-2">{[0, 1, 2].map((item) => <div key={item} className="rounded-xl bg-[#fffaf6] p-3"><Skeleton className="h-4 w-28 rounded-full" /><Skeleton className="mt-2 h-3 w-20 rounded-full" /></div>)}</div>
              </div>
              <div className="rounded-2xl bg-white p-4 shadow-[0_7px_22px_rgba(23,36,58,0.055)] sm:p-5">
                <div className="flex items-center justify-between gap-3"><div className="space-y-2"><Skeleton className="h-5 w-36 rounded-full" /><Skeleton className="h-3 w-24 rounded-full" /></div><Skeleton className="h-7 w-20 rounded-full bg-[#fff0e5]" /></div>
                <Skeleton className="mt-5 h-20 w-full rounded-xl bg-[#fffaf6]" />
                <div className="mt-5 space-y-4">{[0, 1, 2, 3].map((item) => <div key={item} className="flex gap-3"><Skeleton className="h-8 w-8 shrink-0 rounded-full bg-[#fff0e5]" /><div className="flex-1 space-y-2"><Skeleton className="h-4 w-32 rounded-full" /><Skeleton className="h-3 w-4/5 rounded-full" /></div></div>)}</div>
              </div>
            </section>
          ) : !orders.length ? (
            <section className="mt-4 rounded-2xl bg-white p-8 text-center shadow-sm">
              <p className="text-sm font-semibold text-gray-900">No orders to track yet</p>
              <button type="button" onClick={() => navigate("/all-products")} className="mt-3 rounded-full bg-orange-600 px-5 py-2.5 text-xs font-bold text-white">
                Start shopping
              </button>
            </section>
          ) : (
            <section className="mt-4 grid items-start gap-4 lg:grid-cols-[19rem_minmax(0,1fr)]">
              <aside className="reveal-up min-w-0 rounded-2xl bg-white p-3 shadow-sm">
                <h2 className="px-1 text-xs font-black uppercase tracking-[0.12em] text-gray-400">Orders</h2>
                {/* Horizontal rail on small screens so the detail panel stays reachable; vertical list from lg up. */}
                <div className="scrollbar-none mt-2 flex gap-2 overflow-x-auto pb-1 lg:block lg:space-y-1.5 lg:overflow-x-visible lg:pb-0">
                  {orders.map((order) => (
                    <button
                      key={order._id}
                      type="button"
                      aria-pressed={selectedOrder?._id === order._id}
                      onClick={() => setSelectedOrderId(order._id)}
                      className={`w-56 shrink-0 rounded-xl p-3 text-left transition lg:w-full ${selectedOrder?._id === order._id ? "bg-gradient-to-br from-[#ff7a1a] to-[#f36a0a] text-white shadow-[0_8px_20px_rgba(243,106,10,0.24)]" : "bg-[#fffaf6] text-gray-800 hover:bg-orange-50"}`}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold"><OrderCode order={order} /></span>
                        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${selectedOrder?._id === order._id ? "bg-white/15 text-white" : getOrderStatusBadgeClass(order.status)}`}>
                          {getOrderStatusDisplay(order.status)}
                        </span>
                      </span>
                      <span className="mt-1 block truncate text-[11px] opacity-70">{order.items?.[0]?.product?.name || "Order items"}</span>
                    </button>
                  ))}
                </div>
              </aside>

              <article className="reveal-up min-w-0 rounded-2xl bg-white p-4 shadow-sm md:p-5">
                <div className="flex flex-col gap-3 border-b border-gray-100 pb-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-orange-600"><OrderCode order={selectedOrder} /></p>
                    <h2 className="mt-1 truncate text-lg font-black text-gray-950 sm:text-xl">{selectedOrder.items?.[0]?.product?.name || "Your order"}</h2>
                    <p className="mt-1 text-xs text-gray-500">{formatDateTime(selectedOrder.date)} · {selectedOrder.deliveryModeLabel}</p>
                  </div>
                  <div className="flex shrink-0 items-center justify-between gap-3 rounded-xl bg-gray-50 px-4 py-3 sm:block sm:text-right">
                    <p className="text-[11px] text-gray-500">Total</p>
                    <p className="text-lg font-black text-gray-950">{formatCurrency(selectedOrder.amount)}</p>
                  </div>
                </div>

                {/* flex-1 keeps the bar full-width for any number of steps, at every breakpoint. */}
                <div className="mt-5 flex gap-1.5 sm:gap-3">
                  {CUSTOMER_TRACKING_STEPS.map((step, index) => {
                    const isDone = index <= currentStepIndex && selectedOrder.status !== "CANCELLED";
                    return (
                      <div key={step.label} className="min-w-0 flex-1">
                        <div className={`h-1 rounded-full ${isDone ? "bg-orange-600" : "bg-gray-200"}`} />
                        <p className={`mt-2 text-[10px] font-bold leading-tight sm:text-[11px] ${isDone ? "text-gray-950" : "text-gray-400"}`}>{step.label}</p>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-6 grid gap-4 xl:grid-cols-[minmax(0,1fr)_16rem]">
                  <div>
                    <h3 className="text-sm font-black text-gray-950">Tracking activity</h3>
                    <div className="mt-3 space-y-3">
                      {events.length ? events.map((event) => (
                        <div key={event.id || `${event.title}-${event.timestamp}`} className="flex gap-3">
                          <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-orange-500 shadow-[0_0_0_5px_rgba(234,88,12,0.12)]" />
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-gray-950">{event.title}</p>
                            <p className="mt-0.5 text-xs leading-5 text-gray-600">{event.description}</p>
                            <p className="mt-1 text-[11px] text-gray-400">{formatDateTime(event.timestamp)}</p>
                          </div>
                        </div>
                      )) : (
                        <p className="text-sm text-gray-500">No tracking activity yet.</p>
                      )}
                    </div>
                  </div>

                  <aside className="min-w-0 rounded-2xl bg-gray-50 p-4">
                    <h3 className="text-sm font-black text-gray-950">Delivery details</h3>
                    <div className="mt-3 space-y-3 break-words text-xs text-gray-600">
                      <p><span className="font-bold text-gray-950">Seller:</span> {selectedOrder.seller?.name || "Seller"}</p>
                      <p><span className="font-bold text-gray-950">Rider:</span> {selectedOrder.rider?.name || "Not assigned yet"}</p>
                      <p><span className="font-bold text-gray-950">Address:</span> {[selectedOrder.address?.area, selectedOrder.address?.city, selectedOrder.address?.state].filter(Boolean).join(", ") || "Pickup or address pending"}</p>
                    </div>
                  </aside>
                </div>
              </article>
            </section>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
};

export default TrackOrderPage;
