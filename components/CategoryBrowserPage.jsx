'use client'

import { useMemo, useState } from "react";
import { useAppContext } from "@/context/AppContext";
import { buildTopCategoryRail, categoryMatchesSelection, buildCategoryHref } from "@/lib/marketplaceCategories";
import ProductCard from "@/components/ProductCard";

const categoryHref = (category, subcategory) => {
  if (!subcategory) return buildCategoryHref(category);
  return `/all-products?category=${encodeURIComponent(category)}&subcategory=${encodeURIComponent(subcategory)}`;
};

// Subcategory tile: shows the admin-uploaded PNG, then emoji, then a generic
// glyph. Never a product photo. That caused the "one product's image shows on
// every tile" repetition.
const CategoryTile = ({ label, icon, imageUrl, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="group flex min-h-[6.4rem] min-w-0 flex-col items-center justify-center gap-1.5 rounded-[1.05rem] border border-[#f1eeec] bg-white px-2 py-2 text-center shadow-[0_3px_11px_rgba(23,36,58,0.045)] transition duration-200 hover:-translate-y-0.5 hover:border-orange-100 hover:shadow-[0_7px_16px_rgba(23,36,58,0.085)] active:scale-[0.98]"
  >
    <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[0.9rem] bg-[#fff5ed] p-1.5 transition-colors group-hover:bg-[#ffecdc]">
      {imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imageUrl} alt="" className="h-full w-full object-contain transition-transform duration-200 group-hover:scale-105" loading="lazy" decoding="async" />
      ) : (
        <span className="flex h-full w-full items-center justify-center text-xl text-[#17243a]">
          {icon || "🏷️"}
        </span>
      )}
    </span>
    <span className="line-clamp-2 min-h-[1.9rem] w-full break-words text-center text-[10.5px] font-semibold leading-[0.95rem] text-[#17243a]">
      {label}
    </span>
  </button>
);

// Department glyph for the desktop directory: admin-uploaded PNG first, then
// the category emoji, then a neutral placeholder — same precedence as the
// mobile tiles, so both views stay visually in sync.
const DepartmentIcon = ({ label, icon, imageUrl }) => (
  <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gray-50 ring-1 ring-gray-100">
    {imageUrl ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={imageUrl} alt="" className="h-full w-full object-contain p-1.5" loading="lazy" decoding="async" />
    ) : (
      <span className="text-lg" aria-hidden="true">{icon || "🏷️"}</span>
    )}
    <span className="sr-only">{label}</span>
  </span>
);

const CategoryBrowserPage = ({ initialProducts = [] }) => {
  const { products, navigate, customTopCategories, subcategoriesByParent } = useAppContext();
  const storefrontProducts = products.length ? products : initialProducts;

  const departments = useMemo(() => buildTopCategoryRail(customTopCategories), [customTopCategories]);

  const [selectedDepartmentValue, setSelectedDepartmentValue] = useState(null);
  const currentDepartment = departments.find((department) => department.value === selectedDepartmentValue) || departments[0];

  const goToCategory = (category, subcategory) => {
    navigate(categoryHref(category, subcategory));
  };

  const subcategoriesFor = (departmentValue) => (subcategoriesByParent.get(departmentValue) || [])
    .filter((subcategory) => subcategory.isActive !== false)
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));

  const currentSubcategories = subcategoriesFor(currentDepartment?.value);
  const currentDepartmentProducts = useMemo(
    () => currentDepartment
      ? storefrontProducts.filter((product) => categoryMatchesSelection(product?.category, currentDepartment.value))
      : [],
    [currentDepartment, storefrontProducts]
  );

  // One pass over the catalogue instead of a filter per department.
  const countsByDepartment = useMemo(() => {
    const counts = new Map(departments.map((department) => [department.value, 0]));
    storefrontProducts.forEach((product) => {
      departments.forEach((department) => {
        if (categoryMatchesSelection(product?.category, department.value)) {
          counts.set(department.value, (counts.get(department.value) || 0) + 1);
        }
      });
    });
    return counts;
  }, [departments, storefrontProducts]);

  const categoryProductCount = countsByDepartment.get(currentDepartment?.value) || 0;

  return (
    <>
      {/* Desktop/tablet: the full category directory reached from the hero
          sidebar's "View more". Mobile keeps its own rail experience below. */}
      <main className="hidden bg-[#f8fafc] px-4 pb-16 pt-5 lg:block">
        <div className="mx-auto max-w-[1420px]">
          <nav aria-label="Breadcrumb" className="text-[12px] font-medium text-gray-500">
            <button type="button" onClick={() => navigate("/")} className="rounded transition-colors hover:text-orange-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500">
              Home
            </button>
            <span className="px-1.5 text-gray-300">/</span>
            <span className="font-semibold text-gray-900">All Categories</span>
          </nav>

          <header className="mt-3 flex flex-wrap items-end justify-between gap-3 border-b border-gray-200 pb-4">
            <div className="min-w-0">
              <h1 className="text-2xl font-black tracking-tight text-gray-950">All Categories</h1>
              <p className="mt-1 text-sm text-gray-500">
                Browse every department and jump straight to the shelf you need.
              </p>
            </div>
            <p className="shrink-0 text-[12px] font-semibold text-gray-500">
              {departments.length} department{departments.length === 1 ? "" : "s"}
            </p>
          </header>

          <div className="mt-5 grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
            {departments.map((department) => {
              const subcategories = subcategoriesFor(department.value);
              const count = countsByDepartment.get(department.value) || 0;

              return (
                <section
                  key={department.value}
                  className="flex min-w-0 flex-col rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-100 transition-shadow duration-200 hover:shadow-[0_14px_34px_rgba(15,23,42,0.08)]"
                >
                  <div className="flex items-center gap-3 border-b border-gray-100 pb-3">
                    <DepartmentIcon label={department.label} icon={department.icon} imageUrl={department.imageUrl} />
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate text-[15px] font-black text-gray-950">{department.label}</h2>
                      <p className="text-[11px] font-medium text-gray-500">
                        {count} item{count === 1 ? "" : "s"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => goToCategory(department.value)}
                      className="group shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold text-orange-600 transition-colors hover:bg-orange-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
                    >
                      See all
                      <span className="ml-0.5 inline-block transition-transform duration-150 group-hover:translate-x-0.5">›</span>
                    </button>
                  </div>

                  {subcategories.length ? (
                    <ul className="mt-2 grid grid-cols-2 gap-x-3">
                      {subcategories.slice(0, 10).map((subcategory) => (
                        <li key={subcategory._id} className="min-w-0">
                          <button
                            type="button"
                            onClick={() => goToCategory(department.value, subcategory.name)}
                            className="block w-full truncate rounded px-1 py-1.5 text-left text-[12.5px] text-gray-600 transition-colors hover:text-orange-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
                          >
                            {subcategory.name}
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-3 flex-1 text-[12.5px] text-gray-500">
                      No subcategories yet — browse the full department.
                    </p>
                  )}

                  {subcategories.length > 10 ? (
                    <button
                      type="button"
                      onClick={() => goToCategory(department.value)}
                      className="mt-1 self-start rounded px-1 py-1 text-[11.5px] font-bold text-orange-600 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
                    >
                      +{subcategories.length - 10} more in {department.label}
                    </button>
                  ) : null}
                </section>
              );
            })}
          </div>
        </div>
      </main>

      {/* Fills exactly the space above the fixed bottom dock, so the rail's
          bottom edge meets the dock with no gap. Driven by --app-dock-h rather
          than a hardcoded height, which is what drifted when the dock shrank. */}
      <main className="flex h-[calc(100dvh_-_var(--app-dock-h)_-_3.5rem)] min-h-0 overflow-hidden bg-white lg:hidden">
        <aside className="category-rail-scroll h-full w-[5.45rem] shrink-0 overflow-y-auto border-r border-[#f3f1ef] bg-white min-[390px]:w-[5.85rem]">
          <div className="flex flex-col">
            {departments.map((department) => {
              const active = department.value === currentDepartment?.value;
              return (
                <button
                  key={department.value}
                  type="button"
                  onClick={() => setSelectedDepartmentValue(department.value)}
                  className={`relative flex h-[4.55rem] w-full items-center justify-center rounded-r-[1.2rem] px-1.5 text-center transition ${
                    active ? "bg-[#fff0e5]" : "active:bg-gray-50/70"
                  }`}
                >
                  {active ? <span className="absolute left-0 top-2 bottom-2 w-[4px] rounded-r-full bg-[#ff6a00]" /> : null}
                  <span className={`line-clamp-2 px-0.5 text-[11px] leading-[1.15rem] min-[390px]:text-[12px] ${active ? "font-semibold text-[#17243a]" : "font-normal text-[#475268]"}`}>
                    {department.label}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        <section className="scrollbar-none h-full min-w-0 flex-1 overflow-y-auto px-3 pb-3 pt-3 min-[390px]:px-3.5">
          <div className="space-y-2.5">
            {currentSubcategories.length > 0 ? (
              <section>
                <div className="mb-1.5 flex items-center justify-between px-0.5">
                  <h2 className="text-[14px] font-semibold tracking-[-0.025em] text-[#17243a]">{currentDepartment?.label}</h2>
                  <button type="button" onClick={() => goToCategory(currentDepartment.value)} className="flex items-center gap-1 text-[11px] font-semibold text-[#f36a0a]">
                    See All
                    <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none"><path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </button>
                </div>

                <div className="py-1.5">
                  <div className="grid grid-cols-2 gap-2 min-[390px]:grid-cols-3">
                    {currentSubcategories.map((subcategory) => (
                      <CategoryTile
                        key={subcategory._id}
                        label={subcategory.name}
                        icon={subcategory.icon}
                        imageUrl={subcategory.imageUrl}
                        onClick={() => goToCategory(currentDepartment.value, subcategory.name)}
                      />
                    ))}
                  </div>
                </div>
              </section>
            ) : (
              <section className="rounded-2xl bg-[#fff7f1] p-5 text-center shadow-[0_5px_16px_rgba(23,36,58,0.055)]">
                <p className="text-sm font-semibold text-[#17243a]">No subcategories set up for {currentDepartment?.label} yet</p>
                <p className="mt-1 text-xs text-gray-500">
                  {categoryProductCount > 0
                    ? `There ${categoryProductCount === 1 ? "is" : "are"} ${categoryProductCount} item${categoryProductCount === 1 ? "" : "s"} in this category.`
                    : "No items in this category yet."}
                </p>
                <button
                  type="button"
                  onClick={() => goToCategory(currentDepartment.value)}
                  className="mt-3 rounded-full bg-orange-600 px-4 py-2 text-xs font-semibold text-white"
                >
                  Browse {currentDepartment?.label}
                </button>
              </section>
            )}

            {currentDepartmentProducts.length > 0 ? (
              <section className="pt-2">
                <h2 className="mb-2 text-[14px] font-semibold tracking-[-0.025em] text-[#17243a]">Shop this category</h2>
                <div className="grid grid-cols-2 items-stretch gap-2">
                  {currentDepartmentProducts.map((product, index) => (
                    <ProductCard key={product._id || `${currentDepartment.value}-${index}`} product={product} listingStyle compactAddButton />
                  ))}
                </div>
              </section>
            ) : null}
          </div>
        </section>
      </main>
    </>
  );
};

export default CategoryBrowserPage;
