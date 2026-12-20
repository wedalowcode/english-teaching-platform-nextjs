"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

import { signIn } from "@/features/auth/auth-client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

// 1. 定义登录表单校验规则
const loginSchema = z.object({
  email: z
    .string()
    .min(1, "请输入邮箱")
    .pipe(z.email("请输入正确的邮箱格式")),

  password: z
    .string()
    .min(1, "请输入密码"),
});

// 2. 根据 Zod Schema 推导 TypeScript 类型
type LoginFormValues = z.infer<typeof loginSchema>;

// 3. 定义登录错误提示
function getLoginErrorMessage(error: {
  code?: string;
  status?: number;
}) {
  // 账号或密码错误
  if (
    error.code === "INVALID_EMAIL_OR_PASSWORD" ||
    error.status === 401
  ) {
    return "邮箱或密码错误，请重新输入";
  }

  // 登录请求被限流
  if (error.status === 429) {
    return "尝试次数过多，请稍后再试";
  }

  // 账号被禁用
  if (error.status === 403) {
    return "账号当前不可用，请联系系统管理员";
  }

  // 其他错误
  return "登录失败，请稍后重试";
}

export default function LoginForm() {
  const router = useRouter();

  const [serverError, setServerError] = useState("");

  // 初始化 React Hook Form
  const {
    register,
    handleSubmit,
    formState: {
      errors,
      isSubmitting,
    },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),

    defaultValues: {
      email: "",
      password: "",
    },
  });

  // 提交登录
  const onSubmit = async (values: LoginFormValues) => {
    setServerError("");

    try {
      const { error } = await signIn.email({
        email: values.email,
        password: values.password,
      });

      if (error) {
        setServerError(
          getLoginErrorMessage({
            code: error.code,
            status: error.status,
          })
        );

        return;
      }

      // 登录成功，进入后台首页
      router.replace("/admin");
      router.refresh();
    } catch {
      setServerError("登录失败，请检查网络后重试");
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
      <Card className="w-full max-w-md shadow-sm">
        <CardHeader className="space-y-2 text-center">
          <CardTitle className="text-2xl">
            英语教学平台
          </CardTitle>

          <CardDescription>
            欢迎登录后台管理系统
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="space-y-5"
          >
            {/* 邮箱 */}
            <div className="space-y-2">
              <Label htmlFor="email">
                登录邮箱
              </Label>

              <Input
                id="email"
                type="email"
                placeholder="请输入邮箱"
                autoComplete="username"
                {...register("email")}
                aria-invalid={!!errors.email}
              />

              {errors.email && (
                <p className="text-sm text-red-500">
                  {errors.email.message}
                </p>
              )}
            </div>

            {/* 密码 */}
            <div className="space-y-2">
              <Label htmlFor="password">
                登录密码
              </Label>

              <Input
                id="password"
                type="password"
                placeholder="请输入密码"
                autoComplete="current-password"
                {...register("password")}
                aria-invalid={!!errors.password}
              />

              {errors.password && (
                <p className="text-sm text-red-500">
                  {errors.password.message}
                </p>
              )}
            </div>

            {/* 服务端错误 */}
            {serverError && (
              <p
                role="alert"
                className="text-sm text-red-500"
              >
                {serverError}
              </p>
            )}

            {/* 登录按钮 */}
            <Button
              type="submit"
              className="w-full"
              disabled={isSubmitting}
            >
              {isSubmitting ? "正在登录..." : "登 录"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            账号由系统管理员统一开通
          </p>
        </CardContent>
      </Card>
    </main>
  );
}