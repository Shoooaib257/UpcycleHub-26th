import { useQuery } from "@tanstack/react-query";
import type { Me } from "@shared/api";
import { useAuth } from "@/context/auth";
import { api } from "@/lib/api";

export function useMe() {
  const { userId } = useAuth();
  return useQuery({ queryKey: ["me"], queryFn: () => api<Me>("/me"), enabled: !!userId, refetchInterval: 30_000 });
}
