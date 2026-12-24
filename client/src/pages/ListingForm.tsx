import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CATEGORIES, CONDITIONS, productInput, type ProductDetail } from "@shared/api";
import Choice from "@/components/Choice";
import Field from "@/components/Field";
import PhotoPicker, { type Photo } from "@/components/PhotoPicker";
import Tag from "@/components/Tag";
import { Empty, LoadError, Loading } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/auth";
import { useMe } from "@/hooks/use-me";
import { useTitle } from "@/hooks/use-title";
import { toast } from "@/hooks/use-toast";
import { api, ApiError, imageUrl } from "@/lib/api";
import { formatPrice, parsePrice } from "@/lib/format";

const blank = { title: "", madeFrom: "", description: "", price: "", category: "", condition: "", location: "", images: [] as Photo[] };
type Values = typeof blank;

export default function ListingForm() {
  const { id } = useParams();
  const { userId } = useAuth();
  const me = useMe();
  const [params] = useSearchParams();
  const existing = useQuery({ queryKey: ["product", Number(id)], queryFn: () => api<ProductDetail>(`/products/${id}`), enabled: !!id });
  useTitle(id ? "Edit listing" : "List an item");

  const error = id ? existing.error : me.error;
  if (error) return <div className="page py-10"><LoadError error={error} retry={id ? existing.refetch : me.refetch} /></div>;
  if (id) {
    const p = existing.data;
    if (!p) return <Loading />;
    if (p.seller.id !== userId) return <div className="page py-10"><Empty title="This is not your listing" action={<Button asChild><Link to="/dashboard">Your listings</Link></Button>} /></div>;
    return <Editor id={id} initial={{ ...p, price: (p.price / 100).toFixed(2), images: p.imageIds.map((imageId) => ({ id: imageId })) }} />;
  }
  return me.data ? <Editor initial={{ ...blank, location: me.data.location, madeFrom: (params.get("was") ?? "").slice(0, 80) }} /> : <Loading />;
}

function Editor({ id, initial }: { id?: string; initial: Values }) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const [values, setValues] = useState<Values>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = <K extends keyof Values>(key: K) => (value: Values[K]) => {
    setValues((old) => ({ ...old, [key]: value }));
    setErrors(({ [key]: _, ...rest }) => rest);
  };
  const text = (key: "title" | "madeFrom" | "description" | "price" | "location") => ({
    value: values[key], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(key)(e.target.value),
  });

  const save = useMutation({
    mutationFn: (body: unknown) => api<{ id: number }>(id ? `/products/${id}` : "/products", { method: id ? "PUT" : "POST", body }),
    onSuccess: async (saved) => {
      await Promise.all([["products"], ["product", saved.id], ["my-products"], ["saved"]].map((queryKey) => client.invalidateQueries({ queryKey })));
      toast({ title: id ? "Changes saved" : "Your item is listed" });
      navigate(`/product/${saved.id}`, { state: { justListed: !id } });
    },
    onError: (error) => {
      if (error instanceof ApiError) showErrors(error.fields);
      toast({ title: "Not saved", description: error.message, variant: "destructive" });
    },
  });

  function showErrors(fields: Record<string, string>) {
    setErrors(fields);
    const first = document.getElementById(Object.keys(fields)[0]?.split(".")[0]);
    first?.focus();
    first?.scrollIntoView({ block: "center" });
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const price = parsePrice(values.price);
    const result = productInput.safeParse({ ...values, price: price ?? 0 });
    if (result.success) return save.mutate(result.data);
    const fields: Record<string, string> = {};
    for (const issue of result.error.issues) fields[String(issue.path[0])] ??= issue.message;
    if (price === null) fields.price = "Enter a price like 1450 or 99.50";
    showErrors(fields);
  }

  return (
    <form noValidate onSubmit={submit} className="page grid gap-10 py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-14">
      <div>
        <h1 className="text-4xl">{id ? "Edit listing" : "List an item"}</h1>
        <div id="images" tabIndex={-1} className="mt-8 outline-none" role="group" aria-label="Photos">
          <PhotoPicker photos={values.images} onChange={set("images")} error={errors.images} />
        </div>
        <p className="mt-3 text-sm text-muted-foreground">Daylight and a plain background work best. The first photo is the cover.</p>
        <Preview values={values} />
      </div>

      <div className="panel grid content-start gap-6 p-6 sm:grid-cols-2">
        <Field id="title" label="Title" error={errors.title} className="sm:col-span-2">
          {(props) => <Input {...props} {...text("title")} maxLength={100} placeholder="Rolling coffee table" />}
        </Field>
        <Field id="madeFrom" label="What was it before?" hint={values.madeFrom.trim() ? undefined : "Optional, and the first thing buyers notice"} error={errors.madeFrom} className="sm:col-span-2">
          {(props) => (
            <>
              <Input {...props} {...text("madeFrom")} maxLength={80} placeholder="a shipping pallet" />
            </>
          )}
        </Field>
        <Field id="description" label="Description" error={errors.description} className="sm:col-span-2">
          {(props) => <Textarea {...props} {...text("description")} rows={7} maxLength={4000} placeholder="How you made it, dimensions, wear, and anything a buyer should know" />}
        </Field>
        <Field id="price" label="Price in rupees" error={errors.price}>
          {(props) => <Input {...props} {...text("price")} inputMode="decimal" placeholder="1,450" />}
        </Field>
        <Field id="location" label="City and state" error={errors.location}>
          {(props) => <Input {...props} {...text("location")} maxLength={100} placeholder="Pune, Maharashtra" />}
        </Field>
        <Field id="category" label="Category" error={errors.category}>
          {(props) => <Choice {...props} value={values.category} onChange={set("category")} options={CATEGORIES} placeholder="Choose" />}
        </Field>
        <Field id="condition" label="Condition" error={errors.condition}>
          {(props) => <Choice {...props} value={values.condition} onChange={set("condition")} options={CONDITIONS} placeholder="Choose" />}
        </Field>
        <div className="flex justify-end gap-3 border-t pt-6 sm:col-span-2">
          <Button asChild variant="ghost"><Link to="/dashboard">Cancel</Link></Button>
          <Button type="submit" disabled={save.isPending}>{save.isPending ? "Saving" : id ? "Save changes" : "Publish listing"}</Button>
        </div>
      </div>
    </form>
  );
}

/** How the listing will look on the shelf, filled in as you type. */
function Preview({ values }: { values: Values }) {
  const cover = values.images[0];
  const price = parsePrice(values.price);
  const was = values.madeFrom.trim();
  // Photo is either already stored (it has an id) or still in the browser as base64.
  const src = !cover ? null : "id" in cover ? imageUrl(cover.id) : `data:image/jpeg;base64,${cover.data}`;
  return (
    <div className="mt-8 hidden max-w-xs lg:block" aria-hidden="true">
      <p className="mb-2 text-sm font-medium text-muted-foreground">On the shelf</p>
      <div className="relative rounded-3xl border bg-card p-2">
        <div className="aspect-square overflow-hidden rounded-2xl bg-muted">{src && <img src={src} alt="" className="size-full object-cover" />}</div>
        {was && <Tag drop className="absolute left-5 top-0 max-w-[calc(100%-2.5rem)]">Was {was}</Tag>}
        <div className="flex items-baseline justify-between gap-3 px-2 py-3">
          <p className="min-w-0 truncate font-medium">{values.title.trim() || "Your title"}</p>
          <p className="font-semibold tabular-nums text-primary">{price ? formatPrice(price) : "₹"}</p>
        </div>
      </div>
    </div>
  );
}
