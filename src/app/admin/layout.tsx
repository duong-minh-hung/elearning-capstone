
import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";

import MainLayout from "../../layouts/MainLayout";
import AdminSidebar from "../../components/admin/AdminSidebar";
import { checkAdminAccess } from "../../lib/admin-auth";

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const access = await checkAdminAccess();

  // Chưa đăng nhập hoặc phiên đăng nhập hết hạn.
  if (access.status === "unauthenticated") {
    redirect("/login");
  }

  // Đã đăng nhập nhưng không có quyền quản trị.
  if (access.status === "forbidden") {
    redirect("/");
  }

  // Không xác minh được quyền vì API đang lỗi.
  if (access.status === "unavailable") {
    return (
      <MainLayout>
        <main
          className="container"
          style={{
            paddingTop: "60px",
            paddingBottom: "100px",
            textAlign: "center",
          }}
        >
          <h1>Chưa thể xác minh quyền truy cập</h1>

          <p style={{ marginTop: "16px" }}>
            Không thể kết nối đến hệ thống xác thực
            Cybersoft. Vui lòng thử lại khi kết nối
            ổn định.
          </p>

          <Link
            href="/"
            style={{
              display: "inline-block",
              marginTop: "24px",
              color: "#2563eb",
            }}
          >
            ← Quay về trang chủ
          </Link>
        </main>
      </MainLayout>
    );
  }

  // Chỉ tài khoản GV đã được xác minh mới tới đây.
  return (
    <MainLayout>
      <div className="admin-layout">
        <AdminSidebar />

        <main className="admin-content">
          {children}
        </main>
      </div>
    </MainLayout>
  );
}
