"use client";

import { useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useUiStore } from "@/store/uiStore";

const LIST_PAGE_PATTERNS = [
  /^\/inbox$/,
  /^\/today$/,
  /^\/upcoming$/,
  /^\/project\//,
];

export function isTaskListPath(pathname: string | null): boolean {
  if (!pathname) return false;
  return LIST_PAGE_PATTERNS.some((re) => re.test(pathname));
}

export function useOpenTaskForm() {
  const router = useRouter();
  const pathname = usePathname();
  const requestTaskForm = useUiStore((s) => s.requestTaskForm);

  return useCallback(() => {
    if (isTaskListPath(pathname)) {
      requestTaskForm();
    } else {
      router.push("/inbox");
      requestTaskForm();
    }
  }, [pathname, router, requestTaskForm]);
}
