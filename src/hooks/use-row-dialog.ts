import { useCallback, useState } from "react";

// 管理行数据弹窗/抽屉的打开状态
// row 为 null 表示新增，传入行数据表示查看或编辑
export function useRowDialog<T>() {
  const [row, setRow] = useState<T | null>(null);
  const [open, setOpen] = useState(false);

  const show = useCallback((next: T | null = null) => {
    setRow(next);
    setOpen(true);
  }, []);

  return { row, open, show, onOpenChange: setOpen };
}
