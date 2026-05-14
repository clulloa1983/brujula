"use client";

import { useState, useEffect, useRef } from "react";
import { parseDateFromText, type ParseResult } from "@/lib/date-parser-es";

interface UseDateParserReturn {
  result: ParseResult | null;
  parse: (text: string) => void;
  clear: () => void;
}

export function useDateParser(debounceMs = 300): UseDateParserReturn {
  const [result, setResult] = useState<ParseResult | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const parse = (text: string) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setResult(parseDateFromText(text));
    }, debounceMs);
  };

  const clear = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setResult(null);
  };

  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  return { result, parse, clear };
}
