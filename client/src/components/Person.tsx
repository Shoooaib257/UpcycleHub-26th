import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function Person({ name, avatarUrl, className }: { name: string; avatarUrl: string | null; className?: string }) {
  const initials = name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase();
  return (
    <Avatar className={className}>
      {avatarUrl && <AvatarImage src={avatarUrl} alt="" />}
      <AvatarFallback className="bg-[#1f3a2f] text-sm font-medium text-white">{initials}</AvatarFallback>
    </Avatar>
  );
}
