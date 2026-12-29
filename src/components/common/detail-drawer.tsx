"use client";

import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { cn } from "@/lib/utils";

type DetailDrawerProps = {
  title: string;
  items: [label: string, value: ReactNode][];
  columns?: 1 | 2;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children?: ReactNode;
};

// 通用的右侧详情抽屉
export function DetailDrawer({
  title,
  items,
  columns = 1,
  open,
  onOpenChange,
  children,
}: DetailDrawerProps) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange} swipeDirection="right">
      <DrawerContent className="flex flex-col">
        <DrawerHeader>
          <DrawerTitle>{title}</DrawerTitle>
        </DrawerHeader>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <dl
            className={cn(
              "grid gap-4 px-4 text-sm",
              columns === 2 && "sm:grid-cols-2",
            )}
          >
            {items.map(([label, value]) => (
              <div key={label} className="min-w-0">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="mt-1 break-words">{value}</dd>
              </div>
            ))}
          </dl>

          {children}
        </div>

        <DrawerFooter className="border-t">
          <DrawerClose render={<Button variant="outline" />}>
            关闭
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}