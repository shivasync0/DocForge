"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  MessageSquare,
  PlayCircle,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Terminal,
  WandSparkles,
  XCircle,
} from "lucide-react";

import { Button } from "@/components/ui/button";

/* -------------------------------------------------------------------------- */
/*  Types                                                                      */
/* -------------------------------------------------------------------------- */

type ScraperRecord = {
  collectorId: string;
  url: string;
  description: string;
  status: string;
  createdAt: string;
  lastRunAt: string | null;
  lastHealAt: string | null;
  notes?: string;
};

type BrokenField = {
  field: string;
  message: string;
};

type StepName = "detect" | "heal" | "approve" | "rerun" | "ingest";

type StepState = "pending" | "active" | "done" | "error";

type HealStep = {
  name: StepName;
  label: string;
  description: string;
  state: StepState;
  cliCommand?: string;
  cliOutput?: string;
  detail?: string;
};

/* -------------------------------------------------------------------------- */
/*  Constants                                                                  */
/* -------------------------------------------------------------------------- */

const STEP_DEFINITIONS: Omit<HealStep, "state">[] = [
  { name: "detect",  label: "Detect Issues",       description: "Scan the latest scrape output for missing or malformed fields." },
  { name: "heal",    label: "Heal Collector",       description: "Run bdata scraper heal — Bright Data's coding agent fixes selectors." },
  { name: "approve", label: "Approve Heal",         description: "Run bdata scraper approve — deploy the updated scraper code." },
  { name: "rerun",   label: "Re-run Scraper",       description: "Run bdata scraper run — collect fresh data with the healed logic." },
  { name: "ingest",  label: "Update Knowledge Base", description: "Re-embed and replace outdated chunks in the vector database." },
];



/* -------------------------------------------------------------------------- */
/*  Delay helper for visual pacing                                             */
/* -------------------------------------------------------------------------- */
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/* -------------------------------------------------------------------------- */
/*  Main component                                                             */
/* -------------------------------------------------------------------------- */

export function DashboardClient() {
  const [sources, setSources] = useState<ScraperRecord[]>([]);
  const [selectedCollectorId, setSelectedCollectorId] = useState<string | undefined>();
  const [statusMessage, setStatusMessage] = useState("Loading scrapers...");
  const [isPending, startTransition] = useTransition();
  const [isLoading, setIsLoading] = useState(true);

  // Self-heal demo state
  const [demoPhase, setDemoPhase] = useState<"idle" | "broken" | "healing" | "done">("idle");
  const [brokenFields, setBrokenFields] = useState<BrokenField[]>([]);
  const [healSteps, setHealSteps] = useState<HealStep[]>(
    STEP_DEFINITIONS.map((s) => ({ ...s, state: "pending" as const }))
  );
  const [healChunkCount, setHealChunkCount] = useState(0);
  const healAbort = useRef<AbortController | null>(null);

  // Demo narration + progress tracking
  const [narration, setNarration] = useState("");
  const [healProgress, setHealProgress] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startTimer = useCallback(() => {
    setElapsedMs(0);
    timerRef.current = setInterval(() => setElapsedMs((t) => t + 100), 100);
  }, []);

  const stopTimer = useCallback(() => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
  }, []);

  const formatElapsed = (ms: number) => {
    const seconds = (ms / 1000).toFixed(1);
    return `${seconds}s`;
  };

  /* ---- Load scrapers from server on mount ---- */
  useEffect(() => {
    const loadScrapers = async () => {
      try {
        const response = await fetch("/api/scrapers");
        const payload = (await response.json()) as { ok: boolean; scrapers: ScraperRecord[] };
        if (!response.ok || !payload.scrapers?.length) {
          setStatusMessage("No scrapers found. Create one from the home page.");
          setIsLoading(false);
          return;
        }

        setSources(payload.scrapers);
        setSelectedCollectorId((current) =>
          payload.scrapers.some((s) => s.collectorId === current)
            ? current
            : payload.scrapers[0]?.collectorId
        );

        // If any scraper is already broken from a previous session, show the broken state
        const broken = payload.scrapers.find((s) => s.status === "needs_heal");
        if (broken) {
          setSelectedCollectorId(broken.collectorId);
          const parsedFields = (broken.notes ?? "")
            .split("\n")
            .filter((l) => l.startsWith("[BROKEN]"))
            .map((l) => {
              const clean = l.replace("[BROKEN] ", "");
              const i = clean.indexOf(":");
              return { field: clean.slice(0, i).trim(), message: clean.slice(i + 1).trim() };
            });
          if (parsedFields.length) {
            setBrokenFields(parsedFields);
            setDemoPhase("broken");
          }
        }

        setStatusMessage("Ready to run or heal a collector.");
      } catch {
        setStatusMessage("Could not load scrapers from server. Check that the dev server is running.");
      } finally {
        setIsLoading(false);
      }
    };

    loadScrapers();
  }, []);

  const selected = sources.find((s) => s.collectorId === selectedCollectorId) ?? sources[0];

  /* ---- Run collector (real path) ---- */
  const runCollector = (collectorId: string) => {
    startTransition(async () => {
      setStatusMessage("Running scraper via Bright Data CLI...");
      const response = await fetch("/api/scrapers/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ collectorId }),
      });
      const payload = (await response.json()) as { scraper?: Partial<ScraperRecord>; error?: string };
      if (!response.ok) {
        setStatusMessage(payload.error || "Run failed.");
        return;
      }
      setSources((current) =>
        current.map((source) =>
          source.collectorId === collectorId
            ? { ...source, lastRunAt: new Date().toISOString(), status: "healthy" }
            : source
        )
      );
      setStatusMessage(`Collector ${collectorId} ran successfully.`);
    });
  };

  /* ---- Heal collector (real path) ---- */
  const healCollector = (collectorId: string) => {
    startTransition(async () => {
      setStatusMessage("Triggering self-heal and approval flow...");
      const response = await fetch("/api/scrapers/heal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ collectorId }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        setStatusMessage(payload.error || "Heal failed.");
        return;
      }
      setSources((current) =>
        current.map((source) =>
          source.collectorId === collectorId
            ? { ...source, lastHealAt: new Date().toISOString(), status: "healthy", notes: undefined }
            : source
        )
      );
      setStatusMessage(`Collector ${collectorId} healed and approved.`);
    });
  };

  /* ---- Step 0: Simulate a broken extraction (persists to server) ---- */
  const simulateBrokenExtraction = useCallback(() => {
    if (!selected) return;
    startTransition(async () => {
      setStatusMessage("Simulating a broken extraction...");
      setDemoPhase("idle");
      setBrokenFields([]);
      setHealSteps(STEP_DEFINITIONS.map((s) => ({ ...s, state: "pending" as const })));
      setHealChunkCount(0);

      const response = await fetch("/api/scrapers/simulate-break", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ collectorId: selected.collectorId }),
      });

      const payload = (await response.json()) as {
        ok: boolean;
        scraper: ScraperRecord;
        brokenFields: BrokenField[];
        error?: string;
      };

      if (!response.ok) {
        setStatusMessage(payload.error || "Failed to simulate break.");
        return;
      }

      setSources((current) =>
        current.map((source) =>
          source.collectorId === selected.collectorId
            ? { ...source, status: "needs_heal", notes: payload.scraper.notes }
            : source
        )
      );
      setBrokenFields(payload.brokenFields);
      setDemoPhase("broken");
      setNarration("💥 The docs site has been redesigned! The scraper's selectors no longer match — 3 fields are broken.");
      setStatusMessage("⚠ Extraction broken! Fields are missing after a simulated docs redesign.");
    });
  }, [selected, startTransition]);

  /* ---- Step-by-step heal ---- */
  const updateStepState = useCallback(
    (stepName: StepName, patch: Partial<HealStep>) => {
      setHealSteps((prev) =>
        prev.map((s) => (s.name === stepName ? { ...s, ...patch } : s))
      );
    },
    []
  );

  const NARRATIONS: Record<StepName, string> = useMemo(() => ({
    detect: "🔍 Scanning the scraper output for missing or broken fields...",
    heal: "🤖 Bright Data's AI coding agent is rewriting the selectors to match the new page structure...",
    approve: "✅ Deploying the healed scraper code to Bright Data Scraper Studio...",
    rerun: "🔄 Re-running the collector with the fixed extraction logic...",
    ingest: "📦 Chunking, embedding, and replacing outdated vectors in the knowledge base...",
  }), []);

  const runHealSteps = useCallback(async () => {
    if (!selected || demoPhase !== "broken") return;

    healAbort.current = new AbortController();
    const signal = healAbort.current.signal;

    setDemoPhase("healing");
    setStatusMessage("⚙ Self-healing pipeline is running...");
    setHealSteps(STEP_DEFINITIONS.map((s) => ({ ...s, state: "pending" as const })));
    setHealProgress(0);
    startTimer();

    const stepNames: StepName[] = ["detect", "heal", "approve", "rerun", "ingest"];

    for (let i = 0; i < stepNames.length; i++) {
      const stepName = stepNames[i];
      if (signal.aborted) { stopTimer(); return; }

      setNarration(NARRATIONS[stepName]);
      setHealProgress(Math.round(((i) / stepNames.length) * 100));
      updateStepState(stepName, { state: "active" });
      await wait(900); // Longer pause so judges can read the narration

      try {
        const response = await fetch("/api/scrapers/self-heal-steps", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ collectorId: selected.collectorId, step: stepName }),
          signal,
        });

        const payload = (await response.json()) as {
          ok: boolean;
          cliCommand?: string;
          cliOutput?: string;
          detail?: string;
          issues?: BrokenField[];
          chunkCount?: number;
          error?: string;
        };

        if (!response.ok) {
          stopTimer();
          updateStepState(stepName, { state: "error", detail: payload.error });
          setStatusMessage(`Step "${stepName}" failed: ${payload.error}`);
          setNarration(`❌ Step failed: ${payload.error}`);
          return;
        }

        updateStepState(stepName, {
          state: "done",
          cliCommand: payload.cliCommand,
          cliOutput: payload.cliOutput,
          detail: payload.detail,
        });

        if (stepName === "detect" && payload.issues) {
          setBrokenFields(payload.issues);
        }
        if (stepName === "ingest" && payload.chunkCount) {
          setHealChunkCount(payload.chunkCount);
        }

        setHealProgress(Math.round(((i + 1) / stepNames.length) * 100));
        setStatusMessage(payload.detail || `Step "${stepName}" completed.`);
      } catch {
        if (signal.aborted) { stopTimer(); return; }
        stopTimer();
        updateStepState(stepName, { state: "error", detail: "Network error." });
        setStatusMessage("Self-heal failed due to a network error.");
        setNarration("❌ Network error — please retry.");
        return;
      }

      await wait(600); // Let the user see "done" before moving on
    }

    stopTimer();

    // All steps done — update source list
    setSources((current) =>
      current.map((source) =>
        source.collectorId === selected.collectorId
          ? {
              ...source,
              status: "healthy",
              lastRunAt: new Date().toISOString(),
              lastHealAt: new Date().toISOString(),
              notes: "Self-heal completed successfully.",
            }
          : source
      )
    );
    setDemoPhase("done");
    setHealProgress(100);
    setNarration("🎉 All broken fields repaired! The knowledge base is refreshed.");
    setStatusMessage("✓ Self-heal complete! The knowledge base is refreshed. Try chatting now →");
  }, [selected, demoPhase, updateStepState, NARRATIONS, startTimer, stopTimer]);

  /* ---- Reset demo ---- */
  const resetDemo = useCallback(() => {
    healAbort.current?.abort();
    stopTimer();
    setDemoPhase("idle");
    setBrokenFields([]);
    setHealSteps(STEP_DEFINITIONS.map((s) => ({ ...s, state: "pending" as const })));
    setHealChunkCount(0);
    setHealProgress(0);
    setElapsedMs(0);
    setNarration("");
    setStatusMessage("Ready to run or heal a collector.");
  }, [stopTimer]);

  /* ---- Derived values ---- */
  const healthyCount = useMemo(() => sources.filter((s) => s.status === "healthy").length, [sources]);
  const needsHealCount = useMemo(() => sources.filter((s) => s.status === "needs_heal" || s.status === "healing").length, [sources]);

  /* ---- Status banner style ---- */
  const statusBannerClass = useMemo(() => {
    if (demoPhase === "broken") return "border-red-500/20 bg-red-500/10 text-red-800 dark:text-red-200";
    if (demoPhase === "healing") return "border-amber-500/20 bg-amber-500/10 text-amber-800 dark:text-amber-200";
    if (demoPhase === "done") return "border-emerald-500/20 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200";
    return "border-emerald-500/20 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200";
  }, [demoPhase]);

  return (
    <section className="mx-auto max-w-7xl px-6 py-8 sm:px-10 lg:px-12">
      {/* Header */}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-medium uppercase tracking-[0.25em] text-slate-500 dark:text-slate-400">Project dashboard</p>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-0.5 text-xs font-semibold text-amber-700 dark:border-amber-500/20 dark:text-amber-300">
              <Sparkles className="size-3 text-amber-500" />
              Bright Data Scraper Studio + bdata CLI
            </span>
          </div>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">Scraper health &amp; self-healing</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-300">
            Monitor collection health, re-run scrapes, and trigger AI self-healing using official Bright Data CLI commands.
          </p>
        </div>
        <div className={cn("rounded-2xl border px-4 py-3 text-sm transition-colors duration-300", statusBannerClass)}>
          {statusMessage}
        </div>
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        {/* ===== LEFT COLUMN ===== */}
        <div className="space-y-4">
          {/* Metric cards */}
          <div className="grid gap-4 md:grid-cols-3">
            <Metric label="Sources" value={sources.length.toString()} />
            <Metric label="Healthy" value={healthyCount.toString()} accent="emerald" />
            <Metric label="Needs heal" value={needsHealCount.toString()} accent={needsHealCount > 0 ? "red" : undefined} />
          </div>

          {/* Source list */}
          <div className="rounded-[2rem] border border-black/10 bg-white/80 p-6 shadow-sm backdrop-blur dark:border-white/10 dark:bg-slate-950/75">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Documentation sources</p>
                <h2 className="mt-1 text-xl font-semibold text-slate-950 dark:text-white">Manage scraper instances</h2>
              </div>
              <Sparkles className="size-5 text-emerald-500" />
            </div>

            <div className="mt-5 space-y-4">
              {isLoading ? (
                <div className="flex items-center gap-3 rounded-3xl border border-black/5 bg-slate-50 px-5 py-6 dark:border-white/5 dark:bg-white/5">
                  <Loader2 className="size-5 animate-spin text-slate-400" />
                  <p className="text-sm text-slate-500 dark:text-slate-400">Loading scrapers...</p>
                </div>
              ) : sources.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-black/10 bg-slate-50 px-5 py-8 text-center dark:border-white/10 dark:bg-white/5">
                  <p className="text-sm text-slate-500 dark:text-slate-400">No scrapers yet. Create one from the home page.</p>
                </div>
              ) : null}
              {sources.map((source) => {
                const isSelected = source.collectorId === selectedCollectorId;
                const isBroken = source.status === "needs_heal" || source.status === "healing";
                return (
                  <button
                    key={source.collectorId}
                    type="button"
                    onClick={() => setSelectedCollectorId(source.collectorId)}
                    className={cn(
                      "w-full rounded-3xl border px-5 py-4 text-left transition-all duration-200",
                      isSelected
                        ? "border-slate-900 bg-slate-950 text-white shadow-lg dark:border-white dark:bg-white dark:text-slate-950"
                        : "border-black/10 bg-slate-50 hover:border-slate-300 dark:border-white/10 dark:bg-white/5",
                      isBroken && !isSelected && "border-red-500/30 bg-red-50/50 dark:border-red-500/20 dark:bg-red-500/5"
                    )}
                  >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-sm font-semibold">{source.url}</p>
                        <p className={cn("mt-1 text-sm", isSelected ? "text-slate-300 dark:text-slate-600" : "text-slate-500 dark:text-slate-300")}>{source.description}</p>
                      </div>
                      <StatusBadge status={source.status} />
                    </div>
                    <div className="mt-4 flex flex-wrap gap-3 text-xs text-slate-500 dark:text-slate-400">
                      <Chip label={`Collector ${source.collectorId}`} />
                      <Chip label={`Last run ${formatDate(source.lastRunAt)}`} />
                      <Chip label={`Last heal ${formatDate(source.lastHealAt)}`} />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* ===== RIGHT COLUMN ===== */}
        <div className="space-y-6">
          {/* Selected source details */}
          <div className="rounded-[2rem] border border-black/10 bg-slate-950 p-6 text-white shadow-[0_24px_70px_rgba(15,23,42,0.25)] dark:border-white/10">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-400">Bright Data Scraper Studio Collector</p>
              <span className="rounded-full bg-white/10 px-3 py-1 font-mono text-xs text-slate-300">CLI: bdata</span>
            </div>
            {selected ? (
              <div className="mt-4 space-y-4">
                <div>
                  <h3 className="text-xl font-semibold">{selected.url}</h3>
                  <p className="mt-1 text-sm text-slate-300">{selected.description}</p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                    <p className="text-xs font-medium uppercase tracking-[0.2em] text-slate-400">Collector ID</p>
                    <p className="mt-1 font-mono text-sm font-semibold text-emerald-400">{selected.collectorId}</p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                    <p className="text-xs font-medium uppercase tracking-[0.2em] text-slate-400">Status</p>
                    <div className="mt-1">
                      <StatusBadge status={selected.status} />
                    </div>
                  </div>
                  <Detail label="Last Run" value={formatDate(selected.lastRunAt)} />
                  <Detail label="Last Heal" value={formatDate(selected.lastHealAt)} />
                </div>

                {/* CLI Command syntax preview */}
                <div className="rounded-xl bg-black/60 p-3 font-mono text-xs text-slate-300">
                  <p className="text-slate-400">{"// Bright Data CLI commands for this collector:"}</p>
                  <p className="mt-1 text-emerald-400">$ bdata scraper run {selected.collectorId}</p>
                  <p className="text-amber-400">$ bdata scraper heal {selected.collectorId}</p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <Button onClick={() => runCollector(selected.collectorId)} disabled={isPending || demoPhase === "healing"} className="rounded-full px-5">
                    {isPending ? <Loader2 className="mr-2 size-4 animate-spin" /> : <PlayCircle className="mr-2 size-4" />}
                    Run Collector ($ bdata)
                  </Button>
                  <Button variant="outline" onClick={() => healCollector(selected.collectorId)} disabled={isPending || demoPhase === "healing"} className="rounded-full border-white/15 bg-white/5 px-5 text-white hover:bg-white/10">
                    <RefreshCw className="mr-2 size-4" />
                    Trigger Heal ($ bdata)
                  </Button>
                </div>
              </div>
            ) : null}
          </div>

          {/* ================================================================ */}
          {/*  SELF-HEALING DEMO — the star of the show                       */}
          {/* ================================================================ */}
          <div className={cn(
            "rounded-[2rem] border p-6 shadow-sm backdrop-blur transition-colors duration-500",
            demoPhase === "broken"
              ? "border-red-500/30 bg-red-50/60 dark:border-red-500/20 dark:bg-red-950/40"
              : demoPhase === "healing"
              ? "border-amber-500/30 bg-amber-50/60 dark:border-amber-500/20 dark:bg-amber-950/30"
              : demoPhase === "done"
              ? "border-emerald-500/30 bg-emerald-50/60 dark:border-emerald-500/20 dark:bg-emerald-950/30"
              : "border-black/10 bg-white/80 dark:border-white/10 dark:bg-slate-950/75"
          )}>
            {/* Demo header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium uppercase tracking-[0.25em] text-slate-500 dark:text-slate-400">⚡ Self-healing demo</p>
                <h2 className="mt-1 text-xl font-semibold text-slate-950 dark:text-white">Break → Detect → Heal → Verify</h2>
              </div>
              <div className="flex items-center gap-3">
                {demoPhase === "healing" && (
                  <span className="font-mono text-xs text-amber-600 dark:text-amber-400">{formatElapsed(elapsedMs)}</span>
                )}
                {demoPhase === "done" && (
                  <span className="font-mono text-xs text-emerald-600 dark:text-emerald-400">completed in {formatElapsed(elapsedMs)}</span>
                )}
                <DemoPhaseBadge phase={demoPhase} />
              </div>
            </div>

            {/* Narration banner — explains what's happening in plain English for judges */}
            {narration && demoPhase !== "idle" && (
              <div className={cn(
                "mt-4 rounded-2xl px-4 py-3 text-sm font-medium transition-all duration-500",
                demoPhase === "broken" && "bg-red-500/10 text-red-800 dark:bg-red-950/30 dark:text-red-200",
                demoPhase === "healing" && "bg-amber-500/10 text-amber-800 dark:bg-amber-950/30 dark:text-amber-200",
                demoPhase === "done" && "bg-emerald-500/10 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200"
              )}>
                {narration}
              </div>
            )}

            {/* Progress bar — visual healing progress */}
            {(demoPhase === "healing" || demoPhase === "done") && (
              <div className="mt-4">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>Healing progress</span>
                  <span className="font-mono">{healProgress}%</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-700 ease-out",
                      healProgress >= 100
                        ? "bg-gradient-to-r from-emerald-500 to-cyan-400"
                        : "bg-gradient-to-r from-amber-500 to-emerald-500"
                    )}
                    style={{ width: `${healProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Demo action buttons */}
            <div className="mt-5 flex flex-wrap gap-3">
              {demoPhase === "idle" && (
                <Button
                  onClick={simulateBrokenExtraction}
                  disabled={isPending || !selected}
                  variant="outline"
                  className="rounded-full border-red-500/30 bg-red-500/10 px-5 text-red-700 hover:bg-red-500/20 dark:border-red-500/20 dark:text-red-300 dark:hover:bg-red-500/15"
                >
                  <ShieldAlert className="mr-2 size-4" />
                  1 · Simulate Broken Extraction
                </Button>
              )}
              {demoPhase === "broken" && (
                <Button
                  onClick={runHealSteps}
                  className="rounded-full bg-gradient-to-r from-amber-500 to-emerald-500 px-6 text-white shadow-lg hover:shadow-xl"
                >
                  <WandSparkles className="mr-2 size-4" />
                  2 · Start Self-Heal
                </Button>
              )}
              {demoPhase === "done" && (
                <>
                  <Link href="/chat">
                    <Button className="rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500 px-6 text-white shadow-lg hover:shadow-xl">
                      <MessageSquare className="mr-2 size-4" />
                      3 · Try Chat After Heal
                      <ArrowRight className="ml-2 size-4" />
                    </Button>
                  </Link>
                  <Button onClick={resetDemo} variant="outline" className="rounded-full border-black/10 px-5 dark:border-white/10">
                    <RefreshCw className="mr-2 size-4" />
                    Reset Demo
                  </Button>
                </>
              )}
              {demoPhase === "healing" && (
                <div className="flex items-center gap-2 rounded-full bg-amber-500/10 px-4 py-2 text-sm text-amber-700 dark:text-amber-300">
                  <Loader2 className="size-4 animate-spin" />
                  Healing in progress...
                </div>
              )}
              {demoPhase !== "idle" && demoPhase !== "done" && (
                <Button onClick={resetDemo} variant="ghost" size="sm" className="rounded-full text-slate-500">
                  Cancel
                </Button>
              )}
            </div>

            {/* Broken fields panel — shows before/after contrast */}
            {brokenFields.length > 0 && demoPhase !== "idle" && (
              <div className={cn(
                "mt-5 rounded-2xl border p-4 transition-colors duration-500",
                demoPhase === "done"
                  ? "border-emerald-500/20 bg-emerald-500/5 dark:bg-emerald-950/20"
                  : "border-red-500/20 bg-red-500/5 dark:bg-red-950/20"
              )}>
                <div className={cn(
                  "flex items-center gap-2 text-sm font-medium",
                  demoPhase === "done" ? "text-emerald-700 dark:text-emerald-300" : "text-red-700 dark:text-red-300"
                )}>
                  {demoPhase === "done" ? <CheckCircle2 className="size-4" /> : <AlertTriangle className="size-4" />}
                  {demoPhase === "done" ? `All ${brokenFields.length} field(s) repaired ✓` : `Broken Fields Detected (${brokenFields.length})`}
                </div>
                <div className="mt-3 space-y-2">
                  {brokenFields.map((bf) => (
                    <div key={bf.field} className={cn(
                      "flex items-start gap-3 rounded-xl px-3 py-2",
                      demoPhase === "done" ? "bg-emerald-500/5 dark:bg-emerald-950/20" : "bg-white/60 dark:bg-white/5"
                    )}>
                      {demoPhase === "done"
                        ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500" />
                        : <XCircle className="mt-0.5 size-4 shrink-0 text-red-500" />
                      }
                      <div>
                        <p className={cn(
                          "text-sm font-semibold",
                          demoPhase === "done" ? "text-emerald-800 dark:text-emerald-200" : "text-slate-950 dark:text-white"
                        )}>
                          {bf.field}
                          {demoPhase === "done" && <span className="ml-2 text-xs font-normal text-emerald-600 dark:text-emerald-400">→ fixed</span>}
                        </p>
                        <p className={cn(
                          "text-xs",
                          demoPhase === "done" ? "text-emerald-700/70 line-through dark:text-emerald-300/60" : "text-slate-600 dark:text-slate-400"
                        )}>{bf.message}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Step-by-step timeline */}
            {demoPhase !== "idle" && (
              <div className="mt-5 space-y-3">
                {healSteps.map((step, index) => (
                  <div
                    key={step.name}
                    className={cn(
                      "rounded-2xl border px-4 py-3 transition-all duration-500",
                      step.state === "done"   && "border-emerald-500/20 bg-emerald-500/5 dark:bg-emerald-950/20",
                      step.state === "active"  && "border-amber-500/30 bg-amber-500/10 shadow-md dark:bg-amber-950/20",
                      step.state === "error"   && "border-red-500/30 bg-red-500/10 dark:bg-red-950/20",
                      step.state === "pending" && "border-black/5 bg-slate-50 opacity-60 dark:border-white/5 dark:bg-white/5"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <StepIcon index={index} state={step.state} />
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-slate-950 dark:text-white">{step.label}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{step.description}</p>
                      </div>
                      {step.state === "done" && <Check className="size-5 text-emerald-500" />}
                      {step.state === "active" && <Loader2 className="size-5 animate-spin text-amber-500" />}
                    </div>

                    {/* CLI command + output */}
                    {(step.cliCommand || step.cliOutput) && step.state === "done" && (
                      <div className="mt-3 overflow-hidden rounded-xl bg-slate-950 p-3 font-mono text-xs text-slate-300">
                        {step.cliCommand && (
                          <div className="flex items-center gap-2 text-emerald-400">
                            <Terminal className="size-3.5" />
                            <span>$ {step.cliCommand}</span>
                          </div>
                        )}
                        {step.cliOutput && (
                          <p className="mt-1 whitespace-pre-wrap text-slate-400">{step.cliOutput}</p>
                        )}
                      </div>
                    )}

                    {/* Step detail */}
                    {step.detail && step.state === "done" && (
                      <p className="mt-2 text-xs text-emerald-700 dark:text-emerald-400">✓ {step.detail}</p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Success summary — "What just happened?" explainer for judges */}
            {demoPhase === "done" && (
              <div className="mt-5 space-y-4">
                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 dark:bg-emerald-950/30">
                  <div className="flex items-center gap-2 text-sm font-medium text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="size-5" />
                    Self-heal complete!
                  </div>
                  <p className="mt-2 text-sm text-emerald-800 dark:text-emerald-200">
                    All broken fields were repaired by Bright Data&apos;s coding agent. {healChunkCount > 0 && `${healChunkCount} chunk(s) were re-embedded and stored.`} The knowledge base is now up to date — try asking a question in Chat to verify.
                  </p>
                </div>

                {/* What just happened? — judge-friendly explainer */}
                <div className="rounded-2xl border border-black/5 bg-slate-50 p-4 dark:border-white/5 dark:bg-white/5">
                  <p className="text-xs font-medium uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">What just happened?</p>
                  <div className="mt-3 space-y-2 text-sm leading-6 text-slate-700 dark:text-slate-300">
                    <p>1. <strong>The docs site changed its HTML structure</strong> — the scraper&apos;s selectors no longer matched.</p>
                    <p>2. <strong>DocForge detected {brokenFields.length} broken field(s)</strong> — code samples, API references, and navigation links returned empty.</p>
                    <p>3. <strong>Bright Data&apos;s AI coding agent rewrote the selectors</strong> via <code className="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-xs dark:bg-slate-800">bdata scraper heal</code>.</p>
                    <p>4. <strong>The healed scraper re-ran</strong> and {healChunkCount > 0 ? `${healChunkCount} chunks were re-embedded` : "data was re-embedded"} into the vector database.</p>
                    <p>5. <strong>Chat is now answering from fresh data</strong> — try it below ↓</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Bright Data CLI & Scraper Studio Integration Panel */}
          <div className="rounded-[2rem] border border-black/10 bg-white/80 p-6 shadow-sm backdrop-blur dark:border-white/10 dark:bg-slate-950/75">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-600 dark:text-amber-400">Bright Data Scraper Studio</p>
                <h3 className="mt-1 text-lg font-semibold text-slate-950 dark:text-white">CLI Command Matrix (<code className="text-amber-500">bdata</code>)</h3>
              </div>
              <Terminal className="size-5 text-amber-500" />
            </div>
            <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
              DocForge uses Bright Data Scraper Studio via the official <code className="font-mono text-amber-600 dark:text-amber-400">bdata</code> CLI for all collection lifecycle events:
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <CLISummaryCard
                title="1 · Provision"
                command="bdata scraper create <url>"
                description="Generates collector schema in Scraper Studio."
                icon={<Sparkles className="size-4 text-emerald-500" />}
              />
              <CLISummaryCard
                title="2 · Execute"
                command="bdata scraper run <id>"
                description="Scrapes page content and extracts structured JSON."
                icon={<PlayCircle className="size-4 text-blue-500" />}
              />
              <CLISummaryCard
                title="3 · AI Self-Heal"
                command="bdata scraper heal <id>"
                description="Triggers AI agent to regenerate broken selectors."
                icon={<RefreshCw className="size-4 text-amber-500" />}
              />
              <CLISummaryCard
                title="4 · Approve & Deploy"
                command="bdata scraper approve <id>"
                description="Deploys approved code to production collectors."
                icon={<CheckCircle2 className="size-4 text-emerald-500" />}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Sub-components                                                             */
/* -------------------------------------------------------------------------- */

function StepIcon({ index, state }: { index: number; state: StepState }) {
  const base = "flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold transition-all duration-300";
  if (state === "done")   return <div className={cn(base, "bg-emerald-500 text-white")}>{index + 1}</div>;
  if (state === "active") return <div className={cn(base, "bg-amber-500 text-white animate-pulse")}>{index + 1}</div>;
  if (state === "error")  return <div className={cn(base, "bg-red-500 text-white")}>{index + 1}</div>;
  return <div className={cn(base, "border border-slate-300 text-slate-400 dark:border-white/20")}>{index + 1}</div>;
}

function StatusBadge({ status }: { status: string }) {
  if (status === "healthy") {
    return <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300"><span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />healthy</span>;
  }
  if (status === "needs_heal") {
    return <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-red-500/15 px-3 py-1 text-xs font-medium text-red-700 dark:text-red-300"><span className="size-1.5 rounded-full bg-red-500 animate-pulse" />needs heal</span>;
  }
  if (status === "healing") {
    return <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-medium text-amber-700 dark:text-amber-300"><Loader2 className="size-3 animate-spin" />healing</span>;
  }
  return <span className="inline-flex w-fit rounded-full bg-slate-500/15 px-3 py-1 text-xs font-medium text-slate-700 dark:text-slate-300">{status}</span>;
}

function DemoPhaseBadge({ phase }: { phase: string }) {
  if (phase === "broken") return <div className="inline-flex items-center gap-2 rounded-full bg-red-500/15 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-300"><ShieldAlert className="size-4" />Extraction broken</div>;
  if (phase === "healing") return <div className="inline-flex items-center gap-2 rounded-full bg-amber-500/15 px-3 py-2 text-xs font-medium text-amber-700 dark:text-amber-300"><Loader2 className="size-4 animate-spin" />Healing...</div>;
  if (phase === "done") return <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-3 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-300"><CheckCircle2 className="size-4" />Healed ✓</div>;
  return <div className="inline-flex items-center gap-2 rounded-full bg-slate-500/10 px-3 py-2 text-xs font-medium text-slate-500 dark:text-slate-400"><WandSparkles className="size-4" />Ready to demo</div>;
}

function CLISummaryCard({ title, command, description, icon }: { title: string; command: string; description: string; icon: React.ReactNode }) {
  return (
    <div className="rounded-3xl border border-black/10 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/5">
      <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
        {icon}
        <p className="text-xs uppercase tracking-[0.2em]">{title}</p>
      </div>
      <p className="mt-2 font-mono text-xs text-emerald-600 dark:text-emerald-400">$ {command}</p>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{description}</p>
    </div>
  );
}

function Metric({ label, value, accent }: { label: string; value: string; accent?: "emerald" | "red" }) {
  return (
    <div className="rounded-3xl border border-black/10 bg-white/80 p-4 shadow-sm backdrop-blur dark:border-white/10 dark:bg-slate-950/75">
      <p className="text-xs uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">{label}</p>
      <p className={cn(
        "mt-2 text-2xl font-semibold",
        accent === "emerald" ? "text-emerald-600 dark:text-emerald-400" : accent === "red" ? "text-red-600 dark:text-red-400" : "text-slate-950 dark:text-white"
      )}>{value}</p>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{label}</p>
      <p className="mt-1 break-words text-sm font-medium text-white">{value}</p>
    </div>
  );
}

function Chip({ label }: { label: string }) {
  return <span className="rounded-full bg-black/5 px-3 py-1 dark:bg-white/10">{label}</span>;
}

function formatDate(value: string | null) {
  if (!value) return "Never";
  return new Date(value).toLocaleString();
}

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}
