import type {
  BrightDataSection,
  BrightDataStructuredDocument,
  NormalizedDocument,
  NormalizedSection,
} from "./types";

function toText(value: unknown): string {
  if (typeof value === "string") {
    return value.trim();
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }

  if (Array.isArray(value)) {
    return value.map(toText).filter(Boolean).join("\n");
  }

  if (value && typeof value === "object") {
    if ("text" in value) {
      return toText((value as { text?: unknown }).text);
    }

    if ("content" in value) {
      return toText((value as { content?: unknown }).content);
    }

    if ("body" in value) {
      return toText((value as { body?: unknown }).body);
    }
  }

  return "";
}

function isSection(value: unknown): value is BrightDataSection {
  return Boolean(value && typeof value === "object");
}

function normalizeSectionTree(
  sections: BrightDataSection[] | undefined,
  sourceUrl: string,
  trail: string[] = []
): NormalizedSection[] {
  if (!sections?.length) {
    return [];
  }

  return sections.flatMap((section) => {
    if (!isSection(section)) {
      return [];
    }

    const heading = toText(section.heading ?? section.text ?? section.url ?? "Section");
    const currentTrail = [...trail, heading].filter(Boolean);
    const text = toText(section.text);
    const normalized: NormalizedSection[] = text
      ? [
          {
            headingPath: currentTrail,
            level: typeof section.level === "number" ? section.level : trail.length + 1,
            text,
            sourceUrl,
          },
        ]
      : [];

    return normalized.concat(normalizeSectionTree(section.children, sourceUrl, currentTrail));
  });
}

export function normalizeBrightDataDocument(
  document: unknown,
  sourceUrl = ""
): NormalizedDocument {
  const payload = (document ?? {}) as BrightDataStructuredDocument;
  const inferredUrl = payload.url?.trim() || sourceUrl || "";
  const title =
    toText(payload.title) ||
    inferredUrl ||
    "Untitled documentation source";

  const sections = normalizeSectionTree(payload.sections, inferredUrl, []);
  const fallbackText = toText(payload.content || payload.text);

  if (!sections.length && fallbackText) {
    return {
      title,
      sourceUrl: inferredUrl,
      sections: [
        {
          headingPath: [title],
          level: 1,
          text: fallbackText,
          sourceUrl: inferredUrl,
        },
      ],
      raw: document,
    };
  }

  if (!sections.length) {
    return {
      title,
      sourceUrl: inferredUrl,
      sections: [
        {
          headingPath: [title],
          level: 1,
          text: toText(document) || title,
          sourceUrl: inferredUrl,
        },
      ],
      raw: document,
    };
  }

  return {
    title,
    sourceUrl: inferredUrl,
    sections,
    raw: document,
  };
}
