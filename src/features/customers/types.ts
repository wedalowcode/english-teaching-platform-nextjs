// 客户列表数据类型
export type CustomerListRow = {
  // BigInt 转换为字符串后传给客户端
  id: string;

  name: string;

  phone: string;

  source: string | null;

  // 客户负责人
  ownerName: string | null;

  createdAt: Date;

  updatedAt: Date;
};

// 客户负责人候选项
export type CustomerOwnerOption = {
  id: string;
  name: string;
  phone: string | null;
};