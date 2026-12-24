import Article, { contactEmail, EmailLink } from "@/components/Article";

export default function Help() {
  return (
    <Article
      title="Help"
      sections={[
        ["How do I pay?", "You pay the seller directly, in a way you both agree on in chat. Upcycle Hub does not take payments or hold money, so it cannot refund you. Paying when you collect the item is safest."],
        ["Does Upcycle Hub charge fees?", "No. Listing, buying and messaging are free."],
        ["Who arranges delivery?", "You and the seller do. Many pieces are heavy or fragile, so ask about pickup first."],
        ["How do I avoid scams?", "Look at the item before you pay, meet in a public place, and keep the conversation in the chat here. Be careful with anyone who wants money sent in advance."],
        ["Can I change the price after listing?", "Yes. Open Selling, choose the pencil next to the item and save the new price."],
        ["What do reserved and sold mean?", "Reserved items are hidden from browsing while you finish a sale. Sold items stay on your profile and take no new chats."],
        ["Who can see my email address?", "Nobody on the site. Other members see your name, photo, city and what you write about yourself."],
        ["How do I delete my account?", "Open Settings and choose Delete my account. Your data is removed right away."],
        ...(contactEmail ? [["Still stuck?", <>Write to <EmailLink />.</>] as [string, React.ReactNode]] : []),
      ]}
    />
  );
}
