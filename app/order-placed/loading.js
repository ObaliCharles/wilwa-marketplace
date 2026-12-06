import Skeleton from "@/components/Skeleton";

export default function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#fffaf6] px-4" aria-busy="true" aria-label="Loading order confirmation">
      <div className="w-full max-w-xl rounded-[1.6rem] bg-white p-6 text-center shadow-[0_8px_24px_rgba(23,36,58,0.06)] sm:p-10">
        <Skeleton className="mx-auto h-16 w-16 rounded-full bg-[#e8f7ed]" />
        <Skeleton className="mx-auto mt-5 h-7 w-52 max-w-full rounded-xl" />
        <Skeleton className="mx-auto mt-3 h-4 w-72 max-w-full rounded-full" />
        <Skeleton className="mx-auto mt-7 h-11 w-44 rounded-full bg-[#ffe7d6]" />
      </div>
    </div>
  );
}
