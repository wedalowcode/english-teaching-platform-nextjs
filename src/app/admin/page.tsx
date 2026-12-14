export default function AdminPage() {
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">
          工作台
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          欢迎使用英语教学平台
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-lg border bg-white p-6">
          <p className="text-sm text-muted-foreground">
            学员总数
          </p>

          <p className="mt-2 text-2xl font-bold">
            128
          </p>
        </div>

        <div className="rounded-lg border bg-white p-6">
          <p className="text-sm text-muted-foreground">
            教师总数
          </p>

          <p className="mt-2 text-2xl font-bold">
            26
          </p>
        </div>

        <div className="rounded-lg border bg-white p-6">
          <p className="text-sm text-muted-foreground">
            今日课程
          </p>

          <p className="mt-2 text-2xl font-bold">
            18
          </p>
        </div>
      </div>
    </div>
  );
}