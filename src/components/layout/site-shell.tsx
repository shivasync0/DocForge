import Link from "next/link";

import { ThemeToggle } from "./theme-toggle";

export function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(14,165,233,0.14),transparent_32%),radial-gradient(circle_at_top_right,rgba(244,114,182,0.10),transparent_24%),linear-gradient(180deg,rgba(255,255,255,0.72),rgba(244,247,250,1))] dark:bg-[radial-gradient(circle_at_top_left,rgba(14,165,233,0.12),transparent_30%),radial-gradient(circle_at_top_right,rgba(244,114,182,0.08),transparent_24%),linear-gradient(180deg,rgba(3,7,18,1),rgba(15,23,42,1))]" />
      <header className="relative border-b border-blue-900/30 bg-[#040814]/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 sm:px-10 lg:px-12">
          <Link href="/" className="flex items-center gap-3">
            <span className="text-xl font-bold tracking-tight text-white">
              DocForge
            </span>
          </Link>

          <div className="flex items-center gap-4">
            <nav className="hidden items-center gap-6 text-sm font-medium text-slate-300 md:flex">
              <Link href="/" className="transition hover:text-emerald-400">Create</Link>
              <Link href="/dashboard" className="transition hover:text-emerald-400">Dashboard</Link>
              <Link href="/chat" className="transition hover:text-emerald-400">Chat</Link>
              <a
                href="https://github.com/shivasync0/DocForge"
                target="_blank"
                rel="noopener noreferrer"
                className="transition hover:text-emerald-400 flex items-center gap-1.5"
              >
                GitHub Repo ↗
              </a>
              <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 font-mono text-xs text-sky-400">
                bdata CLI
              </span>
            </nav>
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main className="relative">{children}</main>
    </div>
  );
}
