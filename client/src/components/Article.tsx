import type { ReactNode } from "react";
import { useTitle } from "@/hooks/use-title";

export const contactEmail = import.meta.env.VITE_CONTACT_EMAIL;
export const EmailLink = () => <a href={`mailto:${contactEmail}`} className="text-primary underline underline-offset-4">{contactEmail}</a>;

export default function Article({ title, intro, sections }: { title: string; intro?: ReactNode; sections: [heading: string, body: ReactNode][] }) {
  useTitle(title);
  return (
    <article className="page py-12">
      <div className="max-w-2xl">
        <h1 className="text-4xl">{title}</h1>
        {intro && <p className="mt-4 text-lg leading-8 text-muted-foreground">{intro}</p>}
        {sections.map(([heading, body]) => (
          <section key={heading} className="mt-10">
            <h2 className="text-xl">{heading}</h2>
            <div className="mt-2 leading-7 text-muted-foreground">{body}</div>
          </section>
        ))}
      </div>
    </article>
  );
}
