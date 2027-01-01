import { redirect } from "next/navigation";

import type { z } from "zod";

type RawSearchParams = Record<
  string,
  string | string[] | undefined
>;

type ListParams = {
  page: number;
  pageSize: number;
};

type LoadListPageOptions<TSchema extends z.ZodType<ListParams>, TRow> = {
  searchParams: Promise<RawSearchParams>;
  schema: TSchema;
  // 列表页路由，用于页码超出范围时重定向
  path: string;
  fetchList: (
    params: z.output<TSchema>,
  ) => Promise<{ rows: TRow[]; total: number }>;
};

// 列表页公共逻辑：校验 URL 参数、查询当前页数据、修正越界页码
export async function loadListPage<
  TSchema extends z.ZodType<ListParams>,
  TRow,
>({
  searchParams,
  schema,
  path,
  fetchList,
}: LoadListPageOptions<TSchema, TRow>) {
  // 读取 URL 参数
  const rawParams = await searchParams;

  // 校验查询参数，不合法时使用默认条件
  const parsed = schema.safeParse(rawParams);

  const params = parsed.success ? parsed.data : schema.parse({});

  // 查询当前页数据和总记录数
  const { rows, total } = await fetchList(params);

  // 计算总页数
  const totalPages = Math.max(
    1,
    Math.ceil(total / params.pageSize),
  );

  // 当前页超过总页数时修正 URL
  if (params.page > totalPages) {
    const query = new URLSearchParams();

    // 保留原来的搜索、筛选和排序参数
    for (const [key, value] of Object.entries(rawParams)) {
      if (Array.isArray(value)) {
        value.forEach((item) => {
          query.append(key, item);
        });
      } else if (value !== undefined) {
        query.set(key, value);
      }
    }

    query.set("page", String(totalPages));

    redirect(`${path}?${query.toString()}`);
  }

  return {
    params,
    rows,
    total,
  };
}
