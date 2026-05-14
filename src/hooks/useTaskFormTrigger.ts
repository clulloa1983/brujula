"use client";

import { useEffect, useRef } from "react";
import { useUiStore } from "@/store/uiStore";

export function useTaskFormTrigger(onTrigger: () => void) {
  const trigger = useUiStore((s) => s.taskFormTrigger);
  const anchorRef = useRef<HTMLDivElement | null>(null);
  const lastSeen = useRef(trigger);
  const callbackRef = useRef(onTrigger);

  useEffect(() => {
    callbackRef.current = onTrigger;
  }, [onTrigger]);

  useEffect(() => {
    if (trigger === lastSeen.current) return;
    lastSeen.current = trigger;
    callbackRef.current();
    requestAnimationFrame(() => {
      anchorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }, [trigger]);

  return anchorRef;
}
