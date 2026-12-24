import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Send } from "lucide-react";
import { format } from "date-fns";
import type { ChatMessage, ConversationSummary } from "@shared/api";
import Person from "@/components/Person";
import { Empty, LoadError, Loading } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/auth";
import { useTitle } from "@/hooks/use-title";
import { api, imageUrl } from "@/lib/api";
import { shortTime } from "@/lib/format";
import { cn } from "@/lib/utils";

// shortcut: polling, because serverless functions cannot hold a WebSocket open. React Query pauses it in hidden tabs.
const CHAT_POLL_MS = 4_000;
const LIST_POLL_MS = 15_000;

export default function Messages() {
  useTitle("Messages");
  const { id } = useParams();
  const { data, error, isFetching, refetch } = useQuery({ queryKey: ["conversations"], queryFn: () => api<ConversationSummary[]>("/conversations"), refetchInterval: LIST_POLL_MS });

  if (error && !data) return <div className="page py-10"><LoadError error={error} retry={refetch} /></div>;
  if (!data) return <Loading />;
  if (data.length === 0 && !isFetching) {
    return (
      <div className="page py-10">
        <h1 className="mb-8 text-4xl">Messages</h1>
        <Empty title="No messages yet" action={<Button asChild><Link to="/browse">Browse items</Link></Button>}>Chats start from a listing. Find something you like and write to its maker.</Empty>
      </div>
    );
  }
  const active = data.find((c) => String(c.id) === id);

  return (
    <div className="page flex flex-1 flex-col py-6 lg:py-10">
      <h1 className={cn("mb-6 text-4xl", id && "hidden lg:block")}>Messages</h1>
      <div className={cn("panel grid md:h-[calc(100dvh-8rem)] min-h-[26rem] overflow-hidden lg:h-[40rem] lg:grid-cols-[20rem_minmax(0,1fr)]", id ? "h-[calc(100dvh-8rem)]" : "h-[calc(100dvh-16rem)]")}>
        <ul className={cn("overflow-y-auto lg:border-r", id && "hidden lg:block")} aria-label="Chats">
          {data.map((c) => (
            <li key={c.id} className="border-b">
              <NavLink to={`/messages/${c.id}`} className={({ isActive }) => cn("flex gap-3 p-4 transition-colors hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring", isActive && "bg-secondary")}>
                <Person name={c.other.name} avatarUrl={c.other.avatarUrl} className="size-10" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-sm font-medium">{c.other.name}</span>
                    <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{shortTime(c.lastMessageAt)}</span>
                  </span>
                  <span className="block truncate text-sm text-muted-foreground">{c.productTitle}</span>
                  <span className="flex items-center gap-2">
                    <span className={cn("truncate text-sm", c.unread ? "font-medium" : "text-muted-foreground")}>{c.lastMessage}</span>
                    {c.unread && <span className="ml-auto size-2 shrink-0 rounded-full bg-primary"><span className="sr-only">Unread</span></span>}
                  </span>
                </span>
              </NavLink>
            </li>
          ))}
        </ul>
        {active ? <Chat key={active.id} chat={active} /> : (
          <p className={cn("m-auto p-6 text-muted-foreground", !id && "hidden lg:block")}>{!id ? "Choose a chat to read it" : isFetching ? "Loading" : "This chat does not exist"}</p>
        )}
      </div>
    </div>
  );
}

function Chat({ chat }: { chat: ConversationSummary }) {
  const { userId } = useAuth();
  const client = useQueryClient();
  const [draft, setDraft] = useState("");
  const log = useRef<HTMLDivElement>(null);
  const key = ["messages", chat.id];
  const { data: messages, error, refetch } = useQuery({ queryKey: key, queryFn: () => api<ChatMessage[]>(`/conversations/${chat.id}/messages`), refetchInterval: CHAT_POLL_MS });

  const newest = messages?.at(-1);
  useEffect(() => { log.current?.scrollTo(0, log.current.scrollHeight); }, [newest?.id]);
  // Read when opened, and again whenever the other person writes while it is open.
  useEffect(() => {
    if (!newest || (newest.senderId === userId && !chat.unread)) return;
    api(`/conversations/${chat.id}/read`, { method: "POST" })
      .then(() => Promise.all([client.invalidateQueries({ queryKey: ["conversations"] }), client.invalidateQueries({ queryKey: ["me"] })]))
      .catch(() => {});
  }, [newest?.id]);

  const send = useMutation({
    mutationFn: (content: string) => api<ChatMessage>(`/conversations/${chat.id}/messages`, { method: "POST", body: { content } }),
    onSuccess: (message, content) => {
      client.setQueryData<ChatMessage[]>(key, (old = []) => (old.some((m) => m.id === message.id) ? old : [...old, message]));
      // Keep anything typed while this was on its way.
      setDraft((current) => (current.trim() === content ? "" : current));
      client.invalidateQueries({ queryKey: ["conversations"] });
    },
  });
  const submit = () => { if (draft.trim() && !send.isPending) send.mutate(draft.trim()); };

  return (
    <section className="flex min-h-0 min-w-0 flex-col" aria-label={`Chat with ${chat.other.name}`}>
      <header className="flex items-center gap-3 border-b p-3">
        <Button asChild variant="ghost" size="icon" className="lg:hidden"><Link to="/messages" aria-label="All chats"><ArrowLeft /></Link></Button>
        {chat.imageId && <img src={imageUrl(chat.imageId)} alt="" className="size-10 rounded-lg object-cover" />}
        <div className="min-w-0">
          <Link to={`/members/${chat.other.id}`} className="block truncate text-sm font-medium hover:underline">{chat.other.name}</Link>
          {chat.productId
            ? <Link to={`/product/${chat.productId}`} className="block truncate text-sm text-muted-foreground hover:underline">{chat.productTitle}</Link>
            : <span className="block truncate text-sm text-muted-foreground">{chat.productTitle}, listing removed</span>}
        </div>
      </header>

      <div ref={log} className="flex-1 overflow-y-auto p-4" role="log" aria-label="Messages" tabIndex={0}>
        {error && !messages && <LoadError error={error} retry={refetch} />}
        <ol className="flex min-h-full flex-col justify-end gap-2">
          {messages?.map((m, i) => {
            const mine = m.senderId === userId;
            const day = format(new Date(m.createdAt), "MMMM d");
            const newDay = i === 0 || day !== format(new Date(messages[i - 1].createdAt), "MMMM d");
            return (
              <li key={m.id} className="flex flex-col duration-200 animate-in fade-in slide-in-from-bottom-2">
                {newDay && <span className="my-3 self-center text-xs text-muted-foreground">{day}</span>}
                <div className={cn("max-w-[80%] rounded-2xl px-4 py-2", mine ? "self-end bg-primary text-white" : "self-start bg-secondary")}>
                  <span className="sr-only">{mine ? "You" : chat.other.name}: </span>
                  <p className="whitespace-pre-line text-[15px] [overflow-wrap:anywhere]">{m.content}</p>
                  <time dateTime={m.createdAt} className={cn("mt-0.5 block text-right text-xs tabular-nums", mine ? "text-white/80" : "text-muted-foreground")}>{format(new Date(m.createdAt), "HH:mm")}</time>
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      <form className="border-t p-3" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        {send.error && <p role="alert" className="mb-2 text-sm text-destructive">{send.error.message}</p>}
        <div className="flex items-end gap-2">
          <Textarea
            aria-label="Write a message" placeholder="Write a message" rows={1} maxLength={2000} className="max-h-40 min-h-10 resize-none"
            value={draft} onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); } }}
          />
          <Button type="submit" size="icon" className="shrink-0" aria-label="Send" disabled={!draft.trim() || send.isPending}><Send /></Button>
        </div>
      </form>
    </section>
  );
}
