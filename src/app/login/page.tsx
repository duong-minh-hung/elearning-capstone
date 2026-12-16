
"use client";

import {
  Suspense,
  useState,
  type FormEvent,
} from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import Link from "next/link";
import axios from "axios";

import MainLayout from "../../layouts/MainLayout";
import api from "../../services/api";
import {
  setUser,
  type AuthUser,
} from "../../redux/slices/authSlice";
import type { AppDispatch } from "../../redux/store";

// Form đăng nhập
function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useDispatch<AppDispatch>();

  const registered = searchParams.get("registered") === "1";

  const [taiKhoan, setTaiKhoan] = useState("");
  const [matKhau, setMatKhau] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await api.post<{
        message: string;
        user: AuthUser;
      }>("/auth/login", {
        taiKhoan: taiKhoan.trim(),
        matKhau,
      });

      dispatch(setUser(response.data.user));

      router.replace("/");
      router.refresh();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.message ||
            "Đăng nhập thất bại. Vui lòng thử lại."
        );
      } else {
        setError("Đã xảy ra lỗi không xác định.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <MainLayout>
      <main className="login-page">
        <div className="login-card">
          <div className="login-card__heading">
            <span>CyberSoft E-learning</span>

            <h1>Đăng nhập</h1>

            <p>
              Đăng nhập để tiếp tục hành trình học tập.
            </p>
          </div>

          {registered && (
            <div
              className="login-card__success"
              role="status"
            >
              Đăng ký thành công! Hãy đăng nhập
              bằng tài khoản vừa tạo.
            </div>
          )}

          <form
            className="login-form"
            onSubmit={handleSubmit}
          >
            <div className="login-form__field">
              <label htmlFor="login-account">
                Tài khoản
              </label>

              <input
                id="login-account"
                type="text"
                value={taiKhoan}
                onChange={(e) =>
                  setTaiKhoan(e.target.value)
                }
                placeholder="Nhập tên tài khoản"
                autoComplete="username"
                required
              />
            </div>

            <div className="login-form__field">
              <label htmlFor="login-password">
                Mật khẩu
              </label>

              <input
                id="login-password"
                type="password"
                value={matKhau}
                onChange={(e) =>
                  setMatKhau(e.target.value)
                }
                placeholder="Nhập mật khẩu"
                autoComplete="current-password"
                required
              />
            </div>

            {error && (
              <div
                className="login-form__error"
                role="alert"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="login-form__submit"
            >
              {loading
                ? "Đang đăng nhập..."
                : "Đăng nhập"}
            </button>
          </form>

          <p className="login-card__register">
            Chưa có tài khoản?{" "}
            <Link href="/register">
              Đăng ký ngay
            </Link>
          </p>
        </div>
      </main>
    </MainLayout>
  );
}

// Bọc Suspense để Next.js xử lý useSearchParams
export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="login-page">
          <p>Đang tải trang đăng nhập...</p>
        </main>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
