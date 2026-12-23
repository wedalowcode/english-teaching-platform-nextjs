"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { PERMISSION_GROUPS } from "@/features/permissions/constants";

import type { PermissionCode } from "@/features/permissions/constants";

import { useCan } from "@/features/permissions/provider";

import { saveRolePermissionsAction } from "../actions";

import { DATA_SCOPE_RESOURCES } from "@/features/permissions/data-scope-constants";

import type {
  DataResource,
  DataScope,
} from "@/features/permissions/data-scope-constants";
// 页面组件参数
type RolePermissionFormProps = {
  roleId: string;
  roleName: string;
  roleCode: string;
  isSystem: boolean;
  initialPermissions: PermissionCode[];
  initialDataScopes: {
    resource: DataResource;
    scope: DataScope;
  }[];
};

export function RolePermissionForm({
  roleId,
  roleName,
  roleCode,
  isSystem,
  initialPermissions,
  initialDataScopes,
}: RolePermissionFormProps) {
  const router = useRouter();
  const can = useCan();

  // 系统角色只读
  const readOnly = isSystem;

  // 只有拥有分配权限权限的用户可以编辑
  const editable = !readOnly && can("role:assign_permission");

  // 当前选择的权限
  const [selectedPermissions, setSelectedPermissions] = useState(
    () => new Set<PermissionCode>(initialPermissions),
  );

  // 当前选择的数据范围
  const [selectedDataScopes, setSelectedDataScopes] =
    useState(initialDataScopes);

  // 保存状态
  const [saving, setSaving] = useState(false);

  // 离开确认弹窗
  const [leaveDialogOpen, setLeaveDialogOpen] = useState(false);

  // 判断当前选择是否与服务端初始数据不同
  const isDirty = useMemo(() => {
    if (!editable) {
      return false;
    }

    const currentPermissions = [...selectedPermissions].sort();

    const originalPermissions = [...initialPermissions].sort();

    const permissionChanged =
      currentPermissions.join(",") !== originalPermissions.join(",");

    const currentScopes = [...selectedDataScopes].sort((a, b) =>
      a.resource.localeCompare(b.resource),
    );

    const originalScopes = [...initialDataScopes].sort((a, b) =>
      a.resource.localeCompare(b.resource),
    );

    const scopeChanged =
      JSON.stringify(currentScopes) !== JSON.stringify(originalScopes);

    return permissionChanged || scopeChanged;
  }, [
    selectedPermissions,
    initialPermissions,
    selectedDataScopes,
    initialDataScopes,
    editable,
  ]);

  // 切换单个权限
  function handleTogglePermission(
    permission: PermissionCode,
    checked: boolean | "indeterminate",
  ) {
    if (!editable || saving) {
      return;
    }

    setSelectedPermissions((current) => {
      const next = new Set(current);

      if (checked === true) {
        next.add(permission);
      } else {
        next.delete(permission);
      }

      return next;
    });
  }

  // 切换整个权限模块
  function handleToggleGroup(
    permissions: readonly {
      readonly code: PermissionCode;
      readonly label: string;
    }[],
    checked: boolean | "indeterminate",
  ) {
    if (!editable || saving) {
      return;
    }

    setSelectedPermissions((current) => {
      const next = new Set(current);

      for (const permission of permissions) {
        if (checked === true) {
          next.add(permission.code);
        } else {
          next.delete(permission.code);
        }
      }

      return next;
    });
  }

  // 保存权限
  async function handleSave() {
    if (!isDirty || !editable || saving) {
      return;
    }

    setSaving(true);

    try {
      const initialSet = new Set(initialPermissions);

      // 本次新增的权限
      const add = [...selectedPermissions].filter(
        (code) => !initialSet.has(code),
      );

      // 本次移除的权限
      const remove = initialPermissions.filter(
        (code) => !selectedPermissions.has(code),
      );

      const result = await saveRolePermissionsAction(roleId, {
        add,
        remove,
        dataScopes: selectedDataScopes,
      });

      if (!result.success) {
        toast.error(result.message);
        return;
      }

      toast.success(result.message || "权限保存成功");

      // 重新获取服务端数据
      router.refresh();
    } catch {
      toast.error("保存权限失败，请稍后重试");
    } finally {
      setSaving(false);
    }
  }

  // 恢复初始权限
  function handleReset() {
    setSelectedPermissions(new Set(initialPermissions));

    setSelectedDataScopes(initialDataScopes);
  }

  // 浏览器关闭或刷新时提示
  useEffect(() => {
    if (!isDirty) {
      return;
    }

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      // 现代浏览器只要调用 preventDefault 就会弹出原生离开确认
      event.preventDefault();
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [isDirty]);

  // 返回角色列表
  function handleBack() {
    if (isDirty) {
      setLeaveDialogOpen(true);
      return;
    }

    router.push("/admin/roles");
  }

  return (
    <div className="space-y-6">
      {/* 页面标题和操作 */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold">{roleName} - 权限分配</h2>

          <p className="mt-1 text-sm text-muted-foreground">
            角色编码：{roleCode}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isDirty && <Badge variant="secondary">有未保存的修改</Badge>}

          <Button variant="outline" onClick={handleBack} disabled={saving}>
            返回角色列表
          </Button>

          {editable && (
            <>
              <Button
                variant="outline"
                onClick={handleReset}
                disabled={!isDirty || saving}
              >
                恢复
              </Button>

              <Button onClick={handleSave} disabled={!isDirty || saving}>
                {saving ? "保存中..." : "保存权限"}
              </Button>
            </>
          )}
        </div>
      </div>

      {/* 系统角色提示 */}
      {readOnly && (
        <Alert>
          <AlertTitle>系统角色</AlertTitle>

          <AlertDescription>
            超级管理员拥有全部权限，权限由系统自动授予，
            不需要在数据库中保存权限记录，也不能在此修改。
          </AlertDescription>
        </Alert>
      )}

      {/* 权限分组 */}
      <div className="space-y-4">
        {PERMISSION_GROUPS.map((group) => {
          const codes = group.permissions.map((item) => item.code);

          // 系统角色展示全部选中
          const selectedCount = readOnly
            ? codes.length
            : codes.filter((code) => selectedPermissions.has(code)).length;

          const allSelected = selectedCount === codes.length;

          const partiallySelected =
            selectedCount > 0 && selectedCount < codes.length;

          return (
            <Card key={group.label}>
              <CardHeader>
                <CardTitle>{group.label}</CardTitle>

                <CardDescription>
                  已选 {selectedCount} / {codes.length}
                </CardDescription>

                <CardAction>
                  <Label className="flex items-center gap-2">
                    <Checkbox
                      checked={allSelected}
                      indeterminate={partiallySelected}
                      disabled={!editable || saving}
                      onCheckedChange={(checked) =>
                        handleToggleGroup(group.permissions, checked)
                      }
                    />
                    全选
                  </Label>
                </CardAction>
              </CardHeader>

              <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {group.permissions.map((permission) => (
                  <Label
                    key={permission.code}
                    className="flex items-center gap-2"
                  >
                    <Checkbox
                      checked={
                        readOnly || selectedPermissions.has(permission.code)
                      }
                      disabled={!editable || saving}
                      onCheckedChange={(checked) =>
                        handleTogglePermission(permission.code, checked)
                      }
                    />

                    {permission.label}
                  </Label>
                ))}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* 数据范围 */}
      <div className="space-y-4">
        {DATA_SCOPE_RESOURCES.map((resource) => {
          const currentScope =
            selectedDataScopes.find(
              (item) => item.resource === resource.resource,
            )?.scope ?? "SELF";

          return (
            <Card key={resource.resource}>
              <CardHeader>
                <CardTitle>{resource.label}</CardTitle>

                <CardDescription>
                  配置该角色在此业务模块中的数据访问范围。
                </CardDescription>
              </CardHeader>

              <CardContent>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <Label htmlFor={`scope-${resource.resource}`}>数据范围</Label>

                  <select
                    id={`scope-${resource.resource}`}
                    value={currentScope}
                    disabled={!editable || saving}
                    onChange={(event) => {
                      const scope = event.target.value as DataScope;

                      setSelectedDataScopes((current) => {
                        const exists = current.some(
                          (item) => item.resource === resource.resource,
                        );

                        if (exists) {
                          return current.map((item) =>
                            item.resource === resource.resource
                              ? { ...item, scope }
                              : item,
                          );
                        }

                        return [
                          ...current,
                          {
                            resource: resource.resource,
                            scope,
                          },
                        ];
                      });
                    }}
                    className="h-9 w-full rounded-md border bg-background px-3 text-sm sm:w-48"
                  >
                    <option value="SELF">仅本人</option>

                    <option value="ALL">全部</option>
                  </select>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* 离开页面确认 */}
      <AlertDialog open={leaveDialogOpen} onOpenChange={setLeaveDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>放弃未保存的修改？</AlertDialogTitle>

            <AlertDialogDescription>
              当前页面存在尚未保存的权限修改。 如果离开页面，这些修改将会丢失。
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel>继续编辑</AlertDialogCancel>

            <AlertDialogAction onClick={() => router.push("/admin/roles")}>
              放弃修改并离开
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
