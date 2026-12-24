import { Link } from "react-router-dom";
import type { ProductCard as Item } from "@shared/api";
import SaveButton from "@/components/SaveButton";
import { imageUrl } from "@/lib/api";
import { formatPrice, STATUS_LABEL } from "@/lib/format";

export function ProductCard({ item }: { item: Item }) {
  return (
    <article className="relative">
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-muted">
        {item.imageId && <img src={imageUrl(item.imageId)} alt="" loading="lazy" className="size-full object-cover" />}
        {item.madeFrom && <span className="tag absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)]">Was {item.madeFrom}</span>}
        {item.status !== "active" && <span className="absolute left-3 top-3 rounded-md bg-foreground px-2 py-1 text-xs font-medium text-white">{STATUS_LABEL[item.status]}</span>}
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-3">
        <h3 className="min-w-0 truncate font-medium">
          <Link to={`/product/${item.id}`} className="rounded-2xl after:absolute after:inset-0 after:rounded-2xl hover:underline focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-offset-4">{item.title}</Link>
        </h3>
        <p className="font-medium tabular-nums">{formatPrice(item.price)}</p>
      </div>
      <p className="mt-0.5 truncate text-sm text-muted-foreground">{item.condition}, {item.location}</p>
      <SaveButton id={item.id} title={item.title} saved={item.saved} className="absolute right-3 top-3" />
    </article>
  );
}

const grid = "grid grid-cols-1 gap-x-6 gap-y-10 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";

export const ProductGrid = ({ items }: { items: Item[] }) => (
  <div className={grid}>{items.map((item) => <ProductCard key={item.id} item={item} />)}</div>
);

export const ProductGridSkeleton = ({ count = 8 }: { count?: number }) => (
  <div className={grid} role="status" aria-label="Loading items">
    {Array.from({ length: count }, (_, i) => (
      <div key={i}>
        <div className="aspect-square rounded-2xl bg-muted" />
        <div className="mt-4 h-4 w-2/3 rounded bg-muted" />
        <div className="mt-2 h-4 w-1/3 rounded bg-muted" />
      </div>
    ))}
  </div>
);
