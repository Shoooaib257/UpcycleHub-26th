import { useRef, type MouseEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { ProductCard as Item } from "@shared/api";
import SaveButton from "@/components/SaveButton";
import Tag from "@/components/Tag";
import { imageUrl } from "@/lib/api";
import { flying, flyTo } from "@/lib/flight";
import { formatPrice, STATUS_LABEL } from "@/lib/format";

export function ProductCard({ item, sorting = false }: { item: Item; sorting?: boolean }) {
  const photo = useRef<HTMLImageElement>(null);
  const navigate = useNavigate();
  function open(e: MouseEvent) {
    // Leave new-tab and modified clicks to the browser.
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    flyTo(item.id, photo.current, () => navigate(`/product/${item.id}`, { state: { imageId: item.imageId, title: item.title } }));
  }

  return (
    <article className="relative rounded-3xl border bg-card p-2 transition-colors hover:border-[var(--olive)]" style={sorting ? { viewTransitionName: `card-${item.id}` } : undefined}>
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-muted">
        {item.imageId && <img ref={photo} data-photo src={imageUrl(item.imageId)} alt="" loading="lazy" className="size-full object-cover" style={flying === item.id ? { viewTransitionName: "photo" } : undefined} />}
        {item.status !== "active" && <span className="stamp absolute bottom-3 right-3 text-lg">{STATUS_LABEL[item.status]}</span>}
      </div>
      {item.madeFrom && <Tag className="pointer-events-auto absolute left-5 top-0 max-w-[calc(100%-5rem)]">Was {item.madeFrom}</Tag>}
      <div className="mt-3 flex items-baseline justify-between gap-3 px-2">
        <h3 className="min-w-0 truncate font-medium">
          <Link to={`/product/${item.id}`} onClick={open} className="after:absolute after:inset-0 after:rounded-3xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-offset-2">{item.title}</Link>
        </h3>
        <p className="font-semibold tabular-nums text-primary">{formatPrice(item.price)}</p>
      </div>
      <p className="truncate px-2 pb-1 text-sm text-muted-foreground">{item.condition}, {item.location}</p>
      <SaveButton id={item.id} title={item.title} saved={item.saved} className="absolute right-4 top-4" />
    </article>
  );
}

const grid = "grid grid-cols-1 gap-x-5 gap-y-8 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";

export const ProductGrid = ({ items, sorting }: { items: Item[]; sorting?: boolean }) => (
  <div className={grid}>{items.map((item) => <ProductCard key={item.id} item={item} sorting={sorting} />)}</div>
);

export const ProductGridSkeleton = ({ count = 8 }: { count?: number }) => (
  <div className={grid} role="status" aria-label="Loading items">
    {Array.from({ length: count }, (_, i) => (
      <div key={i} className="rounded-3xl border bg-card p-2">
        <div className="aspect-square rounded-2xl bg-muted" />
        <div className="mx-2 mt-4 h-4 w-2/3 rounded bg-muted" />
        <div className="mx-2 mb-2 mt-2 h-4 w-1/3 rounded bg-muted" />
      </div>
    ))}
  </div>
);
