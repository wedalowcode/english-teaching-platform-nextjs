import { prisma } from "../src/lib/prisma";

async function main() {
  console.log("========== 1. 查询客户列表 ==========");

  const customers = await prisma.customer.findMany({
    orderBy: {
      createdAt: "desc",
    },
  });

  console.log(`当前共有 ${customers.length} 条客户记录：`);

  console.table(
    customers.map((customer) => ({
      ...customer,
      id: customer.id.toString(),
    }))
  );

  console.log("========== 2. 新增客户 ==========");

  const newCustomer = await prisma.customer.create({
    data: {
      name: "Prisma 测试客户",
      phone: `139${Date.now()}`,
      source: "教程测试",
    },
  });

  console.log("新增成功：");
  console.log({
    ...newCustomer,
    id: newCustomer.id.toString(),
  });

  console.log("========== 3. 根据 ID 查询客户 ==========");

  const customer = await prisma.customer.findUnique({
    where: {
      id: newCustomer.id,
    },
  });

  console.log("查询结果：");
  console.log(
    customer
      ? {
          ...customer,
          id: customer.id.toString(),
        }
      : "没有找到客户"
  );

  console.log("========== 4. 修改客户 ==========");

  const updatedCustomer = await prisma.customer.update({
    where: {
      id: newCustomer.id,
    },
    data: {
      source: "教程测试-已修改",
    },
  });

  console.log("修改成功：");
  console.log({
    ...updatedCustomer,
    id: updatedCustomer.id.toString(),
  });

  console.log("========== 5. 删除客户 ==========");

  const deletedCustomer = await prisma.customer.delete({
    where: {
      id: newCustomer.id,
    },
  });

  console.log("删除成功：");
  console.log({
    id: deletedCustomer.id.toString(),
    name: deletedCustomer.name,
  });
}

main()
  .catch((error) => {
    console.error("数据库操作失败：", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });