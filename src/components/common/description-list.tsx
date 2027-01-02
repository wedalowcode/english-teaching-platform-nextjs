import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export type DescriptionItem = {
  label: string;
  value: ReactNode;
  span?: 1 | 2;
};

type DescriptionListProps = {
  items: DescriptionItem[];
  columns?: 1 | 2;
  className?: string;
};

// 通用的标签-值描述列表
export function DescriptionList({
  items,
  columns = 1,
  className,
}: DescriptionListProps) {
  return (
    <dl
      className={cn(
        "grid gap-4 text-sm",
        columns === 2 && "sm:grid-cols-2",
        className,
      )}
    >
      {items.map((item) => (
        <div
          key={item.label}
          className={cn(
            "min-w-0",
            item.span === 2 && "sm:col-span-2",
          )}
        >
          <dt className="text-muted-foreground">{item.label}</dt>
          <dd className="mt-1 break-words">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
