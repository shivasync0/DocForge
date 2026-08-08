"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  Minus,
  Plus,
  ShieldAlert,
} from "lucide-react";

import { Button } from "@/components/ui/button";

function GithubIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24">
      <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
    </svg>
  );
}

function XIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function LinkedinIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24">
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
    </svg>
  );
}

type ScraperCreateResponse = {
  ok: boolean;
  scraper: {
    collectorId: string;
    url: string;
    description: string;
    status: string;
    createdAt: string;
  };
  cli: {
    command: string;
    raw: string;
  };
};

const demoSuggestions = [
  "Extract API references, code samples, and auth examples.",
  "Capture headings, quickstart steps, and linked subpages.",
  "Collect docs content, navigation structure, and code blocks.",
];

const zeroHallucinationsDemos = [
  {
    id: "nextjs-cache",
    question: "How does Next.js cache route data?",
    answer:
      "DocForge retrieves the matching documentation chunks, then answers only from the indexed source: route-level caching is coordinated with the Data Cache and Full Route Cache. [1]",
    citation: "[1] nextjs.org/docs/app/deep-dive/caching • App Router > Caching",
  },
  {
    id: "brightdata-heal",
    question: "What CLI command triggers AI selector self-repair?",
    answer:
      "Self-healing is initiated using bdata scraper heal <collector_id>. Bright Data's AI agent inspects DOM diffs and rewrites broken selectors in under 10 seconds. [1]",
    citation: "[1] brightdata.com/docs/cli/scraper-heal • Scraper Studio > AI Repair",
  },
  {
    id: "vector-rag",
    question: "How are code snippets preserved during ingestion?",
    answer:
      "DocForge parses HTML trees deterministically, preserving code block languages, parent heading context, and source URLs to guarantee exact snippet retrieval. [1]",
    citation: "[1] docforge.dev/docs/architecture • Ingestion Pipeline > Chunking",
  },
];

const faqData = [
  {
    question: "What is DocForge?",
    answer:
      "DocForge is an AI-powered documentation ingestion and vector RAG pipeline designed to keep knowledge bases 100% up to date. It continuously extracts, embeds, and monitors public documentation URLs, automatically repairing broken scrapers whenever target website layouts change.",
  },
  {
    question: "How does the self-healing work?",
    answer:
      "When a documentation website updates its HTML or CSS selectors, standard scrapers fail. DocForge detects missing payload fields post-scrape, invokes Bright Data's AI coding agent via bdata scraper heal, synthesizes updated CSS selectors, and redeploys the fixed scraper automatically without manual human intervention.",
  },
  {
    question: "How is Bright Data used in this project?",
    answer:
      "DocForge leverages Bright Data Scraper Studio and the official bdata CLI tool to create, execute, inspect, and self-heal collectors. Bright Data handles proxy rotation, dynamic JavaScript rendering, and AI selector repair behind the scenes.",
  },
  {
    question: "What happens if API keys are not configured?",
    answer:
      "DocForge features a robust fallback demo mode. If Bright Data or AI API keys are unconfigured, DocForge generates realistic mock collector runs, simulated self-healing repairs, and pre-indexed documentation chunks so you can test the full end-to-end workflow seamlessly.",
  },
];

export function ProjectIntakePanel() {
  const [url, setUrl] = useState("https://nextjs.org/docs");
  const [description, setDescription] = useState(demoSuggestions[0]);
  const [status, setStatus] = useState<"idle" | "creating" | "created" | "error">("idle");
  const [result, setResult] = useState<ScraperCreateResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const [activeDemoIndex, setActiveDemoIndex] = useState(0);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);

  async function handleCreateScraper(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setStatus("creating");
    setResult(null);

    startTransition(async () => {
      try {
        const response = await fetch("/api/scrapers/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url, description }),
        });

        const payload = (await response.json()) as ScraperCreateResponse & { error?: string };
        if (!response.ok) {
          throw new Error(payload.error || "Failed to create scraper.");
        }

        setResult(payload);
        setStatus("created");
      } catch (createError) {
        setStatus("error");
        setError(createError instanceof Error ? createError.message : "Failed to create scraper.");
      }
    });
  }

  return (
    <div className="space-y-24 py-6 text-slate-100">
      {/* ================================================================ */}
      {/* 1. HERO SECTION (Screenshot 1)                                   */}
      {/* ================================================================ */}
      <section className="mx-auto max-w-7xl px-6 sm:px-10 lg:px-12">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
          {/* Hero Left Column */}
          <div className="lg:col-span-7">
            <div className="flex items-center gap-2">
              <span className="framer-tag flex items-center gap-1.5">
                ⚡ BUILT FOR INTO THE SCRAPE-VERSE · POWERED BY BRIGHT DATA
              </span>
            </div>

            <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl leading-[1.1]">
              Self-Healing Documentation for AI Knowledge Bases
            </h1>

            <p className="mt-6 text-lg text-slate-300 leading-relaxed max-w-2xl">
              DocForge transforms public documentation URLs into clean vector embeddings for RAG.
              When site structures change, our AI self-healing pipeline automatically repairs broken scrapers so your AI chat never hallucinates.
            </p>

            {/* Interactive Form Integration */}
            <form onSubmit={handleCreateScraper} className="mt-8 space-y-4 max-w-xl">
              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://nextjs.org/docs"
                  className="w-full rounded-xl border border-blue-900/40 bg-[#091322] px-4 py-3 text-sm text-white placeholder-slate-500 outline-none focus:border-sky-400"
                />
                <select
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="rounded-xl border border-blue-900/40 bg-[#091322] px-3 py-3 text-sm text-slate-300 outline-none focus:border-sky-400"
                >
                  {demoSuggestions.map((s) => (
                    <option key={s} value={s}>{s.slice(0, 35)}...</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Button
                  type="submit"
                  disabled={isPending || status === "creating"}
                  className="framer-btn-primary rounded-xl px-6 py-6 text-base font-semibold"
                >
                  {isPending || status === "creating" ? <Loader2 className="mr-2 size-5 animate-spin" /> : null}
                  Create Self-Healing Scraper →
                </Button>

                <Link href="/dashboard">
                  <Button variant="outline" type="button" className="framer-btn-outline rounded-xl px-6 py-6 text-base">
                    Get started
                  </Button>
                </Link>
              </div>
            </form>

            {error ? (
              <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                {error}
              </div>
            ) : null}

            {result ? (
              <div className="mt-6 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 backdrop-blur-md">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2 text-emerald-400 font-semibold">
                    <CheckCircle2 className="size-5" />
                    Scraper created successfully
                  </div>
                  <Link href="/dashboard">
                    <Button className="framer-btn-primary rounded-lg px-4 py-2 text-xs">
                      View in Dashboard →
                    </Button>
                  </Link>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 text-xs">
                  <div className="rounded-lg bg-black/40 p-2.5">
                    <span className="text-slate-400 uppercase tracking-wider">Collector ID:</span>
                    <p className="font-mono text-emerald-400 font-semibold mt-0.5">{result.scraper.collectorId}</p>
                  </div>
                  <div className="rounded-lg bg-black/40 p-2.5">
                    <span className="text-slate-400 uppercase tracking-wider">CLI Command:</span>
                    <p className="font-mono text-slate-200 mt-0.5">{result.cli.command}</p>
                  </div>
                </div>
              </div>
            ) : null}

            <p className="mt-6 text-xs text-slate-400">
              No manual selector maintenance &nbsp;•&nbsp; Instant RAG indexing &nbsp;•&nbsp; Citation-backed answers
            </p>
          </div>

          {/* Hero Right Column — Live Pipeline Visualizer Card */}
          <div className="lg:col-span-5">
            <div className="framer-card overflow-hidden border-blue-900/40 p-6 shadow-2xl">
              <div className="flex items-center justify-between border-b border-blue-900/30 pb-4">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs uppercase tracking-widest text-slate-400">DOCFORGE / SELF-HEAL PIPELINE</span>
                </div>
                <span className="flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-medium text-emerald-400">
                  <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  LIVE
                </span>
              </div>

              <div className="mt-4 space-y-4 font-mono text-xs">
                <div className="rounded-xl border border-blue-900/40 bg-[#040814] p-3 text-slate-300">
                  nextjs.org/docs/app/building-your-application
                </div>

                <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-red-400 flex items-center gap-2">
                  <ShieldAlert className="size-4 shrink-0 text-red-400" />
                  <span>⚠ Drift detected — code samples returned empty</span>
                </div>

                <div className="rounded-xl border border-sky-500/20 bg-sky-500/10 p-3 text-sky-400">
                  $ bdata scraper heal collector_8fa2
                </div>

                {/* Animated progress bar */}
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-blue-950">
                  <div className="h-full w-4/5 rounded-full bg-gradient-to-r from-sky-400 to-emerald-400 animate-pulse" />
                </div>

                <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-emerald-400 flex items-center gap-2">
                  <CheckCircle2 className="size-4 shrink-0 text-emerald-400" />
                  <span>✓ Selectors repaired · 128 chunks re-indexed · Citations verified</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* 2. THE FRAGILE WEB SECTION (Screenshot 2)                        */}
      {/* ================================================================ */}
      <section className="mx-auto max-w-7xl px-6 sm:px-10 lg:px-12">
        <div>
          <span className="framer-tag">THE FRAGILE WEB</span>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Documentation Sites Redesign. RAG Pipelines Break.
          </h2>
          <p className="mt-4 max-w-3xl text-base text-slate-300 leading-relaxed">
            Traditional RAG ingesters rely on brittle scrapers. When a docs site updates its layout, class names, or code blocks, your vector database ingests blank content or fails silently.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          <div className="framer-card p-6">
            <h3 className="text-lg font-semibold text-white">Broken Selectors</h3>
            <p className="mt-3 text-sm text-slate-300 leading-relaxed">
              Docs redesigns move <code className="rounded bg-black/50 px-1.5 py-0.5 text-sky-400">&lt;pre&gt;</code> code blocks and headings, causing scraper scripts to return empty data.
            </p>
          </div>

          <div className="framer-card p-6">
            <h3 className="text-lg font-semibold text-white">Hallucinating AI</h3>
            <p className="mt-3 text-sm text-slate-300 leading-relaxed">
              Missing documentation sections cause LLMs to generate outdated or completely made-up API answers.
            </p>
          </div>

          <div className="framer-card p-6">
            <h3 className="text-lg font-semibold text-white">Manual Maintenance Overhead</h3>
            <p className="mt-3 text-sm text-slate-300 leading-relaxed">
              Developers waste hours inspecting DOM trees and re-writing CSS selectors every time a third-party docs site updates.
            </p>
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* 3. AUTONOMOUS RELIABILITY SECTION (Screenshot 3)                  */}
      {/* ================================================================ */}
      <section className="mx-auto max-w-7xl px-6 sm:px-10 lg:px-12">
        <div>
          <span className="framer-tag">AUTONOMOUS RELIABILITY</span>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Scrape. Index. Chat. Self-Heal.
          </h2>
          <p className="mt-4 max-w-3xl text-base text-slate-300 leading-relaxed">
            DocForge bridges web scraping and RAG intelligence into a continuous self-repairing loop.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <div className="framer-card p-6">
            <span className="framer-tag text-[0.7rem]">BRIGHT DATA SCRAPER STUDIO</span>
            <h3 className="mt-2 text-xl font-semibold text-white">Autonomous Scraping via bdata CLI</h3>
            <p className="mt-3 text-sm text-slate-300 leading-relaxed">
              Provisions tailor-made documentation collectors in Bright Data Scraper Studio using simple CLI commands (<code className="text-sky-400 font-mono">bdata scraper create</code>).
            </p>
          </div>

          <div className="framer-card p-6">
            <span className="framer-tag text-[0.7rem]">DETERMINISTIC &amp; SEMANTIC CHUNKING</span>
            <h3 className="mt-2 text-xl font-semibold text-white">Structured Knowledge Ingestion</h3>
            <p className="mt-3 text-sm text-slate-300 leading-relaxed">
              Cleans raw HTML, preserves heading paths, extracts code snippets, and embeds chunks into vector storage.
            </p>
          </div>

          <div className="framer-card p-6">
            <span className="framer-tag text-[0.7rem]">AI SELECTOR SELF-HEALING</span>
            <h3 className="mt-2 text-xl font-semibold text-white">Self-Repairing Code Agent</h3>
            <p className="mt-3 text-sm text-slate-300 leading-relaxed">
              Detects missing fields post-scrape and invokes Bright Data&apos;s AI coding agent (<code className="text-sky-400 font-mono">bdata scraper heal</code>) to rewrite selectors automatically.
            </p>
          </div>

          <div className="framer-card p-6">
            <span className="framer-tag text-[0.7rem]">SOURCE-BACKED CITED CHAT</span>
            <h3 className="mt-2 text-xl font-semibold text-white">Verifiable RAG Answers</h3>
            <p className="mt-3 text-sm text-slate-300 leading-relaxed">
              Answers developer queries strictly using retrieved documentation chunks, complete with clickable source citations.
            </p>
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* 4. SEAMLESS WORKFLOW SECTION (Screenshot 4)                      */}
      {/* ================================================================ */}
      <section className="mx-auto max-w-7xl px-6 sm:px-10 lg:px-12">
        <div>
          <span className="framer-tag">SEAMLESS WORKFLOW</span>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            5 Steps from URL to Self-Healing RAG
          </h2>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="framer-card p-5">
            <span className="font-mono text-xs text-sky-400">01</span>
            <h4 className="mt-2 font-semibold text-white">URL Intake</h4>
            <p className="mt-2 text-xs text-slate-400 leading-relaxed">
              Paste any public documentation link and define extraction goals.
            </p>
          </div>

          <div className="framer-card p-5">
            <span className="font-mono text-xs text-sky-400">02</span>
            <h4 className="mt-2 font-semibold text-white">Scraper Provisioning</h4>
            <p className="mt-2 text-xs text-slate-400 leading-relaxed">
              Initialize a collector with <code className="text-sky-400 font-mono">bdata scraper create</code>.
            </p>
          </div>

          <div className="framer-card p-5">
            <span className="font-mono text-xs text-sky-400">03</span>
            <h4 className="mt-2 font-semibold text-white">Vector Ingestion</h4>
            <p className="mt-2 text-xs text-slate-400 leading-relaxed">
              Run, chunk, embed, and store structured content.
            </p>
          </div>

          <div className="framer-card p-5">
            <span className="font-mono text-xs text-sky-400">04</span>
            <h4 className="mt-2 font-semibold text-white">Detect &amp; Heal</h4>
            <p className="mt-2 text-xs text-slate-400 leading-relaxed">
              Trigger heal and approve when drift breaks selectors.
            </p>
          </div>

          <div className="framer-card p-5">
            <span className="font-mono text-xs text-sky-400">05</span>
            <h4 className="mt-2 font-semibold text-white">Verified Chat</h4>
            <p className="mt-2 text-xs text-slate-400 leading-relaxed">
              Ask questions and receive exact sources and heading paths.
            </p>
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* 5. POWERED BY BRIGHT DATA SECTION (Screenshot 5)                 */}
      {/* ================================================================ */}
      <section className="mx-auto max-w-7xl px-6 sm:px-10 lg:px-12">
        <div>
          <span className="framer-tag">POWERED BY BRIGHT DATA</span>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Driven by Official bdata CLI Commands
          </h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 font-mono text-xs">
          <div className="rounded-2xl border border-blue-900/40 bg-[#040814] p-5">
            <span className="text-emerald-400">$ bdata scraper create &lt;url&gt;</span>
            <span className="text-slate-400 ml-2">→ Provision collector in Scraper Studio</span>
          </div>

          <div className="rounded-2xl border border-blue-900/40 bg-[#040814] p-5">
            <span className="text-sky-400">$ bdata scraper run &lt;collector_id&gt;</span>
            <span className="text-slate-400 ml-2">→ Extract structured JSON payloads</span>
          </div>

          <div className="rounded-2xl border border-blue-900/40 bg-[#040814] p-5">
            <span className="text-amber-400">$ bdata scraper heal &lt;collector_id&gt;</span>
            <span className="text-slate-400 ml-2">→ Regenerate broken CSS selectors via AI</span>
          </div>

          <div className="rounded-2xl border border-blue-900/40 bg-[#040814] p-5">
            <span className="text-emerald-400">$ bdata scraper approve &lt;collector_id&gt;</span>
            <span className="text-slate-400 ml-2">→ Deploy repaired scraper code</span>
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* 6. STATS SECTION (Screenshot 1)                                  */}
      {/* ================================================================ */}
      <section className="mx-auto max-w-7xl px-6 sm:px-10 lg:px-12">
        <div className="rounded-2xl border border-blue-900/40 bg-[#060d1f]/70 backdrop-blur-md p-8 sm:p-10 shadow-xl">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 lg:divide-x divide-blue-900/40">
            <div className="pt-4 sm:pt-0 lg:px-4">
              <div className="text-3xl font-extrabold text-white tracking-tight sm:text-4xl">
                100%
              </div>
              <p className="mt-2 text-sm font-semibold text-slate-200 leading-snug">
                Automated Selector Healing
              </p>
            </div>

            <div className="pt-4 sm:pt-0 lg:px-4">
              <div className="text-3xl font-extrabold text-white tracking-tight sm:text-4xl">
                5 Steps
              </div>
              <p className="mt-2 text-sm font-semibold text-slate-200 leading-snug">
                From URL to Active Vector RAG
              </p>
            </div>

            <div className="pt-4 sm:pt-0 lg:px-4">
              <div className="text-3xl font-extrabold text-white tracking-tight sm:text-4xl">
                &lt; 10s
              </div>
              <p className="mt-2 text-sm font-semibold text-slate-200 leading-snug">
                Self-Healing Repair Cycle
              </p>
            </div>

            <div className="pt-4 sm:pt-0 lg:px-4">
              <div className="text-3xl font-extrabold text-white tracking-tight sm:text-4xl">
                0
              </div>
              <p className="mt-2 text-sm font-semibold text-slate-200 leading-snug">
                Manual CSS Selector Edits
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* 7. ZERO HALLUCINATIONS SECTION (Screenshot 2)                    */}
      {/* ================================================================ */}
      <section className="mx-auto max-w-7xl px-6 sm:px-10 lg:px-12">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6">
            <span className="framer-tag">ZERO HALLUCINATIONS</span>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl leading-tight">
              Answers Grounded in Verifiable Sources
            </h2>
            <p className="mt-4 text-base text-slate-300 leading-relaxed max-w-xl">
              Every response in DocForge includes strict inline citations and direct links to the original documentation pages.
            </p>

            {/* Interactive switcher */}
            <div className="mt-6 flex flex-wrap gap-2">
              {zeroHallucinationsDemos.map((demo, idx) => (
                <button
                  key={demo.id}
                  type="button"
                  onClick={() => setActiveDemoIndex(idx)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-mono transition-all ${
                    activeDemoIndex === idx
                      ? "bg-sky-500/20 border border-sky-400 text-sky-300 shadow-sm"
                      : "bg-black/30 border border-blue-900/30 text-slate-400 hover:text-slate-200 hover:border-blue-700/50"
                  }`}
                >
                  Query {idx + 1}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="framer-card overflow-hidden border-blue-900/50 p-6 sm:p-8 shadow-2xl relative">
              <div className="text-base font-bold text-white mb-3 flex items-center justify-between">
                <span>{zeroHallucinationsDemos[activeDemoIndex].question}</span>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed font-normal">
                {zeroHallucinationsDemos[activeDemoIndex].answer}
              </p>

              <div className="mt-6 pt-4 border-t border-blue-900/40 text-xs font-mono text-sky-400 flex items-center gap-1.5 overflow-x-auto">
                {zeroHallucinationsDemos[activeDemoIndex].citation}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* 8. FREQUENTLY ASKED QUESTIONS SECTION (Screenshot 3)             */}
      {/* ================================================================ */}
      <section className="mx-auto max-w-7xl px-6 sm:px-10 lg:px-12">
        <div>
          <span className="framer-tag">FREQUENTLY ASKED QUESTIONS</span>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
            Everything your RAG pipeline needs to know.
          </h2>
        </div>

        <div className="mt-8 space-y-4 max-w-4xl">
          {faqData.map((item, index) => {
            const isOpen = openFaqIndex === index;
            return (
              <div
                key={item.question}
                className="rounded-xl border border-blue-900/30 bg-[#060d1b] overflow-hidden transition-all duration-200 hover:border-sky-500/30"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(isOpen ? null : index)}
                  className="w-full flex items-center justify-between px-6 py-5 text-left text-base font-semibold text-white transition-colors"
                >
                  <span>{item.question}</span>
                  <span className="ml-4 flex size-7 shrink-0 items-center justify-center rounded-lg bg-black/40 text-slate-300">
                    {isOpen ? <Minus className="size-4" /> : <Plus className="size-4" />}
                  </span>
                </button>

                {isOpen ? (
                  <div className="px-6 pb-5 pt-1 text-sm text-slate-300 leading-relaxed border-t border-blue-900/20">
                    {item.answer}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>

      {/* ================================================================ */}
      {/* 9. READY TO BUILD CTA SECTION (Screenshot 4)                      */}
      {/* ================================================================ */}
      <section className="mx-auto max-w-7xl px-6 sm:px-10 lg:px-12">
        <div className="relative overflow-hidden rounded-3xl border border-sky-400/30 bg-gradient-to-b from-[#0b53b8] via-[#094294] to-[#052b66] px-8 py-14 sm:px-12 sm:py-16 text-center shadow-2xl">
          {/* Background ambient glow */}
          <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 size-96 rounded-full bg-sky-400/20 blur-3xl" />

          <h2 className="relative text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl max-w-3xl mx-auto leading-tight">
            Ready to Build Self-Healing AI Knowledge Bases?
          </h2>

          <p className="relative mt-4 text-base sm:text-lg text-blue-100/90 max-w-2xl mx-auto font-normal">
            Experience how Bright Data Scraper Studio and RAG Intelligence eliminate documentation drift forever.
          </p>

          <div className="relative mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link href="/dashboard">
              <Button className="framer-btn-primary rounded-xl px-7 py-6 text-base font-semibold shadow-xl">
                Launch App Dashboard →
              </Button>
            </Link>

            <a
              href="https://github.com/shivasync0/DocForge"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center rounded-xl border border-[#00f076]/40 bg-[#00f076]/10 px-7 py-3.5 text-base font-semibold text-[#00f076] transition-all hover:bg-[#00f076]/20 hover:border-[#00f076]"
            >
              View GitHub Repository
            </a>
          </div>

          <p className="relative mt-8 text-xs font-mono text-blue-200/70 tracking-wide">
            DocForge • Built for WeMakeDevs Into the Scrape-Verse Hackathon • Powered by Bright Data CLI
          </p>

          <div className="relative mt-5 flex justify-center">
            <a
              href="https://github.com/shivasync0/DocForge"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub Repository"
              className="text-white/80 transition hover:text-white"
            >
              <GithubIcon className="size-6" />
            </a>
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* 10. SITE FOOTER (Screenshot 5)                                   */}
      {/* ================================================================ */}
      <footer className="border-t border-blue-900/30 bg-[#02050c] pt-14 pb-12 text-slate-400">
        <div className="mx-auto max-w-7xl px-6 sm:px-10 lg:px-12">
          <div className="grid gap-10 md:grid-cols-12">
            {/* Footer Left Column */}
            <div className="md:col-span-6 space-y-4">
              <p className="text-xs text-slate-400 max-w-sm leading-relaxed">
                Self-healing documentation pipelines for reliable RAG knowledge bases.
              </p>

              <div className="flex items-center gap-3">
                <a
                  href="https://x.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="X (Twitter)"
                  className="flex size-9 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-950/30 text-emerald-400 transition hover:bg-emerald-900/50 hover:text-emerald-300"
                >
                  <XIcon className="size-4" />
                </a>
                <a
                  href="https://linkedin.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LinkedIn"
                  className="flex size-9 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-950/30 text-emerald-400 transition hover:bg-emerald-950/50 hover:text-emerald-300"
                >
                  <LinkedinIcon className="size-4" />
                </a>
                <a
                  href="https://github.com/shivasync0"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="GitHub Profile (shivasync0)"
                  className="flex size-9 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-950/30 text-emerald-400 transition hover:bg-emerald-900/50 hover:text-emerald-300"
                >
                  <GithubIcon className="size-4" />
                </a>
              </div>

              <div className="pt-2 text-xl font-bold tracking-tight text-white">
                DocForge
              </div>
            </div>

            {/* Footer Right Columns */}
            <div className="md:col-span-6 grid grid-cols-2 gap-8 sm:grid-cols-2 text-xs">
              <div>
                <h4 className="font-semibold text-white uppercase tracking-wider mb-3">Navigation</h4>
                <ul className="space-y-2 text-slate-400">
                  <li><Link href="/" className="transition hover:text-emerald-400">Features</Link></li>
                  <li><Link href="/" className="transition hover:text-emerald-400">Use cases</Link></li>
                  <li><Link href="/" className="transition hover:text-emerald-400">How It Works</Link></li>
                  <li><Link href="/" className="transition hover:text-emerald-400">Testimonials</Link></li>
                  <li><Link href="/" className="transition hover:text-emerald-400">Pricing</Link></li>
                </ul>
              </div>

              <div>
                <h4 className="font-semibold text-white uppercase tracking-wider mb-3">Socials</h4>
                <ul className="space-y-2 text-slate-400">
                  <li><a href="https://x.com" target="_blank" rel="noopener noreferrer" className="transition hover:text-emerald-400">X (Twitter)</a></li>
                  <li><a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" className="transition hover:text-emerald-400">LinkedIn</a></li>
                  <li><a href="https://github.com/shivasync0/DocForge" target="_blank" rel="noopener noreferrer" className="transition hover:text-emerald-400">GitHub (DocForge)</a></li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
