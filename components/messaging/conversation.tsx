"use client";

import { Check, CheckCheck, Loader2, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useAction } from "@/components/admin/use-action";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { sendDirectMessage } from "@/lib/actions/administration";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

export type ThreadMessage = { id: string; body: string; mine: boolean; created_at: string; read_at: string | null };

export function Conversation({ recipientId, messages, canReply }: { recipientId: string; messages: ThreadMessage[]; canReply: boolean }) {
  const [body, setBody] = useState("");
  const { pending, run } = useAction();
  const end = useRef<HTMLLIElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length]);

  const send = () => {
    if (!body.trim() || pending) return;
    run(() => sendDirectMessage(recipientId, body), () => setBody(""));
  };

  return (
    <div className="surface flex flex-col p-4">
      <ol className="no-scrollbar flex max-h-[58dvh] min-h-48 flex-col gap-3 overflow-y-auto pb-2" aria-label="Messages">
        {messages.length === 0 && <li className="m-auto text-muted-foreground">Écrivez le premier message.</li>}
        {messages.map((message) => (
          <li key={message.id} className={cn("flex max-w-[85%] flex-col animate-fade-in", message.mine ? "items-end self-end" : "items-start self-start")}>
            <p className={cn("whitespace-pre-wrap rounded-2xl px-4 py-2.5", message.mine ? "rounded-br-sm bg-primary text-primary-foreground" : "rounded-bl-sm bg-muted")}>{message.body}</p>
            <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
              {formatDateTime(message.created_at)}
              {message.mine && (message.read_at ? <CheckCheck aria-label="Lu" className="h-3.5 w-3.5 text-primary" /> : <Check aria-label="Envoyé" className="h-3.5 w-3.5" />)}
            </p>
          </li>
        ))}
        <li ref={end} aria-hidden />
      </ol>
      {canReply ? (
        <div className="mt-3 flex items-end gap-2 border-t pt-3">
          <Textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) send();
            }}
            rows={2}
            maxLength={4000}
            placeholder="Votre message (Ctrl + Entrée pour envoyer)"
            aria-label="Votre message"
          />
          <Button size="icon" className="h-11 w-11 shrink-0" disabled={pending || !body.trim()} onClick={send} aria-label="Envoyer">
            {pending ? <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> : <Send aria-hidden className="h-4 w-4" />}
          </Button>
        </div>
      ) : (
        <p className="mt-3 border-t pt-3 text-sm text-muted-foreground">Vous ne pouvez plus répondre à cette personne.</p>
      )}
    </div>
  );
}
