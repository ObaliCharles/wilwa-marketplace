"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SecondHandIcon, SecondHandPageHeader, SecondHandStatus } from "@/components/second-hand/SecondHandUI";

const money = (value) => `UGX ${Number(value || 0).toLocaleString("en-UG")}`;

export default function SecondHandAdminRequestPage({ params }) {
  const [request, setRequest] = useState(null);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.resolve(params)
      .then(({ id }) => fetch(`/api/admin/second-hand/requests/${id}`))
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok || !data.success) throw new Error(data.message || "Could not load this request.");
        if (active) setRequest(data);
      })
      .catch((loadError) => active && setError(loadError.message));
    return () => { active = false; };
  }, [params]);

  const update = async (body) => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/second-hand/requests/${request.request._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not update this request.");
      setRequest((current) => ({ ...current, request: data.request }));
    } catch (updateError) {
      setError(updateError.message);
    } finally {
      setBusy(false);
    }
  };

  if (!request && !error) return <main className="min-h-screen bg-[#fffdfb] px-4 py-6"><div className="mx-auto max-w-5xl"><div className="h-24 animate-pulse rounded-3xl bg-orange-50" /><div className="mt-4 grid gap-4 md:grid-cols-2"><div className="h-72 animate-pulse rounded-3xl bg-white shadow-sm" /><div className="h-72 animate-pulse rounded-3xl bg-white shadow-sm" /></div></div></main>;

  if (error && !request) return <main className="min-h-screen bg-[radial-gradient(ellipse_at_100%_0%,rgba(255,122,26,0.08),transparent_32%),#fffdfb] px-4 py-8"><div className="mx-auto max-w-3xl"><Link href="/admin/second-hand" className="inline-flex min-h-10 items-center gap-2 text-sm font-bold text-orange-700"><SecondHandIcon type="arrow" className="h-4 w-4 rotate-180" />Second-Hand queue</Link><p role="alert" className="mt-5 rounded-2xl border border-red-100 bg-white p-5 text-sm text-red-700">{error}</p></div></main>;

  const current = request.request;
  const phoneLinks = (party, person) => person?.phoneNumber ? <div className="mt-3 flex flex-wrap gap-2"><a href={`tel:${person.phoneNumber}`} onClick={() => update({ action: "contact", party, method: "CALL", outcome: "Call link opened" })} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-gray-200 px-4 text-xs font-bold text-[#17243a] hover:border-orange-200 hover:bg-orange-50"><SecondHandIcon type="phone" className="h-4 w-4" />Call</a><a href={`https://wa.me/${person.phoneNumber.replace(/\D/g, "")}?text=${encodeURIComponent(`Hello, I’m contacting you about ${current.reference} on Wilwa.`)}`} target="_blank" rel="noreferrer" onClick={() => update({ action: "contact", party, method: "WHATSAPP", outcome: "WhatsApp link opened" })} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-gray-200 px-4 text-xs font-bold text-[#17243a] hover:border-orange-200 hover:bg-orange-50"><SecondHandIcon type="whatsapp" className="h-4 w-4" />WhatsApp</a></div> : <p className="mt-2 text-xs text-gray-500">No phone number on profile</p>;

  return <main className="min-h-screen bg-[radial-gradient(ellipse_at_100%_0%,rgba(255,122,26,0.08),transparent_32%),#fffdfb] px-3 py-5 sm:px-5 md:py-8"><div className="mx-auto max-w-5xl">
    <SecondHandPageHeader eyebrow="WILWA · ADMIN OPERATIONS" title={`Request ${current.reference}`} description="Coordinate this buyer and seller, record contact attempts and track the outcome." icon="orders" action={<Link href="/admin/second-hand" className="inline-flex min-h-10 items-center gap-2 rounded-full border border-gray-200 bg-white px-4 text-xs font-bold text-[#17243a] hover:border-orange-200 hover:bg-orange-50"><SecondHandIcon type="arrow" className="h-3.5 w-3.5 rotate-180" />Request queue</Link>} />
    {error ? <p role="alert" className="mb-4 rounded-2xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}
    <section className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[1.35rem] border border-orange-100 bg-white p-4 shadow-sm"><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#fff4e9] text-orange-600"><SecondHandIcon type="orders" className="h-5 w-5" /></span><div><p className="text-xs text-gray-500">Request value</p><p className="text-lg font-black text-[#e85c08]">{money(current.priceAtRequest)}</p></div></div><SecondHandStatus status={current.status} /></section>
    <div className="grid gap-4 md:grid-cols-2">
      <section className="rounded-[1.35rem] border border-[#f0ece8] bg-white p-4 shadow-sm sm:p-5"><h2 className="flex items-center gap-2 text-sm font-bold text-[#17243a]"><SecondHandIcon type="product" className="h-4 w-4 text-orange-600" />Listing</h2>{request.listing?.images?.[0] ? <img src={request.listing.images[0]} alt={request.listing.title || "Second-Hand item"} className="mt-3 aspect-[1.35] w-full rounded-2xl bg-orange-50 object-cover" /> : <div className="mt-3 flex aspect-[1.35] items-center justify-center rounded-2xl bg-orange-50 text-orange-300"><SecondHandIcon type="product" className="h-10 w-10" /></div>}<p className="mt-3 text-base font-bold text-[#17243a]">{request.listing?.title || "Listing unavailable"}</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-600">{request.listing?.description}</p>{request.listing?.imei ? <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-900">Admin-only IMEI: {request.listing.imei}</p> : null}</section>
      <section className="space-y-4 rounded-[1.35rem] border border-[#f0ece8] bg-white p-4 shadow-sm sm:p-5"><h2 className="flex items-center gap-2 text-sm font-bold text-[#17243a]"><SecondHandIcon type="people" className="h-4 w-4 text-orange-600" />People</h2>{[["Buyer", "BUYER", request.buyer], ["Seller", "SELLER", request.seller]].map(([label, party, person]) => <div key={party} className="rounded-2xl border border-gray-100 bg-[#fbfcfe] p-4"><h3 className="text-sm font-bold text-[#17243a]">{label} · {person?.name || "Unknown"}</h3><p className="mt-1 break-all text-xs text-gray-500">{person?.email || "No email"}{person?.phoneNumber ? ` · ${person.phoneNumber}` : ""}</p>{phoneLinks(party, person)}</div>)}<div><h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-500">Update status</h3><div className="flex flex-wrap gap-2">{["SELLER_CONTACTED", "SELLER_CONFIRMED", "COORDINATING", "COMPLETED", "DECLINED", "UNAVAILABLE"].map((status) => <button disabled={busy || current.status === status} key={status} onClick={() => update({ status })} className="min-h-10 rounded-full border border-gray-200 px-3 text-[10px] font-bold text-[#17243a] hover:border-orange-200 hover:bg-orange-50 disabled:opacity-50">{status.replaceAll("_", " ")}</button>)}</div></div></section>
    </div>
    <div className="mt-4 grid gap-4 md:grid-cols-2">
      <section className="rounded-[1.35rem] border border-[#f0ece8] bg-white p-4 shadow-sm sm:p-5"><h2 className="flex items-center gap-2 text-sm font-bold text-[#17243a]"><SecondHandIcon type="clock" className="h-4 w-4 text-orange-600" />Status timeline</h2>{current.statusHistory?.length ? <ol className="mt-4 space-y-4">{current.statusHistory.map((event, index) => <li key={`${event.to}-${index}`} className="relative flex gap-3"><span className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#fff4e9] text-orange-700"><SecondHandIcon type="check" className="h-3.5 w-3.5" /></span><div className="min-w-0 flex-1 border-b border-gray-100 pb-3"><p className="text-xs font-bold text-[#17243a]">{event.to.replaceAll("_", " ")}</p><p className="mt-1 text-[11px] text-gray-500">{new Date(event.at).toLocaleString()} · {event.role || "Admin"}</p>{event.note ? <p className="mt-1 text-xs text-gray-600">{event.note}</p> : null}</div></li>)}</ol> : <p className="mt-3 text-sm text-gray-500">No status updates recorded yet.</p>}</section>
      <section className="rounded-[1.35rem] border border-[#f0ece8] bg-white p-4 shadow-sm sm:p-5"><h2 className="flex items-center gap-2 text-sm font-bold text-[#17243a]"><SecondHandIcon type="edit" className="h-4 w-4 text-orange-600" />Private admin notes</h2><textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder="Add a private coordination note" className="mt-3 min-h-24 w-full rounded-2xl border border-gray-200 bg-[#fbfcfe] p-3 text-sm outline-none focus:border-orange-400" /><button disabled={!note.trim() || busy} onClick={() => update({ action: "note", note }).then(() => setNote("")).catch(() => {})} className="mt-2 inline-flex min-h-10 items-center gap-2 rounded-full bg-gradient-to-r from-[#ff7a1a] to-[#f36a0a] px-4 text-xs font-bold text-white disabled:opacity-50"><SecondHandIcon type="add" className="h-4 w-4" />Add note</button>{current.adminNotes?.length ? <div className="mt-4 space-y-2">{current.adminNotes.map((entry, index) => <p key={`${entry.createdAt || "note"}-${index}`} className="rounded-xl bg-[#fff8f2] p-3 text-xs leading-5 text-gray-700">{entry.note}</p>)}</div> : <p className="mt-3 text-xs text-gray-500">Private notes are visible to admins only.</p>}<h3 className="mt-5 border-t border-gray-100 pt-4 text-xs font-bold uppercase tracking-wider text-gray-500">Contact history</h3>{current.contactHistory?.length ? <div className="mt-2 space-y-2">{current.contactHistory.map((entry, index) => <p key={`${entry.createdAt || "contact"}-${index}`} className="rounded-xl bg-[#fbfcfe] p-3 text-xs text-gray-600">{entry.party} · {entry.method} · {entry.outcome}</p>)}</div> : <p className="mt-2 text-xs text-gray-500">No contact attempts recorded yet.</p>}</section>
    </div>
  </div></main>;
}
