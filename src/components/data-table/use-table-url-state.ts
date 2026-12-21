"use client";

import { useCallback } from "react";
import {
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation";

type UrlStatePatch = Record<
  string,
  string | number | null
>;

export function useTableUrlState() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const updateUrl = useCallback(
    (
      patch: UrlStatePatch,
      resetPage = false
    ) => {
      const params = new URLSearchParams(
        searchParams.toString()
      );

      Object.entries(patch).forEach(([key, value]) => {
        if (value === null || value === "") {
          params.delete(key);
        } else {
          params.set(key, String(value));
        }
      });

      // 搜索或排序条件改变时，回到第一页
      if (resetPage) {
        params.set("page", "1");
      }

      const queryString = params.toString();

      router.push(
        queryString
          ? `${pathname}?${queryString}`
          : pathname,
        { scroll: false }
      );
    },
    [router, pathname, searchParams]
  );

  return updateUrl;
}