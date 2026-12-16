
import type { ReactNode } from "react";

import Header from "../components/Header";
import Footer from "../components/Footer";

interface MainLayoutProps {
  children: ReactNode;
}

export default function MainLayout({
  children,
}: MainLayoutProps) {
  return (
    <div className="main-layout">
      <Header />

      <div className="main-layout__content">
        {children}
      </div>

      <Footer />
    </div>
  );
}
