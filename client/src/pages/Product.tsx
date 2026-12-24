import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import type { ProductDetail } from "@shared/api";
import Person from "@/components/Person";
import SaveButton from "@/components/SaveButton";
import { Empty, LoadError, Loading } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAuth, useSignInUrl } from "@/context/auth";
import { useTitle } from "@/hooks/use-title";
import { api, ApiError, imageUrl } from "@/lib/api";
import { formatPrice, STATUS_LABEL } from "@/lib/format";
import { cn } from "@/lib/utils";

export default function Product() {
  const { id } = useParams();
  const { data: product, error, refetch } = useQuery({ queryKey: ["product", Number(id)], queryFn: () => api<ProductDetail>(`/products/${id}`) });
  useTitle(product?.title);

  useEffect(() => {
    // Once per tab, so reloading does not inflate the count.
    const key = `viewed-${id}`;
    if (!product || sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    api(`/products/${id}/view`, { method: "POST" }).catch(() => {});
  }, [id, !product]);

  if (error instanceof ApiError && error.status === 404) {
    return (
      <div className="page py-10">
        <Empty title="This listing is gone" action={<Button asChild><Link to="/browse">Browse items</Link></Button>}>The seller removed it, or the link is wrong.</Empty>
      </div>
    );
  }
  if (error) return <div className="page py-10"><LoadError error={error} retry={refetch} /></div>;
  if (!product) return <Loading />;
  return <Detail key={product.id} product={product} />;
}

function Detail({ product }: { product: ProductDetail }) {
  const { userId } = useAuth();
  const [shown, setShown] = useState(0);
  const { seller } = product;
  const facts = [
    ["Condition", product.condition], ["Category", product.category], ["Location", product.location],
    ["Listed", format(new Date(product.createdAt), "MMMM d, yyyy")],
  ];

  return (
    <div className="page grid gap-10 py-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-14">
      <div>
        <div className="relative aspect-square overflow-hidden rounded-2xl bg-muted">
          <img src={imageUrl(product.imageIds[shown] ?? product.imageIds[0])} alt={product.title} className="size-full object-cover" />
          {product.madeFrom && <span className="tag absolute bottom-4 left-4 max-w-[calc(100%-2rem)] text-[15px]">Was {product.madeFrom}</span>}
        </div>
        {product.imageIds.length > 1 && (
          <ul className="mt-3 grid grid-cols-6 gap-3">
            {product.imageIds.map((imageId, i) => (
              <li key={imageId}>
                <button type="button" aria-label={`Show photo ${i + 1}`} aria-current={i === shown} onClick={() => setShown(i)}
                  className={cn("block aspect-square w-full overflow-hidden rounded-lg ring-offset-2 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", i === shown && "ring-2 ring-foreground")}>
                  <img src={imageUrl(imageId)} alt="" className="size-full object-cover" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-4xl [overflow-wrap:anywhere]">{product.title}</h1>
          <SaveButton id={product.id} title={product.title} saved={product.saved} className="shrink-0 border" />
        </div>
        <p className="mt-3 flex items-center gap-3 text-2xl tabular-nums">
          {formatPrice(product.price)}
          {product.status !== "active" && <span className="rounded-md bg-foreground px-2 py-1 text-xs font-medium text-white">{STATUS_LABEL[product.status]}</span>}
        </p>

        <div className="mt-8">
          {userId === seller.id
            ? <Button asChild variant="outline"><Link to={`/edit-product/${product.id}`}>Edit your listing</Link></Button>
            : <Contact product={product} />}
        </div>

        <p className="mt-8 whitespace-pre-line leading-7 [overflow-wrap:anywhere]">{product.description}</p>

        <dl className="mt-8 divide-y border-y text-sm">
          {facts.map(([term, value]) => (
            <div key={term} className="flex justify-between gap-6 py-3"><dt className="text-muted-foreground">{term}</dt><dd className="text-right">{value}</dd></div>
          ))}
        </dl>

        <Link to={`/members/${seller.id}`} className="mt-8 flex items-center gap-4 rounded-xl transition-colors hover:text-primary">
          <Person name={seller.name} avatarUrl={seller.avatarUrl} className="size-12" />
          <span>
            <span className="block font-medium">{seller.name}</span>
            <span className="block text-sm text-muted-foreground">Member since {format(new Date(seller.createdAt), "MMMM yyyy")}</span>
          </span>
        </Link>
      </div>
    </div>
  );
}

function Contact({ product }: { product: ProductDetail }) {
  const { userId } = useAuth();
  const signInUrl = useSignInUrl();
  const navigate = useNavigate();
  const client = useQueryClient();
  const [content, setContent] = useState("");
  const send = useMutation({
    mutationFn: () => api<{ id: number }>(`/products/${product.id}/conversation`, { method: "POST", body: { content } }),
    onSuccess: ({ id }) => {
      client.invalidateQueries({ queryKey: ["conversations"] });
      navigate(`/messages/${id}`);
    },
  });
  const firstName = product.seller.name.split(" ")[0];

  if (product.status === "sold") return <p className="text-muted-foreground">This one has found a home. {firstName} may have <Link to={`/members/${product.seller.id}`} className="text-primary underline underline-offset-4">other items</Link>.</p>;
  if (!userId) return <Button asChild size="lg" className="w-full"><Link to={signInUrl}>Sign in to message {firstName}</Link></Button>;
  return (
    <form className="panel p-4" onSubmit={(e) => { e.preventDefault(); if (content.trim()) send.mutate(); }}>
      <label htmlFor="message" className="mb-2 block text-sm font-medium">Message {firstName}</label>
      <Textarea id="message" rows={3} maxLength={2000} placeholder="Ask about size, finish, price or pickup" value={content} onChange={(e) => setContent(e.target.value)} />
      {send.error && <p role="alert" className="mt-2 text-sm text-destructive">{send.error.message}</p>}
      <Button type="submit" className="mt-3 w-full" disabled={!content.trim() || send.isPending}>{send.isPending ? "Sending" : "Send message"}</Button>
    </form>
  );
}
