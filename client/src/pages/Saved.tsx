import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import type { ProductCard } from "@shared/api";
import { ProductGrid, ProductGridSkeleton } from "@/components/ProductCard";
import { Empty, LoadError } from "@/components/states";
import { Button } from "@/components/ui/button";
import { useTitle } from "@/hooks/use-title";
import { api } from "@/lib/api";

export default function Saved() {
  useTitle("Saved items");
  const { data, error, refetch } = useQuery({ queryKey: ["saved"], queryFn: () => api<ProductCard[]>("/me/saved") });
  return (
    <div className="page py-10">
      <h1 className="mb-8 text-4xl">Saved items</h1>
      {error ? <LoadError error={error} retry={refetch} />
        : !data ? <ProductGridSkeleton count={4} />
        : data.length ? <ProductGrid items={data} />
        : <Empty title="Nothing saved yet" action={<Button asChild><Link to="/browse">Browse items</Link></Button>}>Use the heart on any item to keep it here.</Empty>}
    </div>
  );
}
