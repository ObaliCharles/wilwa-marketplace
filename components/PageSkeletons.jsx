import React from 'react'
import Skeleton from '@/components/Skeleton'

export const ProductsGridSkeleton = ({ showHeader = true, cardCount = 10 }) => {
  return (
    <div className="space-y-6" aria-hidden="true">
      {showHeader && (
        <div className="space-y-2">
          <Skeleton className="h-7 w-40 rounded-xl" />
          <Skeleton className="h-4 w-48 rounded-full" />
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {Array.from({ length: cardCount }).map((_, index) => (
          <div key={index} className="rounded-2xl bg-white p-2.5 shadow-[0_7px_22px_rgba(23,36,58,0.055)] sm:p-3">
            <Skeleton className="aspect-square w-full rounded-xl bg-[#faf8f6]" />
            <Skeleton className="mt-3 h-3.5 w-4/5 rounded-full" />
            <Skeleton className="mt-2 h-3 w-3/5 rounded-full" />
            <Skeleton className="mt-2 h-3 w-2/5 rounded-full" />
            <div className="flex items-center justify-between gap-3">
              <Skeleton className="mt-2 h-4 w-20 rounded-full" />
              <Skeleton className="mt-2 h-8 w-8 rounded-full bg-[#fff0e5]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export const AllProductsPageSkeleton = () => {
  return (
    <div className="min-h-screen bg-[#fffdfb]" aria-hidden="true">
      {/* Navbar placeholder */}
      <div className="sticky top-0 z-40 bg-white/95 px-3 py-2 shadow-[0_5px_18px_rgba(23,36,58,0.045)] backdrop-blur md:px-5">
        <div className="mx-auto flex h-10 max-w-7xl items-center justify-between gap-3">
          <Skeleton className="h-9 w-9 rounded-full bg-[#f7f4f1]" />
          <Skeleton className="h-5 w-28 rounded-full" />
          <div className="flex gap-2"><Skeleton className="h-9 w-9 rounded-full bg-[#f7f4f1]" /><Skeleton className="h-9 w-9 rounded-full bg-[#f7f4f1]" /></div>
        </div>
        <Skeleton className="mx-auto mt-2 h-11 max-w-7xl rounded-full bg-[#faf8f6]" />
      </div>

      <div className="px-4 py-6 sm:px-6 md:px-8 lg:px-10 xl:px-12">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-8 w-40 rounded-xl" />
            <Skeleton className="h-4 w-48 rounded-full" />
          </div>
          <div className="flex items-center gap-3">
            <Skeleton className="h-10 w-40 rounded-lg" />
            <Skeleton className="h-10 w-24 rounded-lg md:hidden" />
          </div>
        </div>

        <div className="flex gap-8">
          <div className="hidden md:block w-56 flex-shrink-0">
            <div className="sticky top-36 bg-white border border-gray-100 rounded-xl p-5 shadow-sm space-y-4">
              <Skeleton className="h-10 w-full rounded-lg" />
              {Array.from({ length: 7 }).map((_, index) => (
                <Skeleton key={index} className="h-9 w-full rounded-lg" />
              ))}
            </div>
          </div>

          <div className="flex-1">
            <ProductsGridSkeleton showHeader={false} />
          </div>
        </div>
      </div>

      {/* Dock placeholder */}
      <div className="fixed inset-x-3 bottom-2 z-40 rounded-full bg-white/95 px-3 py-2 shadow-[0_8px_28px_rgba(23,36,58,0.12)] backdrop-blur md:hidden">
        <div className="mx-auto grid h-12 max-w-sm grid-cols-5 items-center gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className={`${i === 2 ? "mx-auto h-12 w-12 rounded-full bg-[#ffe4d2]" : "mx-auto h-8 w-8 rounded-xl bg-[#f7f4f1]"}`} />
          ))}
        </div>
      </div>
    </div>
  )
}

export const ProductDetailSkeleton = () => {
  return (
    <div className="min-h-screen bg-white" aria-hidden="true">
      {/* Navbar placeholder */}
      <div className="sticky top-0 z-40 bg-white/95 px-3 py-2 shadow-[0_5px_18px_rgba(23,36,58,0.045)] backdrop-blur md:px-5">
        <div className="mx-auto flex h-10 max-w-7xl items-center justify-between gap-3">
          <Skeleton className="h-9 w-9 rounded-full bg-[#f7f4f1]" />
          <Skeleton className="h-5 w-28 rounded-full" />
          <div className="flex gap-2"><Skeleton className="h-9 w-9 rounded-full bg-[#f7f4f1]" /><Skeleton className="h-9 w-9 rounded-full bg-[#f7f4f1]" /></div>
        </div>
        <Skeleton className="mx-auto mt-2 h-11 max-w-7xl rounded-full bg-[#faf8f6]" />
      </div>

        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 md:px-8 space-y-7">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
          <div className="space-y-3">
            <Skeleton className="aspect-square max-h-[360px] w-full rounded-2xl bg-[#faf8f6]" />
            <div className="grid grid-cols-4 gap-3">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="aspect-square w-full rounded-lg" />
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-3 flex-1">
              <Skeleton className="h-8 w-5/6 rounded-xl" />
              <Skeleton className="h-4 w-32 rounded-full" />
              </div>
            <Skeleton className="h-9 w-20 rounded-full" />
            </div>

            <div className="space-y-2">
              <Skeleton className="h-4 w-full rounded-full" />
              <Skeleton className="h-4 w-11/12 rounded-full" />
              <Skeleton className="h-4 w-3/4 rounded-full" />
            </div>

            <Skeleton className="h-9 w-40 rounded-xl" />
            <Skeleton className="h-px w-full rounded-full" />

            <div className="space-y-3 max-w-72">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-4 w-full rounded-full" />
              ))}
            </div>

            <div className="space-y-2.5 p-3 bg-white rounded-xl border border-gray-100">
              <Skeleton className="h-5 w-40 rounded-full" />
              <Skeleton className="h-4 w-full rounded-full" />
              <Skeleton className="h-4 w-5/6 rounded-full" />
              <Skeleton className="h-4 w-4/5 rounded-full" />
            </div>

            <div className="flex items-center gap-3 pt-2">
              <Skeleton className="h-10 w-full rounded-xl" />
              <Skeleton className="h-10 w-full rounded-xl" />
            </div>
          </div>
        </div>

        <div className="space-y-6 pb-16">
          <div className="flex flex-col items-center space-y-2">
            <Skeleton className="h-8 w-56 rounded-xl" />
            <Skeleton className="h-1 w-28 rounded-full" />
          </div>
          <ProductsGridSkeleton showHeader={false} cardCount={5} />
          <div className="flex justify-center">
            <Skeleton className="h-10 w-32 rounded-lg" />
          </div>
        </div>
      </div>

      {/* Dock placeholder */}
      <div className="fixed inset-x-3 bottom-2 z-40 rounded-full bg-white/95 px-3 py-2 shadow-[0_8px_28px_rgba(23,36,58,0.12)] backdrop-blur md:hidden">
        <div className="mx-auto grid h-12 max-w-sm grid-cols-5 items-center gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className={`${i === 2 ? "mx-auto h-12 w-12 rounded-full bg-[#ffe4d2]" : "mx-auto h-8 w-8 rounded-xl bg-[#f7f4f1]"}`} />
          ))}
        </div>
      </div>
    </div>
  )
}

export const ContentPageSkeleton = () => {
  return (
    <div className="min-h-[60vh] px-6 md:px-16 lg:px-32 py-10" aria-hidden="true">
      <div className="space-y-4 max-w-4xl">
        <Skeleton className="h-5 w-32 rounded-full" />
        <Skeleton className="h-10 w-3/4 rounded-2xl" />
        <Skeleton className="h-4 w-full rounded-full" />
        <Skeleton className="h-4 w-11/12 rounded-full" />
        <Skeleton className="h-4 w-5/6 rounded-full" />
      </div>

      <div className="grid md:grid-cols-3 gap-6 mt-10">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="bg-white rounded-2xl border border-gray-100 p-6 space-y-3">
            <Skeleton className="h-8 w-24 rounded-xl" />
            <Skeleton className="h-4 w-full rounded-full" />
            <Skeleton className="h-4 w-4/5 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  )
}

export const OrdersPageSkeleton = ({ titleWidth = 'w-36', rowCount = 4, showHeader = true }) => {
  return (
    <div className="mx-auto w-full max-w-3xl" aria-hidden="true">
      <div className="space-y-4">
        {showHeader && <Skeleton className={`h-6 ${titleWidth} rounded-xl`} />}

        <div className="space-y-3 md:space-y-0 md:divide-y md:divide-[#f0eeeb]">
          {Array.from({ length: rowCount }).map((_, index) => (
            <div
              key={index}
              className="grid grid-cols-1 gap-3 rounded-2xl bg-white p-3.5 shadow-[0_7px_22px_rgba(23,36,58,0.055)] md:grid-cols-[1.5fr_1.1fr_0.7fr_0.9fr] md:rounded-none md:bg-transparent md:px-2 md:py-4 md:shadow-none"
            >
              <div className="flex min-w-0 gap-3">
                <Skeleton className="h-12 w-12 rounded-xl" />
                <div className="min-w-0 flex-1 space-y-2">
                  <Skeleton className="h-4 w-full rounded-full" />
                  <Skeleton className="h-3 w-32 rounded-full" />
                </div>
              </div>

              <div className="space-y-2">
                <Skeleton className="h-4 w-28 rounded-full" />
                <Skeleton className="h-4 w-40 rounded-full max-w-full" />
                <Skeleton className="h-4 w-36 rounded-full max-w-full" />
                <Skeleton className="h-4 w-24 rounded-full" />
              </div>

              <div className="flex items-center">
                <Skeleton className="h-5 w-24 rounded-full" />
              </div>

              <div className="space-y-2">
                <Skeleton className="h-4 w-24 rounded-full" />
                <Skeleton className="h-4 w-28 rounded-full" />
                <Skeleton className="h-4 w-24 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export const NotificationsPageSkeleton = () => {
  return (
    <div className="min-h-[70vh] bg-[radial-gradient(ellipse_at_100%_0%,rgba(255,122,26,0.08),transparent_32%),#fffdfb] px-3 py-4 sm:px-4 md:py-6" aria-busy="true" aria-label="Loading notifications">
      <div className="mx-auto max-w-2xl">
        <div className="hidden items-center justify-between md:flex">
          <div className="space-y-2">
            <Skeleton className="h-6 w-36 rounded-full" />
            <Skeleton className="h-3 w-24 rounded-full" />
          </div>
          <Skeleton className="h-9 w-20 rounded-full" />
        </div>
        <div className="mt-1 flex w-fit gap-1 rounded-full bg-[#f1eeeb] p-1">
          {[0, 1, 2].map((item) => <Skeleton key={item} className="h-8 w-20 rounded-full bg-white/80" />)}
        </div>
        <div className="mt-4 flex items-center justify-between">
          <div className="flex gap-1 rounded-full bg-[#f1eeeb] p-1">
            {[0, 1, 2].map((item) => <Skeleton key={item} className="h-6 w-12 rounded-full bg-white/80" />)}
          </div>
          <Skeleton className="h-3 w-20 rounded-full" />
        </div>
        <div className="mt-3 divide-y divide-[#f4f1ee] overflow-hidden rounded-2xl bg-white shadow-[0_8px_24px_rgba(23,36,58,0.06)]">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="flex items-start gap-3 px-3.5 py-3.5">
              <Skeleton className="h-9 w-9 shrink-0 rounded-xl bg-[#fff0e5]" />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex justify-between gap-3">
                  <Skeleton className="h-4 w-40 max-w-[70%] rounded-full" />
                  <Skeleton className="h-3 w-10 rounded-full" />
                </div>
                <Skeleton className="h-3 w-full rounded-full" />
                <Skeleton className="h-3 w-3/5 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
