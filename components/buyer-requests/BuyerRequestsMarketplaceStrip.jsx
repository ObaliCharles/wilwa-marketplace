"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const money = (value) => `UGX ${Number(value || 0).toLocaleString("en-UG")}`;

export default function BuyerRequestsMarketplaceStrip() {
  const [requests, setRequests] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/buyer-requests?limit=4")
      .then((response) => response.ok ? response.json() : null)
      .then((result) => {
        if (active) setRequests(result?.requests || []);
      })
      .catch(() => {})
      .finally(() => active && setLoaded(true));
    return () => { active = false; };
  }, []);

  return (
    <section aria-labelledby="buyer-requests-marketplace-title" className="mb-6 rounded-3xl border border-orange-100 bg-gradient-to-r from-[#fff6ef] via-white to-[#fffaf6] p-4 sm:p-5">
      <header className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-orange-600">Buyer requests</p>
          <h2 id="buyer-requests-marketplace-title" className="mt-1 text-lg font-black text-[#17243a]">People are looking for</h2>
          <p className="mt-1 text-xs text-gray-600">Have something they need? Send an offer.</p>
        </div>
        <Link href="/buyer-requests" className="inline-flex min-h-9 items-center rounded-full border border-orange-200 bg-white px-4 text-xs font-bold text-orange-700">Browse all requests</Link>
      </header>

      {requests.length ? (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {requests.map((request) => (
            <Link key={request._id} href={`/buyer-requests/${request._id}`} className="flex min-w-0 items-center gap-3 rounded-2xl border border-gray-100 bg-white p-3 transition hover:border-orange-200 hover:shadow-sm">
              {request.images?.[0] ? <img src={request.images[0]} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" /> : <span aria-hidden="true" className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-2xl text-orange-500">⌕</span>}
              <span className="min-w-0"><span className="block truncate text-sm font-bold text-[#17243a]">{request.title}</span><span className="mt-1 block truncate text-[11px] text-gray-500">{request.category} · {request.location}</span><span className="mt-1 block text-xs font-extrabold text-orange-700">Up to {money(request.maximumBudget)}</span></span>
            </Link>
          ))}
        </div>
      ) : loaded ? (
        <div className="rounded-2xl border border-dashed border-orange-200 bg-white/80 px-4 py-5 text-center">
          <p className="text-sm font-semibold text-[#17243a]">No open requests yet.</p>
          <Link href="/buyer-requests/post" className="mt-1 inline-block text-xs font-bold text-orange-700 underline">Post the first request</Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4" aria-label="Loading buyer requests">
          {Array.from({ length: 4 }, (_, index) => <div key={index} className="h-20 animate-pulse rounded-2xl bg-white" />)}
        </div>
      )}
    </section>
  );
}
