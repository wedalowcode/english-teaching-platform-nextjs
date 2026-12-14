type UserDetailPageProps = {
  params: Promise<{
    id: string;
  }>;
};
export const instant = false
export default async function UserDetailPage({
  params,
}: UserDetailPageProps) {
  const { id } = await params;

  return (
    <div>
      <h1>用户详情</h1>
      <p>当前用户 ID：{id}</p>
    </div>
  );
}