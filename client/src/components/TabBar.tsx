import { NavLink, useLocation } from "react-router-dom";
import { Home, LayoutGrid, MessageCircle, Plus, UserRound } from "lucide-react";
import { useMe } from "@/hooks/use-me";
import { cn } from "@/lib/utils";

const tabs = [
  { to: "/", label: "Home", Icon: Home },
  { to: "/browse", label: "Browse", Icon: LayoutGrid },
  { to: "/add-product", label: "Sell", Icon: Plus },
  { to: "/messages", label: "Messages", Icon: MessageCircle },
  { to: "/profile", label: "You", Icon: UserRound },
];

/** Phone navigation. Hidden where a page has its own bottom controls: a listing and an open chat. */
export const useTabBar = () => !/^\/(product|messages)\/./.test(useLocation().pathname);

export default function TabBar() {
  const { data: me } = useMe();
  if (!useTabBar()) return null;
  return (
    <nav aria-label="Tabs" className="fixed inset-x-0 bottom-0 z-40 border-t bg-card pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="grid grid-cols-5">
        {tabs.map(({ to, label, Icon }) => (
          <li key={to}>
            <NavLink to={to} end={to === "/"} className={({ isActive }) => cn("flex h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-muted-foreground", isActive && "text-primary")}>
              <span className={cn("relative flex h-7 items-center justify-center rounded-full px-3 transition-colors", to === "/add-product" && "bg-primary text-primary-foreground")}>
                <Icon className="size-5" strokeWidth={1.75} />
                {to === "/messages" && !!me?.unread && <span className="absolute right-1 top-0 size-2 rounded-full bg-primary"><span className="sr-only">Unread</span></span>}
              </span>
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
