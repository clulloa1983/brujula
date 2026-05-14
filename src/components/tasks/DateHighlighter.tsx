"use client";

import { useRef, useEffect, type ChangeEvent } from "react";
import { cn } from "@/lib/utils";
import type { ParseResult } from "@/lib/date-parser-es";

interface DateHighlighterProps {
  value: string;
  onChange: (value: string) => void;
  onDateDetected?: (result: ParseResult | null) => void;
  parseResult: ParseResult | null;
  placeholder?: string;
  className?: string;
  autoFocus?: boolean;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
}

/**
 * Input que muestra un highlight visual sobre la expresión de fecha detectada.
 * Usa un div de overlay posicionado detrás del input real.
 */
export function DateHighlighter({
  value,
  onChange,
  parseResult,
  placeholder,
  className,
  autoFocus,
  onKeyDown,
}: DateHighlighterProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  // Construir el contenido del overlay con el span de highlight
  const buildOverlay = () => {
    if (!parseResult || !value) return null;
    const { index, end, matchedText } = parseResult;
    // Verificar que el texto todavía contiene el match
    if (value.slice(index, end) !== matchedText) return null;

    return (
      <>
        <span>{value.slice(0, index)}</span>
        <span className="rounded bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300">
          {matchedText}
        </span>
        <span>{value.slice(end)}</span>
      </>
    );
  };

  const overlay = buildOverlay();

  return (
    <div className="relative w-full">
      {/* Overlay visual (detrás del input) */}
      {overlay && (
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-0 flex items-center px-0 text-sm whitespace-pre",
            className
          )}
          style={{ fontFamily: "inherit", fontSize: "inherit", letterSpacing: "inherit" }}
        >
          {overlay}
        </div>
      )}

      {/* Input real — texto transparente cuando hay overlay */}
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        autoFocus={autoFocus}
        className={cn(
          "w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground",
          overlay && "caret-foreground text-transparent selection:bg-blue-200/50 dark:selection:bg-blue-800/50",
          className
        )}
      />
    </div>
  );
}
