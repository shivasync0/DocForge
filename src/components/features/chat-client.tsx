"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { ArrowUpRight, Loader2, MessageSquare, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

type ChatResponse = {
  answer: string;
  citations: Array<{
    id: string;
    title: string;
    sourceUrl: string;
    headingPath: string;
    excerpt: string;
    distance?: number;
  }>;
  model: string;
  sourcesUsed: number;
};

const starterQuestions = [
  "How do I create a new Next.js project?",
  "What is the App Router and how does routing work?",
  "How does data fetching work in Next.js?",
  "What are Server Components and Client Components?",
  "How do I create an API route handler?",
];

export function ChatClient() {
  const [question, setQuestion] = useState(starterQuestions[0]);
  const [collectorId, setCollectorId] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: "assistant", content: "Ask a docs question and I'll answer with citations from the ingested knowledge base." },
  ]);
  const [citations, setCitations] = useState<ChatResponse["citations"]>([]);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // Auto-load the first available collector ID from the server
  useEffect(() => {
    const loadCollector = async () => {
      try {
        const response = await fetch("/api/scrapers");
        const payload = (await response.json()) as { ok: boolean; scrapers: Array<{ collectorId: string }> };
        if (response.ok && payload.scrapers?.length) {
          setCollectorId(payload.scrapers[0].collectorId);
        }
      } catch {
        // Keep empty — user can still type a collector ID manually
      }
    };
    loadCollector();
  }, []);

  const sourceSummary = useMemo(() => citations.slice(0, 3), [citations]);

  const sendQuestion = () => {
    const trimmed = question.trim();
    if (!trimmed) {
      setError("Please enter a question.");
      return;
    }

    setError(null);
    setMessages((current) => [...current, { role: "user", content: trimmed }]);

    startTransition(async () => {
      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question: trimmed,
            collectorId: collectorId || undefined,
            history: messages,
          }),
        });

        const payload = (await response.json()) as ChatResponse & { error?: string };
        if (!response.ok) {
          throw new Error(payload.error || "Failed to answer the question.");
        }

        setMessages((current) => [...current, { role: "assistant", content: payload.answer }]);
        setCitations(payload.citations);
      } catch (chatError) {
        setError(chatError instanceof Error ? chatError.message : "Chat request failed.");
      }
    });
  };

  return (
    <section className="mx-auto max-w-7xl px-6 py-8 sm:px-10 lg:px-12">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.25em] text-slate-500 dark:text-slate-400">Chat interface</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">Ask the documentation</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-300">
            ChatGPT-style experience with source citations and a visible sources panel.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-black/10 bg-white/80 px-4 py-2 text-sm text-slate-600 dark:border-white/10 dark:bg-slate-950/75 dark:text-slate-300">
          <MessageSquare className="size-4" />
          {citations.length} sources used
        </div>
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-[2rem] border border-black/10 bg-white/80 p-6 shadow-sm backdrop-blur dark:border-white/10 dark:bg-slate-950/75">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Conversation</p>
              <h2 className="mt-1 text-xl font-semibold text-slate-950 dark:text-white">Source-backed answers</h2>
            </div>
            <Sparkles className="size-5 text-emerald-500" />
          </div>

          <div className="mt-6 space-y-4 rounded-[1.75rem] border border-black/5 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/5">
            {messages.map((message, index) => (
              <div key={`${message.role}-${index}`} className={cn("flex", message.role === "user" ? "justify-end" : "justify-start")}>
                <div className={cn("max-w-[85%] rounded-3xl px-4 py-3 text-sm leading-6", message.role === "user" ? "bg-slate-950 text-white dark:bg-white dark:text-slate-950" : "bg-white text-slate-700 shadow-sm dark:bg-slate-900 dark:text-slate-100")}>
                  {message.content}
                </div>
              </div>
            ))}
            {isPending ? (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-3xl bg-white px-4 py-3 text-sm text-slate-500 shadow-sm dark:bg-slate-900 dark:text-slate-300">
                  <Loader2 className="size-4 animate-spin" />
                  Retrieving chunks and generating an answer...
                </div>
              </div>
            ) : null}
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-[1fr_auto]">
            <label className="space-y-2">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-200">Question</span>
              <textarea
                rows={4}
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                className="w-full rounded-3xl border border-black/10 bg-white px-4 py-3 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-slate-400 dark:border-white/10 dark:bg-slate-900 dark:text-white"
              />
            </label>
            <div className="space-y-3">
              <label className="space-y-2 block">
                <span className="text-sm font-medium text-slate-700 dark:text-slate-200">Collector</span>
                <input
                  value={collectorId}
                  onChange={(event) => setCollectorId(event.target.value)}
                  className="w-full rounded-3xl border border-black/10 bg-white px-4 py-3 text-sm text-slate-950 outline-none transition focus:border-slate-400 dark:border-white/10 dark:bg-slate-900 dark:text-white"
                />
              </label>
              <Button onClick={sendQuestion} disabled={isPending} className="w-full rounded-full px-5">
                {isPending ? <Loader2 className="mr-2 size-4 animate-spin" /> : <ArrowUpRight className="mr-2 size-4" />}
                Ask question
              </Button>
            </div>
          </div>

          {error ? <p className="mt-4 text-sm text-red-600 dark:text-red-300">{error}</p> : null}

          <div className="mt-6 flex flex-wrap gap-2">
            {starterQuestions.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setQuestion(preset)}
                className="rounded-full border border-black/10 bg-slate-50 px-3 py-2 text-xs text-slate-600 transition hover:border-slate-300 hover:bg-white dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-[2rem] border border-black/10 bg-slate-950 p-6 text-white shadow-[0_24px_70px_rgba(15,23,42,0.25)] dark:border-white/10">
            <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Sources used</p>
            <div className="mt-5 space-y-4">
              {sourceSummary.length ? sourceSummary.map((citation) => (
                <a
                  key={citation.id}
                  href={citation.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="block rounded-3xl border border-white/10 bg-white/5 p-4 transition hover:bg-white/10"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="font-medium text-white">{citation.title}</p>
                      <p className="mt-1 text-sm text-slate-300">{citation.headingPath || citation.excerpt}</p>
                    </div>
                    <ArrowUpRight className="size-4 text-slate-400" />
                  </div>
                </a>
              )) : <p className="text-sm text-slate-400">No citations yet. Ask a question to retrieve sources.</p>}
            </div>
          </div>

          <div className="rounded-[2rem] border border-black/10 bg-white/80 p-6 shadow-sm backdrop-blur dark:border-white/10 dark:bg-slate-950/75">
            <p className="text-sm font-medium uppercase tracking-[0.25em] text-slate-500 dark:text-slate-400">Answer policy</p>
            <div className="mt-4 space-y-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
              <p>Answers are grounded in retrieved chunks only.</p>
              <p>When the docs change, self-healing updates the knowledge base.</p>
              <p>Every answer exposes citations and source links for the demo.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}
