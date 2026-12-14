"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SecondHandPageHeader } from "@/components/second-hand/SecondHandUI";

const conditions = [["NEW_UNUSED", "New / unused"], ["LIKE_NEW", "Like new"], ["GOOD", "Good"], ["FAIR", "Fair"], ["FOR_PARTS", "For parts"]];
const categories = ["Phones & Tablets", "Computers & Electronics", "Fashion", "Home & Living", "Appliances", "Audio", "Accessories", "Sports & Outdoors", "Other"];

export default function SecondHandSellerApplication() {
  const [form, setForm] = useState({ productName: "", category: categories[0], description: "", askingPrice: "", condition: "GOOD", location: "", images: [] });
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState(""); const [error, setError] = useState(""); const [requests, setRequests] = useState([]);
  useEffect(() => { fetch("/api/second-hand/seller-applications").then((response) => response.json()).then((result) => result.success && setRequests(result.requests || [])).catch(() => {}); }, []);
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const upload = async (files) => {
    setBusy(true); setError("");
    try {
      for (const file of Array.from(files).slice(0, 8 - form.images.length)) {
        const payload = new FormData(); payload.append("file", file);
        const response = await fetch("/api/second-hand/upload", { method: "POST", body: payload }); const result = await response.json();
        if (!response.ok) throw new Error(result.message || "Photo upload failed.");
        setForm((current) => ({ ...current, images: [...current.images, result.image] }));
      }
    } catch (uploadError) { setError(uploadError.message); } finally { setBusy(false); }
  };
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/second-hand/seller-applications", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, askingPrice: Number(form.askingPrice) }) });
      const result = await response.json(); if (!response.ok) throw new Error(result.message || "Unable to submit request.");
      setMessage("Your seller request was submitted. We’ll notify you when it has been reviewed."); setRequests((current) => [{ ...result.request, ...form, askingPrice: Number(form.askingPrice), createdAt: new Date().toISOString(), statusHistory: [{ to: "PENDING", at: new Date().toISOString() }] }, ...current]);
    } catch (submitError) { setError(submitError.message); } finally { setBusy(false); }
  };
  return <main className="min-h-screen bg-[#fffdfb] px-3 py-6 sm:px-5 md:py-9"><div className="mx-auto max-w-3xl"><Link href="/second-hand" className="mb-3 inline-flex min-h-9 items-center text-xs font-bold text-orange-700">← Second-Hand Market</Link><SecondHandPageHeader eyebrow="SELL ON WILWA" title="Request to sell an item" description="Share the item details for review. Approval lets you continue to create your marketplace listing." icon="sell" />
    {requests.length ? <section className="mb-4 rounded-2xl border border-gray-100 bg-white p-4"><h2 className="font-bold text-[#17243a]">Your seller requests</h2><div className="mt-3 space-y-3">{requests.map((request) => <article key={request._id} className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3"><div><p className="text-sm font-semibold">{request.productName}</p><p className="text-xs text-gray-500">Submitted {new Date(request.createdAt).toLocaleDateString()}{request.rejectionReason ? ` · ${request.rejectionReason}` : ""}</p></div><span className="rounded-full bg-[#fff4e9] px-3 py-1.5 text-xs font-bold text-orange-800">{request.status.replaceAll("_", " ")}</span>{request.status === "APPROVED" ? <Link href={`/second-hand/post?sellerRequestId=${request._id}`} className="text-xs font-bold text-orange-700">Create listing →</Link> : null}</article>)}</div></section> : null}
    {message ? <section className="rounded-2xl border border-emerald-100 bg-white p-6 text-sm text-emerald-800"><p>{message}</p><Link className="mt-4 inline-flex font-bold text-orange-700" href="/account/second-hand">View my Second-Hand account →</Link></section> : <form onSubmit={submit} className="space-y-4 rounded-3xl border border-orange-100 bg-white p-4 shadow-sm sm:p-6">
      <label className="block text-sm font-semibold">Product name<input required minLength={3} maxLength={100} value={form.productName} onChange={(e) => update("productName", e.target.value)} className="mt-1 min-h-11 w-full rounded-xl border px-3 font-normal" /></label>
      <div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm font-semibold">Category<select value={form.category} onChange={(e) => update("category", e.target.value)} className="mt-1 min-h-11 w-full rounded-xl border bg-white px-3 font-normal">{categories.map((value) => <option key={value}>{value}</option>)}</select></label><label className="block text-sm font-semibold">Condition<select value={form.condition} onChange={(e) => update("condition", e.target.value)} className="mt-1 min-h-11 w-full rounded-xl border bg-white px-3 font-normal">{conditions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label></div>
      <label className="block text-sm font-semibold">Asking price (UGX)<input required type="number" min="1" step="1" value={form.askingPrice} onChange={(e) => update("askingPrice", e.target.value)} className="mt-1 min-h-11 w-full rounded-xl border px-3 font-normal" /></label>
      <label className="block text-sm font-semibold">Product description<textarea required minLength={10} maxLength={4000} value={form.description} onChange={(e) => update("description", e.target.value)} className="mt-1 min-h-28 w-full rounded-xl border p-3 font-normal" /></label>
      <label className="block text-sm font-semibold">Location<input required maxLength={200} value={form.location} onChange={(e) => update("location", e.target.value)} placeholder="Area, district or city" className="mt-1 min-h-11 w-full rounded-xl border px-3 font-normal" /></label>
      <div><p className="text-sm font-semibold">Photos <span className="font-normal text-gray-500">(1–8)</span></p><input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy || form.images.length >= 8} onChange={(e) => upload(e.target.files)} className="mt-2 block w-full text-sm" /><div className="mt-3 grid grid-cols-4 gap-2">{form.images.map((image, index) => <img key={`${image}-${index}`} src={image} alt={`Item photo ${index + 1}`} className="aspect-square w-full rounded-xl object-cover" />)}</div></div>
      {error ? <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}<button disabled={busy} className="min-h-11 rounded-full bg-orange-600 px-6 text-sm font-bold text-white disabled:opacity-60">{busy ? "Please wait…" : "Submit for review"}</button>
    </form>}</div></main>;
}
