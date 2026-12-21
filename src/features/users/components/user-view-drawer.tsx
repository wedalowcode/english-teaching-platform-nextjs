"use client";

import { UserViewForm } from "./user-view-form";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";

type UserViewDrawerProps = {
  user: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    status: "active" | "disabled";
  } | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function UserViewDrawer({
  user,
  open,
  onOpenChange,
}: UserViewDrawerProps) {
  if (!user) return null;

  return (
    <Drawer
      open={open}
      onOpenChange={onOpenChange}
      // 默认从底部弹出，详情改用右侧抽屉
      swipeDirection="right"
    >
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>用户详情</DrawerTitle>
          <DrawerDescription>
            查看用户基本信息
          </DrawerDescription>
        </DrawerHeader>

        <div className="flex-1 overflow-y-auto px-4 pb-6">
          <UserViewForm key={user.id} user={user} />
        </div>

        <DrawerFooter className="border-t">
          {/* DrawerClose 会自动调用 onOpenChange(false) */}
          <DrawerClose
            render={<Button variant="outline" />}
          >
            关闭
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}