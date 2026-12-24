import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Heart, Menu, MessageCircle, Plus, X } from "lucide-react";
import Person from "@/components/Person";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/context/auth";
import { useMe } from "@/hooks/use-me";
import { cn } from "@/lib/utils";

export const Logo = () => (
  <span className="flex items-center gap-2 font-display text-lg font-semibold">
    <svg className="size-6 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
    </svg>
    Upcycle Hub
  </span>
);

const linkClass = ({ isActive }: { isActive: boolean }) =>
  cn("rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground", isActive && "bg-secondary text-foreground");

export default function Header() {
  const { isLoaded, userId, signOut } = useAuth();
  const { data: me } = useMe();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  const links = [
    { to: "/browse", label: "Browse" },
    ...(userId ? [{ to: "/dashboard", label: "Selling" }] : []),
    { to: "/about", label: "About" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b bg-background">
      <div className="page flex h-16 items-center gap-2">
        <Link to="/" className="mr-4 rounded-lg"><Logo /></Link>
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {links.map((link) => <NavLink key={link.to} to={link.to} className={linkClass}>{link.label}</NavLink>)}
        </nav>

        <div className="ml-auto flex items-center gap-1">
          {userId ? (
            <>
              <Button asChild variant="ghost" size="icon"><Link to="/saved" aria-label="Saved items"><Heart strokeWidth={1.75} /></Link></Button>
              <Button asChild variant="ghost" size="icon" className="relative">
                <Link to="/messages" aria-label={me?.unread ? `Messages, ${me.unread} unread` : "Messages"}>
                  <MessageCircle strokeWidth={1.75} />
                  {!!me?.unread && (
                    <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-medium tabular-nums text-white">{me.unread}</span>
                  )}
                </Link>
              </Button>
              <Button asChild size="sm" className="mx-2 hidden sm:inline-flex"><Link to="/add-product"><Plus />List an item</Link></Button>
              <DropdownMenu>
                <DropdownMenuTrigger className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2" aria-label="Your account">
                  <Person name={me?.name ?? " "} avatarUrl={me?.avatarUrl ?? null} className="size-9" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <div className="truncate px-2 py-1.5 text-sm font-medium">{me?.name}</div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild><Link to="/profile">Your profile</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link to="/dashboard">Your listings</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link to="/settings">Settings</Link></DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => signOut()}>Sign out</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : isLoaded && (
            <>
              <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex"><Link to="/sign-in">Sign in</Link></Button>
              <Button asChild size="sm"><Link to="/sign-up">Join</Link></Button>
            </>
          )}
          <Button variant="ghost" size="icon" className="md:hidden" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </Button>
        </div>
      </div>
      {open && (
        <nav id="mobile-menu" className="page flex flex-col gap-1 border-t py-3 md:hidden" aria-label="Mobile">
          {links.map((link) => <NavLink key={link.to} to={link.to} className={linkClass}>{link.label}</NavLink>)}
          <NavLink to={userId ? "/add-product" : "/sign-in"} className={linkClass}>{userId ? "List an item" : "Sign in"}</NavLink>
        </nav>
      )}
    </header>
  );
}
