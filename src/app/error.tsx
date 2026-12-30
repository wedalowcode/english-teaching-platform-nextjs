"use client";

export default function RootError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center gap-4 p-6">
      <div className="text-lg font-semibold">
        页面暂时无法正常加载
      </div>

      <p className="text-sm text-muted-foreground">
        系统遇到了意外问题，请稍后重试。
      </p>

      {error.digest && (
        <p className="text-xs text-muted-foreground">
          错误编号：{error.digest}
        </p>
      )}

      <button
        type="button"
        onClick={retry}
        className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground hover:opacity-90"
      >
        重新加载
      </button>
    </div>
  );
}
