
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Suspense } from "react";

import StoreProvider from "../redux/StoreProvider";
import "../styles/globals.scss";

export const metadata: Metadata = {
  title: "CyberSoft E-learning",
  description: "Website quản lý và đăng ký khóa học",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="vi">
      <body>
        <Suspense fallback={<p>Đang tải ứng dụng...</p>}>
          <StoreProvider>{children}</StoreProvider>
        </Suspense>
      </body>
    </html>
  );
}
