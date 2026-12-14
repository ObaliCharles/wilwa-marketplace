"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function AdminBuyerRequestDetail({ id }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () => fetch(`/api/admin/buyer-requests/${id}`).then(async (response) => {
    const result = await response.json();
    if (!response.ok) throw new Error(result.message);
    setData(result);
    setError("");
  }).catch((loadError) => setError(loadError.message));

  useEffect(() => { load(); }, [id]);

  const patch = async (payload) => {
    setBusy(true);
    try {
      const response = await fetch("/api/admin/buyer-requests", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, ...payload }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message);
      await load();
    } catch (actionError) { setError(actionError.message); } finally { setBusy(false); }
  };

  if (!data) return <main className="min-h-screen bg-[#fffdfb] p-5"><div className="mx-auto max-w-5xl">{error || "Loading request…"}</div></main>;
  const item = data.request;
  return <main className="min-h-screen bg-[#fffdfb] px-3 py-6 sm:px-5"><div className="mx-auto max-w-5xl">
    <Link href="/admin/second-hand" className="text-sm font-bold text-orange-700">← Public Buyer Requests</Link>
    <header className="mt-4 flex flex-wrap items-start justify-between gap-3 rounded-2xl border bg-white p-4"><div><h1 className="text-2xl font-black text-[#17243a]">{item.title}</h1><p className="mt-1 text-sm text-gray-600">{item.category} · {item.location} · {item.status}</p><p className="mt-1 font-bold text-orange-700">Up to UGX {Number(item.maximumBudget).toLocaleString()}</p></div><div className="flex gap-2">{item.status === "OPEN" ? <button disabled={busy} onClick={() => patch({ action: "suspend" })} className="min-h-9 rounded-full border px-3 text-xs font-bold">Suspend</button> : null}{item.status === "SUSPENDED" ? <button disabled={busy} onClick={() => patch({ action: "restore" })} className="min-h-9 rounded-full border px-3 text-xs font-bold">Restore</button> : null}{["OPEN", "OFFER_ACCEPTED", "SUSPENDED"].includes(item.status) ? <button disabled={busy} onClick={() => patch({ action: "close" })} className="min-h-9 rounded-full border px-3 text-xs font-bold">Close</button> : null}{item.status === "OFFER_ACCEPTED" ? <button disabled={busy} onClick={() => patch({ action: "fulfill" })} className="min-h-9 rounded-full bg-emerald-600 px-3 text-xs font-bold text-white">Mark fulfilled</button> : null}</div></header>
    {error ? <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}
    <div className="mt-4 grid gap-4 md:grid-cols-2"><section className="rounded-2xl border bg-white p-4"><h2 className="font-bold">Request details</h2><p className="mt-2 whitespace-pre-wrap text-sm leading-6">{item.description}</p><p className="mt-2 text-sm">Minimum: {item.minimumBudget ? `UGX ${Number(item.minimumBudget).toLocaleString()}` : "Not specified"} · Condition: {item.preferredCondition}</p><p className="mt-1 text-sm">Expires {new Date(item.expiresAt).toLocaleString()} · {item.offerCount} offers</p>{item.additionalRequirements ? <p className="mt-2 rounded-xl bg-[#fff8f2] p-3 text-sm">Requirements: {item.additionalRequirements}</p> : null}<div className="mt-3 grid grid-cols-4 gap-2">{item.images.map((image) => <img key={image} src={image} alt="Request reference" className="aspect-square rounded-lg object-cover" />)}</div></section>
      <section className="rounded-2xl border bg-white p-4"><h2 className="font-bold">Buyer</h2><p className="mt-2 text-sm">{data.buyer?.name}</p><p className="text-sm text-gray-600">{data.buyer?.email} · {data.buyer?.phoneNumber}</p><h3 className="mt-5 border-t pt-4 font-bold">Request history</h3><ol className="mt-2 space-y-2">{item.statusHistory.map((event, index) => <li key={`${event.at}-${index}`} className="text-xs text-gray-600">{event.from || "Created"} → {event.to} · {new Date(event.at).toLocaleString()} · {event.note}</li>)}</ol></section></div>
    {data.reports?.length ? <section className="mt-4 rounded-2xl border bg-white p-4"><h2 className="font-bold">Reports ({data.reports.length})</h2><div className="mt-3 space-y-2">{data.reports.map((report) => <article key={report._id} className="rounded-xl bg-[#fbfcfe] p-3"><p className="text-sm font-bold">{report.reason} · {report.status}</p><p className="mt-1 text-sm text-gray-600">{report.details || "No additional details"}</p>{report.status === "OPEN" ? <div className="mt-2 flex flex-wrap gap-2">{[["review-report", "Mark reviewed"], ["dismiss-report", "Dismiss"], ["uphold-report", "Uphold report"]].map(([action, label]) => <button key={action} disabled={busy} onClick={() => patch({ action, reportId: report._id })} className="min-h-9 rounded-full border px-3 text-xs font-bold">{label}</button>)}</div> : report.adminNotes ? <p className="mt-1 text-xs text-gray-500">Admin note: {report.adminNotes}</p> : null}</article>)}</div></section> : null}
    <section className="mt-4"><h2 className="text-lg font-black">Offers ({data.offers.length})</h2><div className="mt-3 grid gap-3 md:grid-cols-2">{data.offers.map((offer) => <article key={offer._id} className="rounded-2xl border bg-white p-4"><p className="font-bold">{offer.seller?.businessName || offer.seller?.name} · {offer.status}</p><p className="text-xs text-gray-500">{offer.seller?.email} · {offer.seller?.phoneNumber}</p><p className="mt-2 font-black text-orange-700">UGX {Number(offer.offeredPrice).toLocaleString()}</p><p className="mt-1 text-sm">{offer.description}</p><p className="mt-1 text-xs text-gray-500">{offer.condition} · {offer.availability}</p></article>)}</div></section>
  </div></main>;
}
