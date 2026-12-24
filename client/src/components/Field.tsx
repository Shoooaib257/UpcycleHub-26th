import type { ReactNode } from "react";
import { Label } from "@/components/ui/label";

type Props = {
  id: string; label: string; hint?: string; error?: string; className?: string;
  children: (props: { id: string; "aria-invalid": boolean; "aria-describedby"?: string }) => ReactNode;
};

export default function Field({ id, label, hint, error, className, children }: Props) {
  return (
    <div className={className}>
      <Label htmlFor={id} className="mb-2 block">{label}</Label>
      {children({ id, "aria-invalid": !!error, "aria-describedby": error || hint ? `${id}-note` : undefined })}
      {(error || hint) && <p id={`${id}-note`} className={`mt-1.5 text-sm ${error ? "text-destructive" : "text-muted-foreground"}`}>{error || hint}</p>}
    </div>
  );
}
