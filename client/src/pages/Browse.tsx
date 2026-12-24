import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { CATEGORIES, CONDITIONS, type ProductPage } from "@shared/api";
import Choice from "@/components/Choice";
import { ProductGrid, ProductGridSkeleton } from "@/components/ProductCard";
import { Empty, LoadError } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useTitle } from "@/hooks/use-title";
import { glide } from "@/lib/flight";
import { api } from "@/lib/api";
import { parsePrice } from "@/lib/format";

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "price_asc", label: "Price, low to high" },
  { value: "price_desc", label: "Price, high to low" },
  { value: "popular", label: "Most viewed" },
];
const PRICES = [
  { value: "any", label: "Any price" },
  { value: "0-500", label: "Under ₹500" },
  { value: "500-2000", label: "₹500 to ₹2,000" },
  { value: "2000-5000", label: "₹2,000 to ₹5,000" },
  { value: "5000-", label: "₹5,000 and up" },
];

export default function Browse() {
  useTitle("Browse");
  // The address holds every filter, so results can be shared and Back works.
  const [params, setParams] = useSearchParams();
  const get = (key: string) => params.get(key) ?? "";
  const [text, setText] = useState(get("q"));

  const update = (changes: Record<string, string>, replace = false) => setParams((old) => {
    const next = new URLSearchParams(old);
    if (!("page" in changes)) next.delete("page");
    for (const [key, value] of Object.entries(changes)) value ? next.set(key, value) : next.delete(key);
    return next;
  }, { replace });

  const q = get("q");
  useEffect(() => setText(q), [q]);
  useEffect(() => {
    if (text.trim() === q) return;
    const timer = setTimeout(() => update({ q: text.trim() }, true), 300);
    return () => clearTimeout(timer);
  }, [text]);

  const request = new URLSearchParams();
  for (const key of ["q", "category", "condition", "sort", "page"]) if (get(key)) request.set(key, get(key));
  const [min, max] = get("price").split("-").map((value) => parsePrice(value ?? ""));
  if (min) request.set("min", String(min));
  if (max) request.set("max", String(max));

  const { data, error, isPlaceholderData, refetch } = useQuery({
    queryKey: ["products", request.toString()],
    queryFn: () => api<ProductPage>(`/products?${request}`),
    placeholderData: keepPreviousData,
  });
  // The cards on screen lag one step behind the data, so they can glide to their new places.
  const [shown, setShown] = useState(data?.products);
  useEffect(() => {
    if (!data) return;
    if (!shown) setShown(data.products);
    else if (shown !== data.products) glide(() => setShown(data.products));
  }, [data]);
  const items = shown ?? data?.products;

  const filtered = ["q", "category", "condition", "price"].some(get);
  const goTo = (page: number) => { update({ page: page > 1 ? String(page) : "" }); window.scrollTo(0, 0); };

  return (
    <div className="page py-10">
      <h1 className="text-4xl">{get("category") || "All items"}</h1>
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-[1fr_repeat(4,11rem)]">
        <div className="relative col-span-2 lg:col-span-1">
          <Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" />
          <Input type="search" aria-label="Search items" placeholder="Search by item or material" maxLength={100} className="bg-card pl-9" value={text} onChange={(e) => setText(e.target.value)} />
        </div>
        <Choice aria-label="Category" className="bg-card" value={get("category") || "all"} onChange={(v) => update({ category: v === "all" ? "" : v })} options={[{ value: "all", label: "All categories" }, ...CATEGORIES]} />
        <Choice aria-label="Condition" className="bg-card" value={get("condition") || "all"} onChange={(v) => update({ condition: v === "all" ? "" : v })} options={[{ value: "all", label: "Any condition" }, ...CONDITIONS]} />
        <Choice aria-label="Price" className="bg-card" value={get("price") || "any"} onChange={(v) => update({ price: v === "any" ? "" : v })} options={PRICES} />
        <Choice aria-label="Sort by" className="bg-card" value={get("sort") || "newest"} onChange={(v) => update({ sort: v === "newest" ? "" : v })} options={SORT_OPTIONS} />
      </div>

      <div className="mb-6 mt-4 flex h-9 items-center gap-3 text-sm text-muted-foreground">
        <p aria-live="polite" className="tabular-nums">{data && !error && `${data.total} ${data.total === 1 ? "item" : "items"}`}</p>
        {filtered && <Button variant="link" size="sm" className="px-0" onClick={() => { setText(""); setParams({}); }}>Clear filters</Button>}
      </div>

      {error ? <LoadError error={error} retry={refetch} />
        : !data || !items ? <ProductGridSkeleton />
        : items.length === 0 ? <Empty title="Nothing matches">Try fewer words or a wider price range.</Empty>
        : <div className={isPlaceholderData ? "opacity-60 transition-opacity" : "transition-opacity"}><ProductGrid items={items} sorting /></div>}

      {data && !error && data.pages > 1 && (
        <nav className="mt-12 flex items-center justify-center gap-4" aria-label="Pages">
          <Button variant="outline" disabled={data.page <= 1} onClick={() => goTo(data.page - 1)}>Previous</Button>
          <span className="text-sm tabular-nums text-muted-foreground">Page {data.page} of {data.pages}</span>
          <Button variant="outline" disabled={data.page >= data.pages} onClick={() => goTo(data.page + 1)}>Next</Button>
        </nav>
      )}
    </div>
  );
}
