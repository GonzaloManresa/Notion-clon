"use client";

import "@blocknote/core/fonts/inter.css";
import "@blocknote/mantine/style.css";
import { es } from "@blocknote/core/locales";
import { BlockNoteView } from "@blocknote/mantine";
import { useCreateBlockNote } from "@blocknote/react";
import type { PartialBlock } from "@blocknote/core";

/** Junta todo el texto plano de un documento (para la búsqueda). */
export function blocksToText(node: unknown): string {
  const out: string[] = [];
  const walk = (n: unknown) => {
    if (!n) return;
    if (Array.isArray(n)) return n.forEach(walk);
    if (typeof n === "object") {
      const o = n as Record<string, unknown>;
      if (typeof o.text === "string") out.push(o.text);
      if (typeof o.content === "string") out.push(o.content);
      for (const k of ["content", "children", "rows", "cells"]) if (o[k] && typeof o[k] !== "string") walk(o[k]);
    }
  };
  walk(node);
  return out.join(" ").replace(/\s+/g, " ").trim();
}

export default function Editor({
  initialContent,
  onChange,
}: {
  initialContent: unknown[] | null;
  onChange: (content: unknown[], text: string) => void;
}) {
  const editor = useCreateBlockNote({
    initialContent: initialContent?.length ? (initialContent as PartialBlock[]) : undefined,
    dictionary: {
      ...es,
      placeholders: { ...es.placeholders, default: "Escribí algo, o apretá / para comandos" },
    },
  });

  return (
    <BlockNoteView
      editor={editor}
      theme="light"
      onChange={() => {
        const doc = editor.document;
        onChange(doc as unknown[], blocksToText(doc));
      }}
    />
  );
}
