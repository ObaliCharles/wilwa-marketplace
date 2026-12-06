import Skeleton from "@/components/Skeleton";

const HeaderSkeleton = ({ search = false }) => (
  <div className="sticky top-0 z-30 bg-white/95 px-3 pb-2 pt-2 shadow-[0_5px_18px_rgba(23,36,58,0.045)] backdrop-blur sm:px-5">
    <div className="mx-auto flex h-10 max-w-7xl items-center justify-between gap-3">
      <Skeleton className="h-9 w-9 shrink-0 rounded-full bg-[#f7f4f1]" />
      <Skeleton className="h-5 w-28 rounded-full" />
      <div className="flex shrink-0 items-center gap-2">
        <Skeleton className="h-9 w-9 rounded-full bg-[#f7f4f1]" />
        <Skeleton className="h-9 w-9 rounded-full bg-[#f7f4f1]" />
      </div>
    </div>
    {search && <Skeleton className="mx-auto mt-2 h-11 max-w-7xl rounded-full bg-[#faf8f6]" />}
  </div>
);

const HomeHeaderSkeleton = () => (
  <div className="sticky top-0 z-30 bg-white/95 px-3 pb-2 pt-2 shadow-[0_5px_18px_rgba(23,36,58,0.045)] backdrop-blur sm:px-5">
    <div className="mx-auto flex h-10 max-w-7xl items-center gap-3">
      <Skeleton className="h-9 w-9 shrink-0 rounded-full bg-[#f7f4f1]" />
      <Skeleton className="h-6 w-28 rounded-full" />
      <div className="ml-auto flex gap-2"><Skeleton className="h-9 w-9 rounded-full bg-[#f7f4f1]" /><Skeleton className="h-9 w-9 rounded-full bg-[#f7f4f1]" /></div>
    </div>
    <Skeleton className="mx-auto mt-2 h-11 max-w-7xl rounded-full bg-[#faf8f6]" />
  </div>
);

const BottomDockSkeleton = () => (
  <div className="fixed inset-x-3 bottom-2 z-40 rounded-full bg-white/95 px-3 py-2 shadow-[0_8px_28px_rgba(23,36,58,0.12)] backdrop-blur md:hidden">
    <div className="grid h-12 grid-cols-5 items-center gap-2">
      {[0, 1, 2, 3, 4].map((item) => (
        <Skeleton key={item} className={`${item === 2 ? "mx-auto h-12 w-12 rounded-full bg-[#ffe4d2]" : "mx-auto h-8 w-8 rounded-xl bg-[#f7f4f1]"}`} />
      ))}
    </div>
  </div>
);

const Shell = ({ children, narrow = false, search = false, dock = false }) => (
  <div className="min-h-screen bg-[radial-gradient(ellipse_at_100%_0%,rgba(255,122,26,0.07),transparent_32%),#fffdfb]" aria-busy="true" aria-label="Loading page">
    <HeaderSkeleton search={search} />
    <main className={`mx-auto px-3 pb-24 pt-4 sm:px-6 md:pb-10 md:pt-6 ${narrow ? "max-w-3xl" : "max-w-7xl"}`}>{children}</main>
    {dock && <BottomDockSkeleton />}
  </div>
);

export const EditorialPageSkeleton = () => (
  <Shell>
    <Skeleton className="h-3 w-24 rounded-full bg-[#ffe7d6]" />
    <Skeleton className="mt-3 h-8 w-3/4 max-w-xl rounded-xl" />
    <Skeleton className="mt-3 h-4 w-full max-w-2xl rounded-full" />
    <Skeleton className="mt-2 h-4 w-4/5 max-w-xl rounded-full" />
    <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {[0, 1, 2].map((item) => <div key={item} className="rounded-2xl bg-white p-4 shadow-[0_7px_22px_rgba(23,36,58,0.05)]"><Skeleton className="h-9 w-9 rounded-xl bg-[#fff0e5]" /><Skeleton className="mt-4 h-4 w-3/4 rounded-full" /><Skeleton className="mt-3 h-3 w-full rounded-full" /><Skeleton className="mt-2 h-3 w-4/5 rounded-full" /></div>)}
    </div>
    <div className="mt-5 rounded-2xl bg-white p-5 shadow-[0_7px_22px_rgba(23,36,58,0.05)]"><Skeleton className="h-5 w-40 rounded-full" />{[0, 1, 2, 3].map((item) => <Skeleton key={item} className={`mt-4 h-3 rounded-full ${item === 2 ? "w-4/5" : "w-full"}`} />)}</div>
  </Shell>
);

export const CategoryPageSkeleton = () => (
  <Shell search dock>
    <div className="grid gap-4 md:grid-cols-[13rem_minmax(0,1fr)]">
      <div className="hidden space-y-2 md:block">{Array.from({ length: 8 }).map((_, item) => <Skeleton key={item} className="h-11 w-full rounded-xl" />)}</div>
      <div className="min-w-0">
        <Skeleton className="h-6 w-36 rounded-xl" />
        <div className="scrollbar-none mt-4 flex gap-2 overflow-hidden pb-1">{Array.from({ length: 6 }).map((_, item) => <Skeleton key={item} className="h-[6.5rem] w-[5.5rem] shrink-0 rounded-2xl bg-[#fff0e5]" />)}</div>
        <div className="mt-6 flex items-center justify-between"><Skeleton className="h-5 w-32 rounded-full" /><Skeleton className="h-4 w-14 rounded-full bg-[#fff0e5]" /></div>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">{Array.from({ length: 8 }).map((_, item) => <div key={item} className="rounded-2xl bg-white p-2.5 shadow-[0_7px_22px_rgba(23,36,58,0.05)]"><Skeleton className="aspect-square w-full rounded-xl bg-[#faf8f6]" /><Skeleton className="mt-3 h-3.5 w-4/5 rounded-full" /><Skeleton className="mt-2 h-3 w-2/5 rounded-full" /><div className="mt-3 flex justify-between"><Skeleton className="h-4 w-16 rounded-full" /><Skeleton className="h-8 w-8 rounded-full bg-[#fff0e5]" /></div></div>)}</div>
      </div>
    </div>
  </Shell>
);

export const FormPageSkeleton = ({ payment = false }) => (
  <Shell narrow>
    <Skeleton className="h-6 w-44 rounded-xl" />
    <Skeleton className="mt-2 h-3.5 w-64 max-w-full rounded-full" />
    <div className="mt-5 rounded-2xl bg-white p-4 shadow-[0_7px_22px_rgba(23,36,58,0.055)] sm:p-6">
      {Array.from({ length: payment ? 3 : 5 }).map((_, item) => <div key={item} className="mb-4 last:mb-0"><Skeleton className="h-3 w-28 rounded-full" /><Skeleton className={`mt-2 w-full rounded-xl ${payment ? "h-16" : "h-10"}`} /></div>)}
      <Skeleton className="mt-5 h-10 w-36 rounded-full bg-[#ffe7d6]" />
    </div>
  </Shell>
);

export const AuthPageSkeleton = () => (
  <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(ellipse_at_100%_0%,rgba(255,122,26,0.08),transparent_38%),#fffdfb] px-4" aria-busy="true" aria-label="Loading sign in">
    <div className="w-full max-w-sm rounded-[1.75rem] bg-white p-6 shadow-[0_14px_44px_rgba(23,36,58,0.09)] sm:p-8"><Skeleton className="mx-auto h-9 w-32 rounded-full" /><Skeleton className="mx-auto mt-3 h-3 w-44 rounded-full" /><Skeleton className="mt-7 h-11 w-full rounded-xl" /><Skeleton className="mt-3 h-11 w-full rounded-xl" /><Skeleton className="mt-5 h-10 w-full rounded-full bg-[#ffe7d6]" /><Skeleton className="mx-auto mt-5 h-3 w-36 rounded-full" /></div>
  </div>
);

const ProductTiles = ({ count = 6 }) => <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{Array.from({ length: count }).map((_, item) => <div key={item} className="rounded-2xl bg-white p-2.5 shadow-[0_7px_22px_rgba(23,36,58,0.055)]"><Skeleton className="aspect-square w-full rounded-xl bg-[#faf8f6]" /><Skeleton className="mt-3 h-3.5 w-4/5 rounded-full" /><Skeleton className="mt-2 h-3 w-2/5 rounded-full" /><div className="mt-3 flex items-center justify-between"><Skeleton className="h-4 w-16 rounded-full" /><Skeleton className="h-8 w-8 rounded-full bg-[#fff0e5]" /></div></div>)}</div>;

export const WishlistPageSkeleton = () => <Shell search dock><Skeleton className="h-6 w-28 rounded-xl" /><Skeleton className="mt-2 h-3 w-40 rounded-full" /><ProductTiles count={8} /></Shell>;

export const CartPageSkeleton = () => (
  <Shell dock>
    <Skeleton className="h-6 w-32 rounded-xl" />
    <div className="mt-4 grid gap-4 md:grid-cols-[minmax(0,1fr)_17rem]">
      <div className="space-y-3">
        {[0, 1, 2].map((item) => (
          <div key={item} className="flex gap-3 rounded-2xl bg-white p-3 shadow-[0_7px_22px_rgba(23,36,58,0.055)]">
            <Skeleton className="h-20 w-20 shrink-0 rounded-xl bg-[#faf8f6]" />
            <div className="flex-1 space-y-3 py-1">
              <Skeleton className="h-4 w-3/4 rounded-full" />
              <Skeleton className="h-3 w-1/3 rounded-full" />
              <Skeleton className="h-8 w-24 rounded-full bg-[#fff0e5]" />
            </div>
          </div>
        ))}
      </div>
      <div className="rounded-2xl bg-white p-4 shadow-[0_7px_22px_rgba(23,36,58,0.055)]">
        <Skeleton className="h-5 w-32 rounded-full" />
        {[0, 1, 2, 3].map((item) => (
          <Skeleton key={item} className="mt-4 h-3 w-full rounded-full" />
        ))}
        <Skeleton className="mt-5 h-10 w-full rounded-full bg-[#ffe7d6]" />
      </div>
    </div>
  </Shell>
);

export const AddressBookPageSkeleton = () => <Shell narrow dock><div className="flex items-center justify-between"><div><Skeleton className="h-6 w-32 rounded-xl" /><Skeleton className="mt-2 h-3 w-48 rounded-full" /></div><Skeleton className="h-9 w-32 rounded-full bg-[#ffe7d6]" /></div><div className="mt-4 space-y-3">{[0, 1, 2].map((item) => <div key={item} className="rounded-2xl bg-white p-4 shadow-[0_7px_22px_rgba(23,36,58,0.055)]"><div className="flex gap-3"><Skeleton className="h-11 w-11 shrink-0 rounded-xl bg-[#fff0e5]" /><div className="flex-1 space-y-2"><Skeleton className="h-4 w-32 rounded-full" /><Skeleton className="h-3 w-full rounded-full" /><Skeleton className="h-3 w-3/5 rounded-full" /></div></div><div className="mt-4 flex gap-2"><Skeleton className="h-8 w-24 rounded-full" /><Skeleton className="h-8 w-20 rounded-full" /></div></div>)}</div></Shell>;

export const OrdersRouteSkeleton = () => <Shell narrow dock><Skeleton className="h-6 w-32 rounded-xl" /><div className="mt-4 flex gap-2 overflow-hidden">{[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-8 w-20 shrink-0 rounded-full" />)}</div><div className="mt-4 space-y-3">{[0, 1, 2].map((item) => <div key={item} className="rounded-2xl bg-white p-3.5 shadow-[0_7px_22px_rgba(23,36,58,0.055)]"><div className="flex gap-3"><Skeleton className="h-14 w-14 shrink-0 rounded-xl bg-[#faf8f6]" /><div className="flex-1 space-y-2"><Skeleton className="h-4 w-3/4 rounded-full" /><Skeleton className="h-3 w-2/5 rounded-full" /><Skeleton className="h-3 w-1/2 rounded-full" /></div><Skeleton className="h-5 w-16 rounded-full bg-[#fff0e5]" /></div><Skeleton className="mt-4 h-9 w-full rounded-xl bg-[#faf8f6]" /></div>)}</div></Shell>;

export const SavedSearchesPageSkeleton = () => <Shell narrow dock><Skeleton className="h-6 w-36 rounded-xl" /><Skeleton className="mt-2 h-3 w-64 max-w-full rounded-full" /><div className="mt-5 space-y-3">{[0, 1, 2].map((item) => <div key={item} className="rounded-2xl bg-white p-4 shadow-[0_7px_22px_rgba(23,36,58,0.055)]"><div className="flex justify-between gap-4"><Skeleton className="h-4 w-32 rounded-full" /><Skeleton className="h-7 w-20 rounded-full bg-[#fff0e5]" /></div><Skeleton className="mt-3 h-3 w-3/5 rounded-full" /></div>)}</div></Shell>;

export const TrackOrderPageSkeleton = () => <Shell narrow><Skeleton className="h-6 w-40 rounded-xl" /><div className="mt-5 rounded-2xl bg-white p-4 shadow-[0_7px_22px_rgba(23,36,58,0.055)]"><Skeleton className="h-10 w-full rounded-xl" /><Skeleton className="mt-3 h-10 w-full rounded-xl bg-[#fff0e5]" /></div><div className="mt-5 rounded-2xl bg-white p-4 shadow-[0_7px_22px_rgba(23,36,58,0.055)]">{[0, 1, 2, 3].map((item) => <div key={item} className="flex gap-3 py-3"><Skeleton className="h-8 w-8 shrink-0 rounded-full bg-[#fff0e5]" /><div className="flex-1 space-y-2"><Skeleton className="h-4 w-40 rounded-full" /><Skeleton className="h-3 w-4/5 rounded-full" /></div></div>)}</div></Shell>;

export const StorePageSkeleton = () => <Shell search dock><Skeleton className="h-36 w-full rounded-[1.5rem] bg-[#fff0e5] sm:h-48" /><div className="mt-4 flex items-center gap-3 rounded-2xl bg-white p-4 shadow-[0_7px_22px_rgba(23,36,58,0.055)]"><Skeleton className="h-14 w-14 shrink-0 rounded-2xl" /><div className="flex-1 space-y-2"><Skeleton className="h-5 w-40 rounded-full" /><Skeleton className="h-3 w-28 rounded-full" /></div><Skeleton className="h-9 w-20 rounded-full bg-[#fff0e5]" /></div><div className="mt-5 flex gap-2">{[0, 1, 2].map((item) => <Skeleton key={item} className="h-8 w-20 rounded-full" />)}</div><ProductTiles count={8} /></Shell>;

export const HomePageSkeleton = () => <div className="min-h-screen bg-[#fffdfb]" aria-busy="true" aria-label="Loading homepage"><HomeHeaderSkeleton /><main className="mx-auto max-w-7xl px-3 pb-24 pt-4 sm:px-5"><Skeleton className="h-40 w-full rounded-[1.5rem] bg-[#fff0e5] sm:h-56" /><div className="scrollbar-none mt-4 flex gap-2 overflow-hidden">{[0, 1, 2, 3, 4].map((item) => <Skeleton key={item} className="h-24 w-24 shrink-0 rounded-2xl bg-[#fff0e5]" />)}</div><div className="mt-5 flex items-center justify-between rounded-2xl bg-[#fff0e5] p-4"><div className="space-y-2"><Skeleton className="h-5 w-28 rounded-full bg-white/80" /><Skeleton className="h-3 w-20 rounded-full bg-white/80" /></div><Skeleton className="h-12 w-36 rounded-2xl bg-white/80" /></div><ProductTiles count={6} /></main><BottomDockSkeleton /></div>;
