import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="min-h-screen bg-gray-50 p-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              英语教学平台
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              欢迎使用英语教学管理系统
            </p>
          </div>

          <Button>进入用户管理</Button>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="rounded-xl border bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">学员总数</p>
            <p className="mt-3 text-3xl font-bold">128</p>
          </div>

          <div className="rounded-xl border bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">教师总数</p>
            <p className="mt-3 text-3xl font-bold">26</p>
          </div>

          <div className="rounded-xl border bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">今日课程</p>
            <p className="mt-3 text-3xl font-bold">18</p>
          </div>
        </div>
      </div>
    </main>
  );
}