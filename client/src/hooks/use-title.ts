import { useEffect } from "react";

export function useTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} · Upcycle Hub` : "Upcycle Hub";
  }, [title]);
}
