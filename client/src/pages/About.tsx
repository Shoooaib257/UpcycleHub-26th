import { Link } from "react-router-dom";
import Article from "@/components/Article";
import { Button } from "@/components/ui/button";
import workshop from "@/assets/workshop.webp";

export default function About() {
  return (
    <>
      <Article
        title="About Upcycle Hub"
        intro="Upcycle Hub is a marketplace for things that were on their way to landfill until somebody rebuilt them."
        sections={[
          ["What counts as upcycling", "Recycling breaks a thing down to raw material. Upcycling keeps the material as it is and makes something more useful from it. A pallet becomes a table, two worn pairs of jeans become a bag. Repaired and pre-loved items are welcome too."],
          ["For makers", "List a piece with photos, a price and a line about what it used to be. Buyers write to you directly, and you decide how it changes hands."],
          ["For buyers", "Search by item or by material, save what you like, and ask the maker anything before you buy. You deal with the person who did the work."],
        ]}
      />
      <div className="page"><img src={workshop} alt="A workshop shelf of rebuilt pieces" className="mb-8 max-h-96 w-full rounded-3xl object-cover" loading="lazy" /></div>
      <div className="page flex flex-wrap gap-3">
        <Button asChild><Link to="/browse">Browse items</Link></Button>
        <Button asChild variant="outline"><Link to="/add-product">Sell a piece</Link></Button>
      </div>
    </>
  );
}
