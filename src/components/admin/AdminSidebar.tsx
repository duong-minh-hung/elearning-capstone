
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const menuItems = [
  {
    label: "Tổng quan",
    href: "/admin",
  },
  {
    label: "Quản lý người dùng",
    href: "/admin/users",
  },
  {
    label: "Quản lý khóa học",
    href: "/admin/courses",
  },
];

export default function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="admin-sidebar">
      <h2>Quản trị hệ thống</h2>

      <nav className="admin-sidebar__nav">
        {menuItems.map((item) => {
          const isActive =
            item.href === "/admin"
              ? pathname === "/admin"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={
                isActive
                  ? "admin-sidebar__link active"
                  : "admin-sidebar__link"
              }
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <Link
        href="/"
        className="admin-sidebar__back"
      >
        ← Về trang chủ
      </Link>
    </aside>
  );
}
