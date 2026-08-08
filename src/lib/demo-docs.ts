import type { BrightDataStructuredDocument } from "@/lib/pipeline/types";

/**
 * Generates a realistic, multi-section structured document about Next.js docs.
 *
 * Used as fallback content when the Bright Data CLI is unavailable (e.g. local
 * demo without credentials) so that the ingestion pipeline and RAG chat still
 * work end-to-end.
 */
export function buildNextJsDemoDocument(url: string): BrightDataStructuredDocument {
  return {
    title: "Next.js Documentation",
    url,
    content:
      "Next.js is a React framework for building full-stack web applications. " +
      "You use React Components to build user interfaces, and Next.js for additional features and optimizations.",
    sections: [
      {
        heading: "Getting Started",
        level: 1,
        text:
          "Welcome to the Next.js documentation. Next.js is a React framework for building full-stack web applications. " +
          "You use React Components to build user interfaces, and Next.js for additional features and optimizations. " +
          "To create a Next.js project run npx create-next-app@latest. The CLI will prompt you to name your project and choose options like TypeScript, ESLint, Tailwind CSS, a src/ directory, and the App Router. " +
          "After installation, run npm run dev (or pnpm dev / yarn dev) to start the development server on http://localhost:3000. " +
          "Edit app/page.tsx to see hot-reloaded changes in your browser.",
      },
      {
        heading: "App Router",
        level: 1,
        text:
          "Next.js uses a file-system-based router where folders define routes. Each folder represents a route segment that maps to a URL segment. " +
          "A special page.tsx file makes route segments publicly accessible. " +
          "layout.tsx files provide shared UI for a segment and its children. The root layout is required and must contain html and body tags. " +
          "Layouts do not re-render when navigating between sibling routes, preserving state and interactivity. " +
          "Nested layouts wrap child route segments automatically. Use route groups with (folderName) to organize routes without affecting the URL structure.",
      },
      {
        heading: "Routing Fundamentals",
        level: 2,
        text:
          "The App Router uses React Server Components by default for all route segments. " +
          "Pages are Server Components by default but can be set to Client Components with the 'use client' directive. " +
          "loading.tsx creates instant loading states with React Suspense. error.tsx handles runtime errors with React Error Boundaries. " +
          "template.tsx is similar to layout.tsx but creates a new instance on navigation. " +
          "not-found.tsx renders when the notFound() function is thrown or a URL is not matched. " +
          "You can use the Link component from next/link for client-side navigation between routes. " +
          "The useRouter hook allows programmatic navigation from Client Components. " +
          "The redirect function allows server-side redirects.",
      },
      {
        heading: "Data Fetching",
        level: 1,
        text:
          "Next.js extends the native fetch API to configure caching and revalidation for each request on the server. " +
          "You can use fetch with async/await in Server Components, Route Handlers, and Server Actions. " +
          "By default, fetch requests are automatically cached (static rendering). To opt out of caching, set cache: 'no-store'. " +
          "Time-based revalidation uses next.revalidate to set a cache lifetime in seconds. " +
          "On-demand revalidation uses revalidatePath() and revalidateTag() to purge cached data. " +
          "You can use the generateStaticParams function with dynamic route segments to statically generate routes at build time instead of on-demand at request time. " +
          "Server Actions are asynchronous functions executed on the server. They can be called from Server and Client Components to handle form submissions and data mutations.",
      },
      {
        heading: "Rendering",
        level: 1,
        text:
          "Next.js supports four rendering strategies: static rendering, dynamic rendering, streaming, and partial prerendering. " +
          "Static rendering (default): routes are rendered at build time, cached, and served from a CDN. " +
          "Dynamic rendering: routes are rendered at request time for each user. A route automatically becomes dynamic when it uses dynamic functions like cookies(), headers(), or searchParams, or uses fetch with cache: 'no-store'. " +
          "Streaming allows progressive rendering from the server. Content is split into chunks and streamed to the client as it becomes ready. " +
          "This is integrated with loading.tsx and React Suspense. " +
          "React Server Components allow rendering on the server, reducing client-side JavaScript bundle size. " +
          "Client Components render on the client and allow interactivity. Use the 'use client' directive at the top of a file to define a Client Component.",
      },
      {
        heading: "API Routes and Route Handlers",
        level: 1,
        text:
          "Route Handlers allow you to create custom request handlers for a route using the Web Request and Response APIs. " +
          "Route Handlers are defined in a route.ts file inside the app directory. " +
          "They support GET, POST, PUT, PATCH, DELETE, HEAD, and OPTIONS HTTP methods. " +
          "Route Handlers can use NextRequest and NextResponse from next/server for extended functionality. " +
          "They support dynamic route segments with params. Static Route Handlers are cached by default when using GET. " +
          "You can opt out of caching by using a dynamic function, the Request object, dynamic route segments, or the dynamic config option.",
      },
      {
        heading: "Middleware",
        level: 1,
        text:
          "Middleware allows you to run code before a request is completed. Based on the incoming request you can modify the response by rewriting, redirecting, modifying request or response headers, or responding directly. " +
          "Middleware runs before cached content and route matching. " +
          "Define Middleware in a middleware.ts file in the root of your project (or inside src/ if using a src directory). " +
          "Use the matcher config to filter Middleware to run on specific paths. " +
          "The NextResponse API allows you to redirect, rewrite, set request headers, set response cookies, and set response headers. " +
          "Middleware currently only supports the Edge runtime.",
      },
      {
        heading: "Styling",
        level: 1,
        text:
          "Next.js supports several styling approaches: CSS Modules, Tailwind CSS, Global CSS, CSS-in-JS, and Sass. " +
          "CSS Modules scope CSS locally using unique class names. Create a file with the .module.css extension and import it into any component. " +
          "Tailwind CSS is a utility-first CSS framework. Install it with npm install tailwindcss @tailwindcss/postcss and configure postcss.config. " +
          "Global CSS can be imported in app/layout.tsx. " +
          "Next.js has built-in support for Sass with both .scss and .sass extensions.",
      },
      {
        heading: "Optimizations",
        level: 1,
        text:
          "Next.js comes with built-in optimizations for images, fonts, scripts, and metadata. " +
          "The next/image component extends the HTML img element with automatic image optimization including size optimization, visual stability (preventing layout shift), lazy loading, and modern formats (WebP, AVIF). " +
          "next/font automatically optimizes fonts and removes external network requests. It includes built-in self-hosting for any Google Font or local font. " +
          "The next/script component provides a way to load third-party scripts with options for loading strategy. " +
          "The Metadata API allows you to define metadata (e.g. meta and link tags inside your HTML head element) for improved SEO and web shareability.",
      },
      {
        heading: "Deployment",
        level: 1,
        text:
          "Next.js can be deployed to any hosting provider that supports Node.js. " +
          "The recommended platform is Vercel, which provides a zero-configuration deployment experience. " +
          "Run next build to generate an optimized production build. The output includes static HTML/CSS/JS files and server-rendered pages. " +
          "The .next folder contains the build output. " +
          "For self-hosting, you can use a Node.js server, Docker container, or static HTML export. " +
          "Use next start to start the production server. " +
          "The standalone output mode (output: 'standalone' in next.config) creates a minimal production server that can be deployed without installing node_modules.",
      },
    ],
  };
}

/**
 * Generates a representative structured document for any URL.
 * Falls back to the rich Next.js demo when the URL is nextjs.org.
 */
export function buildDemoDocument(
  url: string,
  description: string
): BrightDataStructuredDocument {
  if (/nextjs\.org/i.test(url)) {
    return buildNextJsDemoDocument(url);
  }

  // Generic fallback for other URLs
  return {
    title: `Documentation: ${url}`,
    url,
    content: description,
    sections: [
      {
        heading: "Overview",
        level: 1,
        text: `${description} This documentation was scraped from ${url} using Bright Data Scraper Studio.`,
      },
      {
        heading: "Getting Started",
        level: 2,
        text: `Follow the quickstart guide at ${url} to get up and running. The documentation covers installation, configuration, and basic usage patterns.`,
      },
      {
        heading: "API Reference",
        level: 2,
        text: `${description} Refer to the API reference section for detailed endpoint documentation, request/response schemas, and code samples.`,
      },
    ],
  };
}
