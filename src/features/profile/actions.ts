"use server";

import { logError } from "@/lib/log-error";
import { prisma } from "@/lib/prisma";

import { requireUser } from "@/features/auth/session";

import { profileSchema } from "@/features/profile/schema";

export async function updateProfileAction(input: unknown) {
  // 先验证当前用户
  // redirect() 不能被普通 catch 捕获
  const user = await requireUser();

  // 服务端校验输入
  const parsed = profileSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message:
        parsed.error.issues[0]?.message ??
        "提交信息不合法",
    };
  }

  try {
    const { name, phone } = parsed.data;

    await prisma.user.update({
      where: {
        id: user.id,
      },
      data: {
        name,
        phone: phone || null,
      },
    });

    return {
      success: true,
      message: "个人资料修改成功",
    };
  } catch (error) {
    // 到这里仍无法识别，说明是未知异常
    const errorId = logError("updateProfileAction", error);

    return {
      success: false,
      message: `个人资料修改失败，请稍后重试（错误编号：${errorId}）`,
    };
  }
}