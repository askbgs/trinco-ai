"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, Bot, History, Loader2, MessageSquarePlus, Route, Send, Square, Trash2, User } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/client";
import { localeNames, locales } from "@/lib/i18n/config";
import { api } from "@/lib/fetcher";
import { loadDraft } from "@/lib/itinerary-draft";
import { Markdown } from "./markdown";
import { Button } from "@/components/ui/button";
import { Textarea, Select } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { ConfirmButton } from "@/components/ui/confirm";
import { cn } from "@/lib/utils";

type Msg = { id: string; role: "user" | "assistant"; content: string; error?: boolean };
type Convo = { id: string; title: string; updatedAt: string };

const uid = () => Math.random().toString(36).slice(2, 10);

export function ChatInterface({ signedIn, aiConfigured, guestLimit }: { signedIn: boolean; aiConfigured: boolean; guestLimit: number }) {
  const { t, raw, locale } = useI18n();
  const params = useSearchParams();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [replyLang, setReplyLang] = useState<"auto" | "en" | "ta" | "si">("auto");
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [convos, setConvos] = useState<Convo[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [itineraryContext, setItineraryContext] = useState<{ title: string; json: string } | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const autoSent = useRef(false);

  const refreshConvos = useCallback(async () => {
    if (!signedIn) return;
    try {
      const res = await api<{ conversations: Convo[] }>("/api/conversations");
      setConvos(res.conversations);
    } catch {
      /* ignore */
    }
  }, [signedIn]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- async fetch; state is set after the response
    refreshConvos();
  }, [refreshConvos]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  const send = useCallback(
    async (text: string) => {
      const message = text.trim();
      if (!message || busy) return;
      if (!aiConfigured) {
        toast.error(t("assistant.notConfigured"));
        return;
      }
      const userMsg: Msg = { id: uid(), role: "user", content: message };
      const botId = uid();
      const history = messages.filter((m) => !m.error).map(({ role, content }) => ({ role, content }));
      setMessages((m) => [...m, userMsg, { id: botId, role: "assistant", content: "" }]);
      setInput("");
      setBusy(true);
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        const res = await fetch("/api/ai/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message, conversationId, history, language: replyLang, itineraryContext: itineraryContext?.json }),
          signal: controller.signal,
        });
        if (!res.ok || !res.body) {
          const err = await res.json().catch(() => null);
          const msg = res.status === 429 ? t("common.rateLimited") : err?.error?.message || t("common.error");
          setMessages((m) => m.map((x) => (x.id === botId ? { ...x, content: msg, error: true } : x)));
          return;
        }
        const cid = res.headers.get("X-Conversation-Id");
        if (cid) setConversationId(cid);
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let acc = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          acc += decoder.decode(value, { stream: true });
          setMessages((m) => m.map((x) => (x.id === botId ? { ...x, content: acc } : x)));
        }
        if (cid) refreshConvos();
      } catch (err) {
        if ((err as Error).name === "AbortError") {
          setMessages((m) => m.map((x) => (x.id === botId && !x.content ? { ...x, content: "…" } : x)));
        } else {
          setMessages((m) => m.map((x) => (x.id === botId ? { ...x, content: t("common.networkError"), error: true } : x)));
        }
      } finally {
        setBusy(false);
        abortRef.current = null;
      }
    },
    [busy, aiConfigured, messages, conversationId, replyLang, itineraryContext, refreshConvos, t],
  );

  // Optional itinerary context ("AI travel companion") and auto-send of ?q=
  useEffect(() => {
    if (autoSent.current) return;
    autoSent.current = true;
    if (params.get("context") === "itinerary") {
      const draft = loadDraft();
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from sessionStorage
      if (draft) setItineraryContext({ title: draft.data.title, json: JSON.stringify(draft.data).slice(0, 8000) });
    }
    const q = params.get("q");
    if (q) setTimeout(() => send(q.slice(0, 2000)), 50);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function openConversation(id: string) {
    try {
      const res = await api<{ conversation: { id: string; messages: { id: string; role: "user" | "assistant"; content: string }[] } }>(`/api/conversations/${id}`);
      setConversationId(res.conversation.id);
      setMessages(res.conversation.messages.map((m) => ({ id: m.id, role: m.role, content: m.content })));
      setHistoryOpen(false);
    } catch {
      toast.error(t("common.error"));
    }
  }

  async function deleteConversation(id: string) {
    await api(`/api/conversations/${id}`, { method: "DELETE" });
    if (id === conversationId) newChat();
    refreshConvos();
  }

  function newChat() {
    abortRef.current?.abort();
    setMessages([]);
    setConversationId(null);
    setItineraryContext(null);
  }

  const suggestions = raw<string[]>("assistant.suggestions");

  const historyList = (
    <div className="space-y-1">
      {convos.length === 0 && <p className="px-2 py-4 text-sm text-navy/50">{t("assistant.noHistory")}</p>}
      {convos.map((c) => (
        <div key={c.id} className={cn("group flex items-center gap-1 rounded-xl pr-1 hover:bg-navy/5", c.id === conversationId && "bg-ocean-50")}>
          <button type="button" onClick={() => openConversation(c.id)} className="min-w-0 flex-1 truncate px-3 py-2.5 text-left text-sm">{c.title}</button>
          <ConfirmButton title={t("assistant.deleteConversation")} onConfirm={() => deleteConversation(c.id)}>
            <button type="button" aria-label={t("assistant.deleteConversation")} className="rounded-lg p-1.5 text-navy/40 opacity-0 hover:bg-red-50 hover:text-red-600 group-hover:opacity-100 focus:opacity-100">
              <Trash2 className="size-4" />
            </button>
          </ConfirmButton>
        </div>
      ))}
    </div>
  );

  return (
    <div className="container-page grid gap-6 py-6 lg:grid-cols-[260px_1fr]">
      {/* Sidebar (desktop) */}
      <aside className="hidden lg:block">
        <div className="sticky top-24 space-y-4">
          <Button className="w-full" onClick={newChat}><MessageSquarePlus /> {t("assistant.newChat")}</Button>
          <div className="rounded-2xl bg-white p-3 shadow-soft ring-1 ring-navy/5">
            <h2 className="flex items-center gap-2 px-2 pb-2 pt-1 text-xs font-semibold uppercase tracking-wider text-navy/50"><History className="size-3.5" /> {t("assistant.history")}</h2>
            {signedIn ? historyList : <p className="px-2 py-3 text-sm text-navy/55">{t("assistant.guestNote")} <Link className="font-semibold text-ocean-600" href="/login?next=/assistant">{t("nav.login")}</Link></p>}
          </div>
        </div>
      </aside>

      {/* Chat */}
      <section className="flex min-h-[calc(100dvh-7rem)] flex-col overflow-hidden rounded-3xl bg-white shadow-soft ring-1 ring-navy/5">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-navy/5 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-teal-brand to-ocean-500 text-white"><Bot className="size-5" /></span>
            <div>
              <h1 className="font-semibold leading-tight">{t("assistant.title")}</h1>
              <p className="text-xs text-navy/55">{t("assistant.subtitle")}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <label className="sr-only" htmlFor="reply-lang">{t("assistant.respondIn")}</label>
            <Select id="reply-lang" value={replyLang} onChange={(e) => setReplyLang(e.target.value as typeof replyLang)} className="h-9 w-auto rounded-full text-xs" title={t("assistant.respondIn")}>
              <option value="auto">{t("assistant.respondIn")}: {t("assistant.auto")}</option>
              {locales.map((l) => <option key={l} value={l}>{localeNames[l].native}</option>)}
            </Select>
            <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
              <DialogTrigger asChild>
                <Button size="icon" variant="ghost" className="lg:hidden" aria-label={t("assistant.history")}><History className="size-5" /></Button>
              </DialogTrigger>
              <DialogContent title={t("assistant.history")} side="right">
                <Button className="mb-4 w-full" onClick={() => { newChat(); setHistoryOpen(false); }}><MessageSquarePlus /> {t("assistant.newChat")}</Button>
                {signedIn ? historyList : <p className="text-sm text-navy/60">{t("assistant.guestNote")}</p>}
              </DialogContent>
            </Dialog>
            <Button size="icon" variant="ghost" className="lg:hidden" onClick={newChat} aria-label={t("assistant.newChat")}><MessageSquarePlus className="size-5" /></Button>
          </div>
        </header>

        {!aiConfigured && (
          <div className="m-4 flex gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-500/20">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" /> {t("assistant.notConfigured")}
          </div>
        )}
        {itineraryContext && (
          <div className="mx-4 mt-4 flex items-center gap-2 rounded-xl bg-ocean-50 px-3 py-2 text-sm text-ocean-800 ring-1 ring-ocean-500/15">
            <Route className="size-4" /> {t("itinerary.companion")}: <strong className="truncate">{itineraryContext.title}</strong>
          </div>
        )}

        <div className="flex-1 space-y-5 overflow-y-auto px-4 py-6 sm:px-6" aria-live="polite">
          {messages.length === 0 ? (
            <div className="mx-auto max-w-2xl py-6 text-center">
              <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-gradient-to-br from-teal-brand to-ocean-500 text-white shadow-lift"><Bot className="size-8" /></span>
              <p className="mx-auto mt-5 max-w-md text-lg font-medium">{t("assistant.welcome")}</p>
              <p className="mt-8 text-xs font-semibold uppercase tracking-wider text-navy/45">{t("assistant.suggested")}</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {suggestions.map((s) => (
                  <button key={s} type="button" onClick={() => send(s)} className="rounded-2xl bg-sand-50 p-4 text-left text-sm ring-1 ring-navy/5 transition hover:bg-ocean-50 hover:ring-ocean-500/20">{s}</button>
                ))}
              </div>
              {!signedIn && <p className="mt-6 text-xs text-navy/50">{t("assistant.guestNote")} ({guestLimit}/24h)</p>}
            </div>
          ) : (
            messages.map((m) => (
              <div key={m.id} className={cn("flex gap-3", m.role === "user" && "flex-row-reverse")}>
                <span className={cn("grid size-8 shrink-0 place-items-center rounded-full", m.role === "user" ? "bg-navy text-white" : "bg-gradient-to-br from-teal-brand to-ocean-500 text-white")}>
                  {m.role === "user" ? <User className="size-4" /> : <Bot className="size-4" />}
                </span>
                <div
                  lang={m.role === "user" ? undefined : locale}
                  className={cn(
                    "max-w-[85%] rounded-2xl px-4 py-3",
                    m.role === "user" ? "rounded-tr-sm bg-navy text-white" : "rounded-tl-sm bg-sand-50 ring-1 ring-navy/5",
                    m.error && "bg-red-50 text-red-800 ring-red-500/20",
                  )}
                >
                  {m.role === "user" ? (
                    <p className="whitespace-pre-wrap text-[15px]">{m.content}</p>
                  ) : m.content ? (
                    <Markdown text={m.content} />
                  ) : (
                    <span className="flex items-center gap-2 text-sm text-navy/55"><Loader2 className="size-4 animate-spin" /> {t("assistant.thinking")}</span>
                  )}
                </div>
              </div>
            ))
          )}
          <div ref={endRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
          className="border-t border-navy/5 p-3 sm:p-4"
        >
          <div className="flex items-end gap-2 rounded-2xl bg-sand-50 p-2 ring-1 ring-navy/10 focus-within:ring-ocean-500/40">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  send(input);
                }
              }}
              rows={1}
              maxLength={2000}
              placeholder={t("assistant.placeholder")}
              aria-label={t("assistant.placeholder")}
              className="max-h-40 min-h-11 flex-1 resize-none border-0 bg-transparent focus:ring-0"
            />
            {busy ? (
              <Button type="button" size="icon" variant="secondary" onClick={() => abortRef.current?.abort()} aria-label={t("assistant.stop")}><Square className="size-4" /></Button>
            ) : (
              <Button type="submit" size="icon" disabled={!input.trim()} aria-label={t("assistant.send")}><Send className="size-4" /></Button>
            )}
          </div>
          <p className="mt-2 text-center text-[11px] text-navy/45">{t("assistant.disclaimer")}</p>
        </form>
      </section>
    </div>
  );
}
