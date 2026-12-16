"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";

import api from "../services/api";
import {
  setUser,
  clearUser,
  finishChecking,
  type AuthUser,
} from "../redux/slices/authSlice";
import type { AppDispatch, RootState } from "../redux/store";

export default function Header() {
  const router = useRouter();
  const dispatch = useDispatch<AppDispatch>();

  const { user, checking } = useSelector((state: RootState) => state.auth);

  useEffect(() => {
    let active = true;

    async function checkSession() {
      try {
        const response = await api.get<{
          user: AuthUser | null;
        }>("/auth/session");

        if (!active) return;

        if (response.data.user) {
          dispatch(setUser(response.data.user));
        } else {
          dispatch(clearUser());
        }
      } catch {
        if (active) {
          dispatch(finishChecking());
        }
      }
    }

    void checkSession();

    return () => {
      active = false;
    };
  }, [dispatch]);

  const handleLogout = async () => {
    try {
      await api.post("/auth/logout");

      dispatch(clearUser());
      router.replace("/");
      router.refresh();
    } catch {
      alert("Đăng xuất thất bại. Vui lòng thử lại.");
    }
  };

  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Link href="/" className="site-header__logo">
          <span className="site-header__logo-icon">C</span>

          <span>
            CyberSoft
            <small>E-learning</small>
          </span>
        </Link>

        <nav className="site-header__nav" aria-label="Điều hướng chính">
          <Link href="/">Trang chủ</Link>
          <Link href="/courses">Danh sách khóa học</Link>
        </nav>

        <div className="site-header__actions">
          {checking ? (
            <span className="site-header__checking">Đang kiểm tra...</span>
          ) : user ? (
            <>
              <Link href="/profile" className="site-header__username">
                Xin chào, {user.hoTen || user.taiKhoan}
              </Link>

              <button
                type="button"
                className="site-header__logout"
                onClick={handleLogout}
              >
                Đăng xuất
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="site-header__login">
                Đăng nhập
              </Link>

              <Link href="/register" className="site-header__register">
                Đăng ký
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
