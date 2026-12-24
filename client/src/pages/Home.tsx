import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Camera, Handshake, IndianRupee, MessageCircle, Pause, Play, Tag as TagIcon } from "lucide-react";
import { CATEGORIES, type ProductPage } from "@shared/api";
import { ProductGrid, ProductGridSkeleton } from "@/components/ProductCard";
import Rebuild from "@/components/Rebuild";
import { NAMES } from "@/components/planks";
import { LoadError } from "@/components/states";
import Tag from "@/components/Tag";
import Thread from "@/components/Thread";
import { Button } from "@/components/ui/button";
import { useTitle } from "@/hooks/use-title";
import { api } from "@/lib/api";
import { still } from "@/lib/motion";

const facts = [
  [TagIcon, "Every piece says what it used to be"],
  [MessageCircle, "Private chat with the maker"],
  [Handshake, "No cart. You agree the sale together"],
  [IndianRupee, "Priced in rupees"],
] as const;

const steps = [
  [Camera, "Say what it was", "List a piece with photos, a price and one line on what it used to be. That line goes on the tag buyers see first."],
  [MessageCircle, "Talk to the maker", "Every listing has a private chat. Ask about size, finish or price before you commit to anything."],
  [Handshake, "Hand it over", "Agree on pickup or shipping between you. The seller then marks the piece reserved or sold."],
] as const;

const blanks = ["a pallet", "old jeans", "a glass bottle", "a car tyre"];

export default function Home() {
  useTitle();
  const { data, error, refetch } = useQuery({ queryKey: ["products", ""], queryFn: () => api<ProductPage>("/products") });

  return (
    <>
      <Hero />

      <section className="page">
        <ul className="grid gap-4 rounded-3xl bg-secondary p-6 sm:grid-cols-2 lg:grid-cols-4">
          {facts.map(([Icon, text]) => (
            <li key={text} className="flex items-center gap-3 text-sm font-medium">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-card text-primary"><Icon className="size-[18px]" strokeWidth={1.75} /></span>
              {text}
            </li>
          ))}
        </ul>
      </section>

      <section className="page pt-20">
        {data && !data.products.length ? <FirstMakers /> : (
          <>
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <h2 className="text-3xl">Just listed</h2>
              <Link to="/browse" className="text-sm font-medium text-primary underline-offset-4 hover:underline">See all items</Link>
            </div>
            {error ? <LoadError error={error} retry={refetch} />
              : !data ? <ProductGridSkeleton />
              : <ProductGrid items={data.products.slice(0, 8)} />}
          </>
        )}
      </section>

      <section className="page pt-20">
        <h2 className="text-3xl">Shop by category</h2>
        <ul className="mt-6 flex flex-wrap gap-3">
          {CATEGORIES.map((category) => (
            <li key={category}><Link to={`/browse?category=${encodeURIComponent(category)}`} className="block rounded-full border bg-card px-5 py-2.5 text-sm font-medium transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground">{category}</Link></li>
          ))}
        </ul>
      </section>

      <section className="page pt-20">
        <h2 className="text-center text-3xl">How a sale works</h2>
        <div className="mt-8">
          <Thread>
            <ol className="grid gap-5 pl-10 md:grid-cols-3 md:pl-0">
              {steps.map(([Icon, title, text], i) => (
                <li key={title} className={i === 1 ? "rounded-3xl bg-primary p-6 text-primary-foreground" : "panel p-6"}>
                  <span className="flex size-12 items-center justify-center rounded-2xl bg-muted text-primary"><Icon strokeWidth={1.75} /></span>
                  <h3 className="mt-5 text-xl font-semibold">{title}</h3>
                  <p className={i === 1 ? "mt-2 opacity-90" : "mt-2 text-muted-foreground"}>{text}</p>
                </li>
              ))}
            </ol>
          </Thread>
        </div>
      </section>

      <WhatWasIt />
    </>
  );
}

function Hero() {
  const [shown, setShown] = useState(0);
  const [playing, setPlaying] = useState(() => !still());

  return (
    <section className="page grid items-center gap-8 py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:py-14">
      <div>
        <p className="inline-block rounded-full bg-muted px-4 py-1.5 text-sm font-medium text-primary">Rebuilt, not binned</p>
        <h1 className="mt-5 text-[40px] leading-[1.1] tracking-[-0.02em] xl:text-6xl">
          Everything here used to be{" "}
          <span className="relative inline-block text-primary">
            something else
            <svg className="absolute -bottom-2 left-0 h-3 w-full" viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden="true">
              <path d="M2 9 C 50 2 140 2 198 7" fill="none" stroke="var(--taupe)" strokeWidth="4" strokeLinecap="round" />
            </svg>
          </span>
        </h1>
        <p className="mt-6 max-w-lg text-lg text-muted-foreground">Buy furniture, lights, bags and electronics rebuilt from discarded things, straight from the people who rebuilt them.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild size="lg"><Link to="/browse">Browse items</Link></Button>
          <Button asChild size="lg" variant="outline"><Link to="/add-product">Sell a piece</Link></Button>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-3xl bg-muted">
        <Rebuild onShow={setShown} every={playing ? 3400 : 0} className="mx-auto block w-full max-w-xl cursor-grab select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring active:cursor-grabbing" />
        <p className="pointer-events-none absolute left-4 top-4 rounded-2xl bg-card px-4 py-2 text-sm shadow-sm" aria-hidden="true">
          {shown === 0 ? <><b className="font-semibold">A pallet</b>, on its way to the tip</> : <>Was a pallet. Now <b className="font-semibold text-primary">{NAMES[shown]}</b></>}
        </p>
        <div className="flex items-center justify-between gap-3 px-4 pb-4 text-sm text-muted-foreground">
          <span>Drag to rebuild. Same 12 pieces.</span>
          <button type="button" onClick={() => setPlaying(!playing)} aria-label={playing ? "Pause the animation" : "Play the animation"} className="flex size-10 items-center justify-center rounded-full bg-card text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
          </button>
        </div>
      </div>
    </section>
  );
}

/** Stands in for "Just listed" until there is something to list. */
function FirstMakers() {
  return (
    <div className="panel px-6 py-10 text-center">
      <h2 className="text-3xl">Be the first to list</h2>
      <p className="mt-2 text-muted-foreground">Nobody has listed anything yet. Pick a tag, or bring your own.</p>
      <div className="mx-auto mt-8 max-w-3xl border-t-4 border-[var(--taupe)]">
        <ul className="grid grid-cols-2 gap-y-6 md:grid-cols-4">
          {blanks.map((was) => (
            <li key={was} className="min-w-0">
              <Link to={`/add-product?was=${encodeURIComponent(was)}`} className="inline-block max-w-full rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <Tag>Was {was}?</Tag>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <Button asChild className="mt-8"><Link to="/add-product">List the first item</Link></Button>
    </div>
  );
}

function WhatWasIt() {
  const [was, setWas] = useState("");
  const navigate = useNavigate();
  return (
    <section className="page pt-20">
      <form
        className="grid items-center gap-6 overflow-hidden rounded-3xl bg-primary px-6 py-10 text-primary-foreground md:grid-cols-2 md:px-10"
        onSubmit={(e) => { e.preventDefault(); navigate(`/add-product${was.trim() ? `?was=${encodeURIComponent(was.trim())}` : ""}`); }}
      >
        <div>
          <label htmlFor="was" className="block text-3xl font-semibold">What did yours use to be?</label>
          <div className="mt-5 flex max-w-md flex-col gap-3 sm:flex-row">
            <input id="was" value={was} onChange={(e) => setWas(e.target.value)} maxLength={80} placeholder="a broken ladder" autoComplete="off"
              className="h-11 min-w-0 flex-1 rounded-full border-0 bg-card px-5 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mint)]" />
            <Button type="submit" size="lg" variant="secondary">List it</Button>
          </div>
        </div>
        <div className="min-h-24 min-w-0 md:text-center" aria-hidden="true">
          <Tag big className="text-foreground">Was {was.trim() || "..."}</Tag>
        </div>
      </form>
    </section>
  );
}
