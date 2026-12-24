import Article, { contactEmail, EmailLink } from "@/components/Article";

export default function Terms() {
  return (
    <Article
      title="Terms of use"
      intro="By using Upcycle Hub you agree to the following."
      sections={[
        ["What we do", "Upcycle Hub lets members list items and talk to each other. A sale is an agreement between buyer and seller. We are not a party to it, we do not handle payment or delivery, and we do not inspect items."],
        ["Your account", "Give accurate details, keep your sign-in safe, and use one account per person. You must be old enough to enter a contract where you live."],
        ["Selling", "Only list things you own and can hand over. Describe them honestly, including faults and any electrical work. Use your own photos."],
        ["Not allowed", "Stolen or counterfeit goods, weapons, drugs, recalled products, live animals, anything illegal to sell, spam, harassment, and attempts to break or overload the site."],
        ["Your content", "You keep the rights to what you post. You allow us to store and show it on the site for as long as it is listed."],
        ["Removal", "We may remove listings or accounts that break these terms."],
        ["Liability", "The site is provided as it is. As far as the law allows, we are not liable for losses from deals between members. Nothing here limits rights you have by law."],
        ...(contactEmail ? [["Contact", <EmailLink />] as [string, React.ReactNode]] : []),
      ]}
    />
  );
}
