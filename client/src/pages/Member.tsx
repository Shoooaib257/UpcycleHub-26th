import { Link, useParams, useSearchParams } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import type { ProductPage, PublicUser } from "@shared/api";
import Person from "@/components/Person";
import { ProductGrid, ProductGridSkeleton } from "@/components/ProductCard";
import { Empty, LoadError, Loading } from "@/components/states";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/auth";
import { useTitle } from "@/hooks/use-title";
import { api, ApiError } from "@/lib/api";

export default function Member() {
  const { id = "" } = useParams();
  const { userId } = useAuth();
  const [params, setParams] = useSearchParams();
  const page = params.get("page") ?? "1";
  const member = useQuery({ queryKey: ["member", id], queryFn: () => api<PublicUser>(`/users/${encodeURIComponent(id)}`) });
  const query = new URLSearchParams({ seller: id, page }).toString();
  const items = useQuery({ queryKey: ["products", query], queryFn: () => api<ProductPage>(`/products?${query}`), placeholderData: keepPreviousData });
  useTitle(member.data?.name);

  if (member.error instanceof ApiError && member.error.status === 404) return <div className="page py-10"><Empty title="No such member">They may have deleted their account.</Empty></div>;
  if (member.error) return <div className="page py-10"><LoadError error={member.error} retry={member.refetch} /></div>;
  if (!member.data) return <Loading />;
  const { name, avatarUrl, bio, location, createdAt } = member.data;

  return (
    <div className="page py-10">
      <div className="flex flex-col gap-6 border-b pb-10 sm:flex-row sm:items-start">
        <Person name={name} avatarUrl={avatarUrl} className="size-20 text-xl" />
        <div className="min-w-0 flex-1">
          <h1 className="text-4xl [overflow-wrap:anywhere]">{name}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{location && `${location}. `}Member since {format(new Date(createdAt), "MMMM yyyy")}</p>
          {bio && <p className="mt-4 max-w-2xl whitespace-pre-line leading-7 [overflow-wrap:anywhere]">{bio}</p>}
        </div>
        {userId === id && <Button asChild variant="outline"><Link to="/settings">Edit profile</Link></Button>}
      </div>
      <div className="pt-10">
        {items.error ? <LoadError error={items.error} retry={items.refetch} />
          : !items.data ? <ProductGridSkeleton count={4} />
          : items.data.products.length ? <ProductGrid items={items.data.products} />
          : <Empty title="No items here">{name} has nothing listed right now.</Empty>}
        {items.data && items.data.pages > 1 && (
          <nav className="mt-12 flex items-center justify-center gap-4" aria-label="Pages">
            <Button variant="outline" disabled={items.data.page <= 1} onClick={() => setParams({ page: String(items.data.page - 1) })}>Previous</Button>
            <span className="text-sm tabular-nums text-muted-foreground">Page {items.data.page} of {items.data.pages}</span>
            <Button variant="outline" disabled={items.data.page >= items.data.pages} onClick={() => setParams({ page: String(items.data.page + 1) })}>Next</Button>
          </nav>
        )}
      </div>
    </div>
  );
}
