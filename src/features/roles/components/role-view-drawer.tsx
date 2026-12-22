"use client";

import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { RoleViewForm } from "./role-view-form";
import type { RoleListRow } from "../types";

interface RoleViewDrawerProps {
  role: RoleListRow | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function RoleViewDrawer({
  role,
  open,
  onOpenChange,
}: RoleViewDrawerProps) {
  if (!role) {
    return null;
  }

  return (
    <Drawer
      open={open}
      onOpenChange={onOpenChange}
      swipeDirection="right"
    >
      <DrawerContent className="flex flex-col">
        <DrawerHeader>
          <DrawerTitle>角色详情</DrawerTitle>
          <DrawerDescription>
            查看角色的基本信息。
          </DrawerDescription>
        </DrawerHeader>

        <div className="flex-1 overflow-y-auto px-4 pb-6">
          <RoleViewForm
            key={role.id}
            role={role}
          />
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