import { useState } from "react";
import { ChevronLeft, ImagePlus, X } from "lucide-react";
import { MAX_IMAGES } from "@shared/api";
import { toast } from "@/hooks/use-toast";
import { imageUrl } from "@/lib/api";
import { shrinkPhoto } from "@/lib/photo";

export type Photo = { id: string } | { data: string };
const src = (photo: Photo) => ("id" in photo ? imageUrl(photo.id) : `data:image/jpeg;base64,${photo.data}`);

export default function PhotoPicker({ photos, onChange, error }: { photos: Photo[]; onChange: (photos: Photo[]) => void; error?: string }) {
  const [busy, setBusy] = useState(false);
  const room = MAX_IMAGES - photos.length;

  async function add(files: File[]) {
    setBusy(true);
    const added: Photo[] = [];
    // One at a time: decoding six phone photos at once can exhaust memory on a phone.
    for (const file of files.slice(0, room)) {
      try {
        added.push({ data: await shrinkPhoto(file) });
      } catch (err) {
        toast({ title: "Photo not added", description: (err as Error).message, variant: "destructive" });
      }
    }
    if (files.length > room) toast({ title: `Up to ${MAX_IMAGES} photos`, description: "The extra photos were left out" });
    onChange([...photos, ...added]);
    setBusy(false);
  }

  const iconButton = "flex size-8 items-center justify-center rounded-full bg-white text-foreground shadow-sm transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
  return (
    <div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {photos.map((photo, i) => (
          <li key={src(photo).slice(0, 4000) + i} className="relative aspect-square overflow-hidden rounded-xl bg-muted">
            <img src={src(photo)} alt={`Photo ${i + 1}`} className="size-full object-cover" />
            {i === 0 && <span className="absolute bottom-2 left-2 rounded-md bg-foreground px-2 py-1 text-xs font-medium text-white">Cover</span>}
            <div className="absolute right-2 top-2 flex gap-1">
              {i > 0 && (
                <button type="button" className={iconButton} aria-label={`Move photo ${i + 1} earlier`} onClick={() => onChange(photos.map((p, j) => (j === i - 1 ? photo : j === i ? photos[i - 1] : p)))}>
                  <ChevronLeft className="size-4" />
                </button>
              )}
              <button type="button" className={iconButton} aria-label={`Remove photo ${i + 1}`} onClick={() => onChange(photos.filter((_, j) => j !== i))}>
                <X className="size-4" />
              </button>
            </div>
          </li>
        ))}
        {room > 0 && (
          <li>
            <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-input text-sm font-medium text-muted-foreground transition-colors focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 hover:border-primary hover:text-foreground">
              <ImagePlus className="size-5" strokeWidth={1.5} />
              {busy ? "Adding" : "Add photos"}
              <input
                type="file" accept="image/*" multiple disabled={busy} className="sr-only" aria-describedby="images-error"
                onChange={(e) => { const files = Array.from(e.target.files ?? []); e.target.value = ""; if (files.length) add(files); }}
              />
            </label>
          </li>
        )}
      </ul>
      {error && <p id="images-error" className="mt-2 text-sm text-destructive">{error}</p>}
    </div>
  );
}
