import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Heart } from "lucide-react";
import { useAuth, useSignInUrl } from "@/context/auth";
import { toast } from "@/hooks/use-toast";
import { api } from "@/lib/api";
import { stitch } from "@/lib/stitch";
import { cn } from "@/lib/utils";

export default function SaveButton({ id, title, saved, className }: { id: number; title: string; saved: boolean; className?: string }) {
  const { userId } = useAuth();
  const signInUrl = useSignInUrl();
  const navigate = useNavigate();
  const client = useQueryClient();
  // What the last click asked for, until fresh data arrives.
  const [wanted, setWanted] = useState<boolean | null>(null);
  const on = wanted ?? saved;

  const { mutate, isPending } = useMutation({
    mutationFn: (save: boolean) => api(`/products/${id}/save`, { method: save ? "PUT" : "DELETE" }),
    onMutate: setWanted,
    onSuccess: () => Promise.all([["products"], ["product", id], ["saved"]].map((queryKey) => client.invalidateQueries({ queryKey }))),
    onError: (error) => toast({ title: "Could not update your saved items", description: error.message, variant: "destructive" }),
    onSettled: () => setWanted(null),
  });

  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={`Save ${title}`}
      disabled={isPending}
      onClick={(e) => {
        if (!userId) return navigate(signInUrl);
        if (!on) stitch(e.currentTarget);
        mutate(!on);
      }}
      className={cn("flex size-10 items-center justify-center rounded-full bg-card text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2", className)}
    >
      <Heart className={cn("size-[18px]", on && "fill-primary text-primary")} strokeWidth={1.75} />
    </button>
  );
}
