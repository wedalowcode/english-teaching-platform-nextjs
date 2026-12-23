"use client";

import {
  createContext,
  useCallback,
  useContext,
} from "react";

import type { ReactNode } from "react";
import type { PermissionCode } from "./constants";

type PermissionContextValue = {
  isSuperAdmin: boolean;
  permissions: PermissionCode[];
};

const PermissionContext =
  createContext<PermissionContextValue>({
    isSuperAdmin: false,
    permissions: [],
  });

export function PermissionProvider({
  value,
  children,
}: {
  value: PermissionContextValue;
  children: ReactNode;
}) {
  return (
    <PermissionContext.Provider value={value}>
      {children}
    </PermissionContext.Provider>
  );
}

export function useCan() {
  const { isSuperAdmin, permissions } =
    useContext(PermissionContext);

  return useCallback(
    (code: PermissionCode) =>
      isSuperAdmin || permissions.includes(code),
    [isSuperAdmin, permissions],
  );
}