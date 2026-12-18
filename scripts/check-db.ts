import { prisma } from "../src/lib/prisma";

async function main() {
  const customers = await prisma.customer.findMany();

  console.log("PostgreSQL 数据库连接成功！");
  console.log(`当前查询到 ${customers.length} 条客户记录：`);

  console.table(
    customers.map((customer) => ({
      ...customer,
      id: customer.id.toString(),
    }))
  );
}

main()
  .catch((error) => {
    console.error("数据库连接或查询失败：", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });