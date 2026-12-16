
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import axios from "axios";

import MainLayout from "../../layouts/MainLayout";
import api from "../../services/api";

interface RegisterForm {
  taiKhoan: string;
  matKhau: string;
  confirmPassword: string;
  hoTen: string;
  email: string;
  soDT: string;
}

const initialForm: RegisterForm = {
  taiKhoan: "",
  matKhau: "",
  confirmPassword: "",
  hoTen: "",
  email: "",
  soDT: "",
};

export default function RegisterPage() {
  const router = useRouter();

  const [form, setForm] = useState<RegisterForm>(
    initialForm
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (
    field: keyof RegisterForm,
    value: string
  ) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));

    setError("");
  };

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setError("");

    if (form.taiKhoan.trim().length < 4) {
      setError("Tài khoản phải có ít nhất 4 ký tự.");
      return;
    }

    if (form.matKhau.length < 6) {
      setError("Mật khẩu phải có ít nhất 6 ký tự.");
      return;
    }

    if (form.matKhau !== form.confirmPassword) {
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }

    if (
      !form.hoTen.trim() ||
      !form.email.trim() ||
      !form.soDT.trim()
    ) {
      setError("Vui lòng nhập đầy đủ thông tin.");
      return;
    }

    if (!/^\d{9,11}$/.test(form.soDT.trim())) {
      setError("Số điện thoại phải gồm 9–11 chữ số.");
      return;
    }

    setLoading(true);

    try {
      await api.post("/auth/register", {
        taiKhoan: form.taiKhoan.trim(),
        matKhau: form.matKhau,
        hoTen: form.hoTen.trim(),
        email: form.email.trim(),
        soDT: form.soDT.trim(),
      });

      router.push("/login?registered=1");
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.message ||
            "Đăng ký thất bại. Vui lòng thử lại."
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
      <main className="register-page">
        <div className="register-card">
          <div className="register-card__heading">
            <span>CyberSoft E-learning</span>
            <h1>Đăng ký tài khoản</h1>
            <p>
              Tạo tài khoản để bắt đầu hành trình
              học lập trình của bạn.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="register-form"
          >
            <div className="register-form__field">
              <label htmlFor="taiKhoan">
                Tài khoản *
              </label>

              <input
                id="taiKhoan"
                type="text"
                placeholder="Nhập tài khoản"
                value={form.taiKhoan}
                onChange={(e) =>
                  handleChange("taiKhoan", e.target.value)
                }
                minLength={4}
                autoComplete="username"
                required
              />
            </div>

            <div className="register-form__row">
              <div className="register-form__field">
                <label htmlFor="matKhau">
                  Mật khẩu *
                </label>

                <input
                  id="matKhau"
                  type="password"
                  placeholder="Ít nhất 6 ký tự"
                  value={form.matKhau}
                  onChange={(e) =>
                    handleChange("matKhau", e.target.value)
                  }
                  minLength={6}
                  autoComplete="new-password"
                  required
                />
              </div>

              <div className="register-form__field">
                <label htmlFor="confirmPassword">
                  Xác nhận mật khẩu *
                </label>

                <input
                  id="confirmPassword"
                  type="password"
                  placeholder="Nhập lại mật khẩu"
                  value={form.confirmPassword}
                  onChange={(e) =>
                    handleChange(
                      "confirmPassword",
                      e.target.value
                    )
                  }
                  autoComplete="new-password"
                  required
                />
              </div>
            </div>

            <div className="register-form__field">
              <label htmlFor="hoTen">
                Họ và tên *
              </label>

              <input
                id="hoTen"
                type="text"
                placeholder="Nhập họ và tên"
                value={form.hoTen}
                onChange={(e) =>
                  handleChange("hoTen", e.target.value)
                }
                autoComplete="name"
                required
              />
            </div>

            <div className="register-form__field">
              <label htmlFor="email">
                Email *
              </label>

              <input
                id="email"
                type="email"
                placeholder="example@gmail.com"
                value={form.email}
                onChange={(e) =>
                  handleChange("email", e.target.value)
                }
                autoComplete="email"
                required
              />
            </div>

            <div className="register-form__field">
              <label htmlFor="soDT">
                Số điện thoại *
              </label>

              <input
                id="soDT"
                type="tel"
                placeholder="Nhập số điện thoại"
                value={form.soDT}
                onChange={(e) =>
                  handleChange("soDT", e.target.value)
                }
                autoComplete="tel"
                inputMode="numeric"
                pattern="[0-9]{9,11}"
                required
              />
            </div>

            {error && (
              <div
                className="register-form__error"
                role="alert"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              className="register-form__submit"
              disabled={loading}
            >
              {loading
                ? "Đang đăng ký..."
                : "Đăng ký tài khoản"}
            </button>
          </form>

          <p className="register-card__login">
            Đã có tài khoản?{" "}
            <Link href="/login">Đăng nhập ngay</Link>
          </p>
        </div>
      </main>
    </MainLayout>
  );
}
