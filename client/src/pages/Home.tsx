import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CATEGORIES, type ProductPage } from "@shared/api";
import workshop from "@/assets/workshop.webp";
import { ProductGrid, ProductGridSkeleton } from "@/components/ProductCard";
import { Empty, LoadError } from "@/components/states";
import { Button } from "@/components/ui/button";
import { useTitle } from "@/hooks/use-title";
import { api } from "@/lib/api";

const steps = [
  ["Say what it was", "List a piece with photos, a price and one line on what it used to be. That line goes on the tag buyers see first."],
  ["Talk to the maker", "Every listing has a private chat. Ask about size, finish or price before you commit to anything."],
  ["Hand it over", "Agree on pickup or shipping between you. The seller then marks the piece reserved or sold."],
];

export default function Home() {
  useTitle();
  const { data, error, refetch } = useQuery({ queryKey: ["products", ""], queryFn: () => api<ProductPage>("/products") });

  return (
    <>
      <section className="relative overflow-hidden bg-[#1b2d25] text-white">
        <img src={workshop} alt="" className="absolute inset-0 hidden size-full object-cover object-right lg:block" />
        <div className="page relative flex flex-col justify-center py-16 lg:min-h-[min(calc(100vh-7rem),44rem)] lg:py-24">
          <div className="max-w-xl lg:max-w-[25rem] xl:max-w-[31rem]">
            <h1 className="text-[40px] leading-[1.05] tracking-[-0.02em] xl:text-6xl">Everything here used to be something else</h1>
            <p className="mt-6 text-lg leading-7 text-white/80">Buy furniture, lights, bags and electronics rebuilt from discarded things, straight from the people who rebuilt them.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="bg-white px-5 text-[#1b2d25] hover:bg-white/90"><Link to="/browse">Browse items</Link></Button>
              <Button asChild size="lg" variant="outline" className="border-white/30 bg-transparent px-5 text-white hover:bg-white/10 hover:text-white"><Link to="/add-product">Sell a piece</Link></Button>
            </div>
          </div>
        </div>
        {/* On small screens the shelf follows the text instead of sitting behind it. */}
        <div className="relative aspect-[10/11] overflow-hidden sm:aspect-[6/5] lg:hidden"><img src={workshop} alt="" className="absolute bottom-0 right-0 w-[200%] max-w-none sm:w-[150%]" /></div>
      </section>

      <section className="page pt-16">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-3xl">Just listed</h2>
          <Link to="/browse" className="text-sm font-medium text-primary underline-offset-4 hover:underline">See all items</Link>
        </div>
        {error ? <LoadError error={error} retry={refetch} />
          : !data ? <ProductGridSkeleton />
          : data.products.length ? <ProductGrid items={data.products.slice(0, 8)} />
          : <Empty title="The shelf is empty" action={<Button asChild><Link to="/add-product">List the first item</Link></Button>}>Nobody has listed anything yet.</Empty>}
      </section>

      <section className="page pt-20">
        <h2 className="text-3xl">Shop by category</h2>
        <ul className="mt-6 flex flex-wrap gap-2">
          {CATEGORIES.map((category) => (
            <li key={category}><Link to={`/browse?category=${encodeURIComponent(category)}`} className="block rounded-lg border bg-card px-4 py-2.5 text-sm font-medium transition-colors hover:border-primary">{category}</Link></li>
          ))}
        </ul>
      </section>

      <section className="page pt-20">
        <h2 className="text-3xl">How a sale works</h2>
        <ol className="mt-8 grid gap-10 border-t pt-8 md:grid-cols-3">
          {steps.map(([title, text]) => (
            <li key={title}>
              <h3 className="font-display text-xl font-medium">{title}</h3>
              <p className="mt-2 text-muted-foreground">{text}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
