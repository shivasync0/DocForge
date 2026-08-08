# ⚡ DocForge — Self-Healing Documentation-to-RAG Pipeline

<div align="center">

![Next.js 15](https://img.shields.io/badge/Next.js-15-black?style=for-the-badge&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-38BDF8?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Bright Data CLI](https://img.shields.io/badge/Bright_Data-bdata_CLI-00F076?style=for-the-badge)
![RAG Vector Engine](https://img.shields.io/badge/RAG-Vector_Embedding-8B5CF6?style=for-the-badge)

**Built for the WeMakeDevs "Into the Scrape-Verse" Hackathon**  
*DocForge transforms public documentation URLs into structured vector knowledge bases and uses Bright Data Scraper Studio + `bdata` CLI to automatically repair broken scrapers when documentation websites redesign.*

[Features](#-key-features) • [Architecture](#-system-architecture) • [Bright Data CLI Matrix](#-bright-data-cli-integration) • [Self-Healing Pipeline](#-self-healing-workflow) • [Getting Started](#-getting-started)

</div>

---

## 🚨 The Documentation Drift Problem

Documentation websites update continuously. Redesigns move code blocks into new `<pre>` containers, rewrite headings, alter CSS class names, and change URL navigation paths.

Standard RAG (Retrieval-Augmented Generation) ingestion pipelines break silently when site structures drift:
- ❌ **Empty or corrupted vector chunks**: Scrapers fail to match broken CSS selectors.
- ❌ **Missing API reference code**: Critical code snippets disappear from vector search index.
- ❌ **LLM Hallucinations**: AI chat assistants generate outdated or completely invented answers due to missing doc context.
- ❌ **Heavy Developer Maintenance**: Engineering teams waste hours inspecting DOM trees and re-writing CSS selectors manually.

---

## ⚡ The Solution: DocForge

DocForge bridges autonomous web scraping and vector RAG intelligence into a continuous self-repairing loop:

1. **Intake & Scraper Provisioning**: Input any public documentation URL. DocForge provisions a tailored collector in Bright Data Scraper Studio via standard `bdata scraper create` CLI commands.
2. **Extraction & Vector Ingestion**: Executes the collector (`bdata scraper run`), parses clean HTML/Markdown, generates sentence-boundary semantic chunks, computes vector embeddings, and indexes them into vector storage.
3. **Citation-Backed RAG Chat**: Developers query the knowledge base, receiving accurate, zero-hallucination answers accompanied by strict inline source citations and clickable URLs.
4. **AI Selector Self-Healing**: Post-scrape validation automatically detects missing payload fields or DOM drift. DocForge invokes Bright Data's AI coding agent (`bdata scraper heal`), approves updated CSS selectors (`bdata scraper approve`), re-scrapes the target site, and updates vector index without human intervention.

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    subgraph Client["DocForge Web Application (Next.js 15)"]
        UI["Landing Intake Panel"]
        DASH["Dashboard & Pipeline Monitor"]
        CHAT["Source-Cited RAG Chat"]
    end

    subgraph BrightData["Bright Data Cloud Infrastructure"]
        CLI["bdata CLI Shell Bridge"]
        STUDIO["Scraper Studio Collector"]
        HEAL_AGENT["Bright Data AI Repair Agent"]
    end

    subgraph RAGEngine["Ingestion & RAG Vector Engine"]
        PARSER["Deterministic HTML / Doc Parser"]
        CHUNKER["Semantic Section & Code Chunker"]
        EMBED["Vector Embeddings Engine"]
        VECTORDB[("Vector Storage (ChromaDB / JSON)")]
        LLM["Contextual Response Generator"]
    end

    UI -->|1. Create Scraper| CLI
    CLI -->|bdata scraper create| STUDIO
    DASH -->|2. Run Collector| CLI
    CLI -->|bdata scraper run| STUDIO
    STUDIO -->|Extraction Payload| PARSER
    PARSER --> CHUNKER --> EMBED --> VECTORDB

    CHAT -->|User Query| VECTORDB
    VECTORDB -->|Retrieved Doc Chunks| LLM
    LLM -->|Answer + Strict Citations| CHAT

    DASH -->|3. Detect Drift| CHECK{Drift Detected?}
    CHECK -->|Yes| CLI
    CLI -->|4. bdata scraper heal| HEAL_AGENT
    HEAL_AGENT -->|Repaired Selectors| STUDIO
    CLI -->|5. bdata scraper approve| STUDIO
    STUDIO -->|6. Auto Re-scrape| PARSER
```

---

## 🔌 Bright Data CLI Integration

DocForge builds directly upon the official Bright Data CLI (`@brightdata/cli`). All collector lifecycle management, execution, and AI self-healing workflows map 1-to-1 with official `bdata` shell commands:

| Action | CLI Command | Pipeline Function |
|---|---|---|
| **Provision** | `bdata scraper create <url> "<description>"` | Provisions a new Scraper Studio collector tailored to doc layout |
| **Execute** | `bdata scraper run <collector_id>` | Runs collector browser workers and returns structured extraction payloads |
| **Self-Heal** | `bdata scraper heal <collector_id>` | Triggers AI agent to inspect DOM diffs and regenerate broken CSS selectors |
| **Approve** | `bdata scraper approve <collector_id>` | Deploys validated repaired selector code to production |
| **Inspect** | `bdata scraper status <collector_id>` | Fetches live collector execution metrics, logs, and health status |

---

## 🔄 Interactive Self-Healing Pipeline

DocForge features a live interactive self-healing simulator on the Dashboard:

```
[Simulate Drift] → [Detect Broken Selectors] → [bdata scraper heal] → [bdata scraper approve] → [Re-Ingest Vectors] → [Verify Cited Chat]
```

- **Step 1: Drift Simulation**: Mark collectors as broken to simulate target website redesign (e.g. code samples missing due to `<pre>` class changes).
- **Step 2: Diagnostic Detection**: Dashboard highlights missing fields in red with exact selector failure paths.
- **Step 3: Automated AI Repair**: Click **Start Self-Heal** to trigger sequential execution:
  - `detect`: Pinpoints failed payload schemas
  - `heal`: Runs `bdata scraper heal` to generate new selectors
  - `approve`: Runs `bdata scraper approve` to deploy code
  - `rerun`: Executes `bdata scraper run` for fresh payload
  - `ingest`: Re-chunks, embeds, and updates vector store
- **Step 4: Real-Time Verification**: Query `/chat` to test cited answers post-repair.

---

## 🧰 Tech Stack

- **Framework**: Next.js 15 (App Router, React 19, Server Actions, API Routes)
- **Language**: TypeScript (Strict Type Safety)
- **Styling**: Vanilla CSS tokens + Tailwind CSS v4 + Base UI
- **Scraping Engine**: Bright Data CLI (`@brightdata/cli`) & Scraper Studio
- **Vector Database**: ChromaDB (with automatic fallback to persistent JSON vector store)
- **AI Models**: OpenAI (`text-embedding-3-small`, `gpt-4o-mini`), Anthropic (`claude-3-5-sonnet`), and deterministic offline fallbacks
- **Package Manager**: `pnpm`

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18.x or 20.x
- `pnpm` (`npm install -g pnpm`)
- Bright Data Account & CLI installed (`npm install -g @brightdata/cli`)

### Environment Setup

1. **Clone the repository**:
   ```bash
   git clone https://github.com/shivasync0/DocForge.git
   cd DocForge
   ```

2. **Configure Environment Variables**:
   Copy the example environment configuration:
   ```bash
   cp .env.example .env.local
   ```

   Update `.env.local` with your credentials:
   ```env
   # Bright Data API Token
   BRIGHT_DATA_API_TOKEN=your_bright_data_api_token

   # AI Provider Keys
   OPENAI_API_KEY=your_openai_api_key
   ANTHROPIC_API_KEY=your_anthropic_api_key

   # Vector Database
   VECTOR_DB_PROVIDER=chroma
   CHROMA_URL=http://localhost:8000

   # Local Data Persistence
   DOCFORGE_STORE_PATH=./data/docforge-store.json
   DOCFORGE_VECTOR_STORE_PATH=./data/docforge-vectors.json
   ```

   > **Note on Demo Fallbacks**: DocForge includes intelligent offline fallbacks. If API tokens are omitted, DocForge generates realistic mock collector runs, simulated self-healing repairs, and pre-indexed vector chunks for testing.

---

## 🏃 Running locally

1. **Install dependencies**:
   ```bash
   pnpm install
   ```

2. **Run the development server**:
   ```bash
   pnpm dev
   ```

3. **Open application**:
   Open [http://localhost:3000](http://localhost:3000) in your browser.

4. **Verify Type-Safety & Build**:
   ```bash
   pnpm build
   pnpm start
   ```

---

## 🎯 Hackathon Walkthrough Guide

1. **URL Intake (`/`)**: Paste `https://nextjs.org/docs` and click **Create Self-Healing Scraper**.
2. **Dashboard (`/dashboard`)**: Click **Run Collector ($ bdata)** to trigger ingestion and view live CLI execution metrics.
3. **Cited Chat (`/chat`)**: Ask *"How does Next.js cache route data?"* to inspect exact inline citations and source links.
4. **Self-Heal Demo (`/dashboard`)**: Click **Simulate Broken Extraction**, then **Start Self-Heal** to watch `bdata scraper heal` → `approve` → `rerun` → `re-ingest` in action.

---

<div align="center">

**DocForge** • Built for WeMakeDevs Into the Scrape-Verse Hackathon • Powered by Bright Data CLI

</div>
