import { Link } from "react-router-dom";
import { Logo } from "@/components/Header";

const links = [["/browse", "Browse"], ["/about", "About"], ["/faq", "Help"], ["/terms", "Terms"], ["/privacy", "Privacy"]];

export default function Footer() {
  return (
    <footer className="mt-20 border-t bg-card">
      <div className="page flex flex-col gap-6 py-10 sm:flex-row sm:items-center sm:justify-between">
        <Logo />
        <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground" aria-label="Footer">
          {links.map(([to, label]) => <Link key={to} to={to} className="transition-colors hover:text-foreground">{label}</Link>)}
        </nav>
      </div>
    </footer>
  );
}
