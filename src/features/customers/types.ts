// 客户列表数据类型
export type CustomerListRow = {
  id: string;
  name: string;
  phone: string;
  source: string | null;

  // 客户负责人
  ownerId: string | null;
  ownerName: string | null;
  ownerPhone: string | null;
  // 客户创建人
  createdByName: string | null;
  createdAt: Date;
  updatedAt: Date;
};

// 客户负责人候选项
export type CustomerOwnerOption = {
  id: string;
  name: string;
  phone: string | null;
};
