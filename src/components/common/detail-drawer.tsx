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

type DetailDrawerProps = {
  title: string;
  items: [label: string, value: ReactNode][];
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

// 通用的右侧详情抽屉
export function DetailDrawer({
  title,
  items,
  open,
  onOpenChange,
}: DetailDrawerProps) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange} swipeDirection="right">
      <DrawerContent className="flex flex-col">
        <DrawerHeader>
          <DrawerTitle>{title}</DrawerTitle>
        </DrawerHeader>

        <dl className="flex-1 space-y-4 overflow-y-auto px-4 text-sm">
          {items.map(([label, value]) => (
            <div key={label}>
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="mt-1">{value}</dd>
            </div>
          ))}
        </dl>

        <DrawerFooter className="border-t">
          <DrawerClose render={<Button variant="outline" />}>
            关闭
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
