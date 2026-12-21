"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { Button } from "@/components/ui/button";

import {
  authClient,
} from "@/features/auth/auth-client";

import {
  ProfileDialog,
} from "@/features/profile/components/profile-dialog";

import {
  ChangePasswordDialog,
} from "@/features/profile/components/change-password-dialog";

type UserMenuProps = {
  name: string;
  email: string;
  phone: string | null;
};

export function UserMenu({
  name,
  email,
  phone,
}: UserMenuProps) {
  const router = useRouter();

  const [profileOpen, setProfileOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // 展示用名称和头像文字（取首字，没有头像图片时使用）
  const displayName = name || email;
  const avatarText =
    displayName.trim().charAt(0).toUpperCase() || "?";

  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      const result = await authClient.signOut();

      if (result.error) {
        toast.error(
          result.error.message || "退出登录失败"
        );
        return;
      }

      router.replace("/login");
      router.refresh();
    } catch (error) {
      console.error("退出登录失败：", error);

      toast.error("退出登录失败，请稍后重试");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              className="h-9 gap-2 px-2"
            />
          }
        >
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-medium text-primary-foreground">
            {avatarText}
          </span>

          <span className="max-w-32 truncate">
            {displayName}
          </span>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuGroup>
            <DropdownMenuLabel>
              <div className="flex flex-col">
                <span className="truncate">{name}</span>

                <span className="text-xs text-muted-foreground font-normal">
                  {email}
                </span>
              </div>
            </DropdownMenuLabel>

            <DropdownMenuSeparator />

            <DropdownMenuItem
              onClick={() => setProfileOpen(true)}
            >
              个人资料
            </DropdownMenuItem>

            <DropdownMenuItem
              onClick={() => setPasswordOpen(true)}
            >
              修改密码
            </DropdownMenuItem>
          </DropdownMenuGroup>

          <DropdownMenuSeparator />

          <DropdownMenuItem
            disabled={loggingOut}
            onClick={handleLogout}
            className="text-destructive focus:text-destructive"
          >
            {loggingOut ? "退出中..." : "退出登录"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ProfileDialog
        open={profileOpen}
        onOpenChange={setProfileOpen}
        name={name}
        phone={phone}
      />

      <ChangePasswordDialog
        open={passwordOpen}
        onOpenChange={setPasswordOpen}
      />
    </>
  );
}