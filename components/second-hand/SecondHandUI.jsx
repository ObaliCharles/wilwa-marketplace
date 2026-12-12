import MarketplaceIcon from "@/components/MarketplaceIcon";

export function SecondHandIcon({ type, className = "h-5 w-5" }) {
  return <MarketplaceIcon type={type} className={className} />;
}

export function SecondHandPageHeader({ eyebrow = "WILWA · SECOND-HAND", title, description, icon = "product", action }) {
  return <header className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[1.5rem] border border-orange-100/80 bg-white/90 p-4 shadow-[0_8px_24px_rgba(23,36,58,0.045)] sm:p-5">
    <div className="flex min-w-0 items-center gap-3">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#fff0e5] to-[#ffe1ca] text-[#e85c08]"><SecondHandIcon type={icon} className="h-5 w-5" /></span>
      <div className="min-w-0"><p className="text-[9px] font-extrabold uppercase tracking-[.18em] text-orange-700">{eyebrow}</p><h1 className="mt-0.5 text-xl font-extrabold tracking-tight text-[#17243a] sm:text-2xl">{title}</h1>{description ? <p className="mt-1 max-w-2xl text-xs leading-5 text-[#737d8e] sm:text-[13px]">{description}</p> : null}</div>
    </div>
    {action ? <div className="w-full sm:w-auto">{action}</div> : null}
  </header>;
}

export function SecondHandStatus({ status }) {
  const tone = status === "ACTIVE" || status === "COMPLETED" ? "bg-emerald-50 text-emerald-700 ring-emerald-100" : status === "REJECTED" || status === "UNAVAILABLE" || status === "DECLINED" ? "bg-rose-50 text-rose-700 ring-rose-100" : status === "PENDING_APPROVAL" || status === "PENDING" ? "bg-amber-50 text-amber-800 ring-amber-100" : "bg-slate-100 text-slate-700 ring-slate-200";
  return <span className={`inline-flex min-h-6 items-center rounded-full px-2.5 text-[10px] font-bold ring-1 ring-inset ${tone}`}>{String(status || "UNKNOWN").replaceAll("_", " ")}</span>;
}

