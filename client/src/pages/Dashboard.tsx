import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { STATUSES, type MyProduct, type Status } from "@shared/api";
import Choice from "@/components/Choice";
import { Empty, LoadError, Loading } from "@/components/states";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { useTitle } from "@/hooks/use-title";
import { toast } from "@/hooks/use-toast";
import { api, imageUrl } from "@/lib/api";
import { formatPrice, STATUS_LABEL } from "@/lib/format";

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export default function Dashboard() {
  useTitle("Selling");
  const client = useQueryClient();
  const [removing, setRemoving] = useState<MyProduct | null>(null);
  const { data, error, refetch } = useQuery({ queryKey: ["my-products"], queryFn: () => api<MyProduct[]>("/me/products") });

  const refresh = () => Promise.all([["my-products"], ["products"], ["product"], ["saved"]].map((queryKey) => client.invalidateQueries({ queryKey })));
  const failed = (failure: Error) => toast({ title: "That did not work", description: failure.message, variant: "destructive" });
  const setStatus = useMutation({
    mutationFn: ({ id, status }: { id: number; status: Status }) => api(`/products/${id}/status`, { method: "PATCH", body: { status } }),
    onSuccess: refresh, onError: failed,
  });
  const remove = useMutation({
    mutationFn: (id: number) => api(`/products/${id}`, { method: "DELETE" }),
    onSuccess: async () => { await refresh(); toast({ title: "Listing deleted" }); }, onError: failed,
  });

  if (error) return <div className="page py-10"><LoadError error={error} retry={refetch} /></div>;
  if (!data) return <Loading />;

  const sold = data.filter((p) => p.status === "sold");
  const forSale = data.filter((p) => p.status !== "sold");
  const sum = (items: MyProduct[], key: "price" | "views") => items.reduce((total, p) => total + p[key], 0);
  const stats = [
    ["For sale", String(forSale.length), `${formatPrice(sum(forSale, "price"))} asking in total`],
    ["Sold", String(sold.length), `${formatPrice(sum(sold, "price"))} at listed price`],
    ["Views", sum(data, "views").toLocaleString("en-IN"), "Across all your listings"],
  ];

  return (
    <div className="page py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl">Selling</h1>
        <Button asChild><Link to="/add-product"><Plus />List an item</Link></Button>
      </div>

      {data.length === 0 ? (
        <div className="mt-8"><Empty title="Nothing listed yet" action={<Button asChild><Link to="/add-product">List your first item</Link></Button>}>A photo, a price and a line about what it used to be are enough to start.</Empty></div>
      ) : (
        <>
          <dl className="panel mt-8 grid divide-y sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {stats.map(([label, figure, note]) => (
              <div key={label} className="p-6">
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="mt-2 font-display text-3xl font-medium tabular-nums">{figure}</dd>
                <dd className="mt-1 text-sm tabular-nums text-muted-foreground">{note}</dd>
              </div>
            ))}
          </dl>

          <ul className="panel mt-6 divide-y">
            {data.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
                <Link to={`/product/${p.id}`} className="flex min-w-0 flex-1 basis-64 items-center gap-4 rounded-lg hover:underline">
                  <span className="relative size-14 shrink-0">
                    <span className="block size-full overflow-hidden rounded-xl bg-muted">{p.imageId && <img src={imageUrl(p.imageId)} alt="" className="size-full object-cover" />}</span>
                    {p.status === "sold" && <span className="stamp absolute -left-1 top-4 border-2 px-1 py-0 text-[11px]" aria-hidden="true">Sold</span>}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{p.title}</span>
                    <span className="block text-sm tabular-nums text-muted-foreground">{formatPrice(p.price)}</span>
                  </span>
                </Link>
                <span className="basis-full text-sm tabular-nums text-muted-foreground md:basis-60">{plural(p.views, "view")}, {plural(p.saves, "save")}, {plural(p.chats, "chat")}</span>
                <Choice aria-label={`Status of ${p.title}`} className="w-32" value={p.status} onChange={(status) => setStatus.mutate({ id: p.id, status: status as Status })} options={STATUSES.map((value) => ({ value, label: STATUS_LABEL[value] }))} />
                <div className="ml-auto flex md:ml-0">
                  <Button asChild variant="ghost" size="icon"><Link to={`/edit-product/${p.id}`} aria-label={`Edit ${p.title}`}><Pencil strokeWidth={1.75} /></Link></Button>
                  <Button variant="ghost" size="icon" aria-label={`Delete ${p.title}`} onClick={() => setRemoving(p)}><Trash2 strokeWidth={1.75} /></Button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      <AlertDialog open={!!removing} onOpenChange={(open) => !open && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{removing?.title}”?</AlertDialogTitle>
            <AlertDialogDescription>The listing and its photos are deleted for good. Chats about it stay. If it sold, mark it as sold instead.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction className={buttonVariants({ variant: "destructive" })} onClick={() => removing && remove.mutate(removing.id)}>Delete listing</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
