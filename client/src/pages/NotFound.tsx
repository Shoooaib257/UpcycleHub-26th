import { Link } from "react-router-dom";
import { Empty } from "@/components/states";
import { Button } from "@/components/ui/button";
import { useTitle } from "@/hooks/use-title";

export default function NotFound() {
  useTitle("Page not found");
  return <div className="page py-16"><Empty title="There is no page here" action={<Button asChild><Link to="/browse">Browse items</Link></Button>}>The address may be mistyped, or the page has moved.</Empty></div>;
}
