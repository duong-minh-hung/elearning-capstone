
"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import axios from "axios";

import MainLayout from "../../layouts/MainLayout";
import api from "../../services/api";
import { setUser, type AuthUser } from "../../redux/slices/authSlice";
import type { AppDispatch } from "../../redux/store";

interface EnrolledCourse {
  maKhoaHoc: string;
  tenKhoaHoc: string;
}

interface UserProfile {
  taiKhoan: string;
  hoTen: string;
  email: string;
  soDT?: string;
  soDt?: string;
  maNhom?: string;
  maLoaiNguoiDung?: string;
  chiTietKhoaHocGhiDanh?: EnrolledCourse[];
  khoaHocGhiDanh?: EnrolledCourse[];
}

interface ProfileForm {
  hoTen: string;
  email: string;
  soDT: string;
  matKhau: string;
}

export default function ProfilePage() {
  const router = useRouter();
  const dispatch = useDispatch<AppDispatch>();

  const [profile, setProfile] =
    useState<UserProfile | null>(null);

  const [form, setForm] = useState<ProfileForm>({
    hoTen: "",
    email: "",
    soDT: "",
    matKhau: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadProfile = async () => {
    const response = await api.get<UserProfile>("/profile");
    const data = response.data;

    setProfile(data);
    setForm({
      hoTen: data.hoTen || "",
      email: data.email || "",
      soDT: data.soDT || data.soDt || "",
      matKhau: "",
    });

    return data;
  };

  useEffect(() => {
    let active = true;

    async function fetchProfile() {
      try {
        const response = await api.get<UserProfile>(
          "/profile"
        );

        if (!active) return;

        const data = response.data;

        setProfile(data);
        setForm({
          hoTen: data.hoTen || "",
          email: data.email || "",
          soDT: data.soDT || data.soDt || "",
          matKhau: "",
        });
      } catch (err) {
        if (!active) return;

        if (
          axios.isAxiosError(err) &&
          err.response?.status === 401
        ) {
          router.replace("/login");
          return;
        }

        setError(
          axios.isAxiosError(err)
            ? err.response?.data?.message ||
                "Không thể tải thông tin tài khoản."
            : "Đã xảy ra lỗi không xác định."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    void fetchProfile();

    return () => {
      active = false;
    };
  }, [router]);

  const handleSave = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!form.hoTen.trim() || !form.email.trim()) {
      setError("Vui lòng nhập họ tên và email.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      setError("Email không hợp lệ.");
      return;
    }

    if (!/^\d{9,11}$/.test(form.soDT.trim())) {
      setError("Số điện thoại phải có 9–11 chữ số.");
      return;
    }

    if (!form.matKhau) {
      setError("Vui lòng nhập mật khẩu hiện tại.");
      return;
    }

    setSaving(true);

    try {
      const response = await api.put<{
        message: string;
        user: AuthUser;
      }>("/profile/update", form);

      // Đồng bộ tên hiển thị trên Header.
      dispatch(setUser(response.data.user));

      // Lấy lại dữ liệu thật sau khi cập nhật.
      await loadProfile();

      setEditing(false);
      setMessage(response.data.message);
      router.refresh();
    } catch (err) {
      setError(
        axios.isAxiosError(err)
          ? err.response?.data?.message ||
              "Không thể cập nhật thông tin."
          : "Đã xảy ra lỗi không xác định."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (profile) {
      setForm({
        hoTen: profile.hoTen || "",
        email: profile.email || "",
        soDT: profile.soDT || profile.soDt || "",
        matKhau: "",
      });
    }

    setEditing(false);
    setError("");
  };

  const enrolledCourses =
    profile?.chiTietKhoaHocGhiDanh ||
    profile?.khoaHocGhiDanh ||
    [];

  return (
    <MainLayout>
      <main className="container profile-page">
        <h1>Thông tin cá nhân</h1>

        {loading && <p>Đang tải thông tin tài khoản...</p>}

        {error && (
          <div className="error-message" role="alert">
            <p>{error}</p>
          </div>
        )}

        {message && (
          <p className="profile-success" role="status">
            {message}
          </p>
        )}

        {!loading && profile && (
          <>
            <section className="profile-card">
              <div className="profile-section-heading">
                <h2>Thông tin tài khoản</h2>

                {!editing && (
                  <button
                    type="button"
                    onClick={() => {
                      setMessage("");
                      setError("");
                      setEditing(true);
                    }}
                  >
                    Chỉnh sửa
                  </button>
                )}
              </div>

              {!editing ? (
                <div className="profile-card__grid">
                  <div>
                    <span>Tài khoản</span>
                    <strong>{profile.taiKhoan}</strong>
                  </div>
                  <div>
                    <span>Họ và tên</span>
                    <strong>{profile.hoTen}</strong>
                  </div>
                  <div>
                    <span>Email</span>
                    <strong>{profile.email}</strong>
                  </div>
                  <div>
                    <span>Số điện thoại</span>
                    <strong>
                      {profile.soDT ||
                        profile.soDt ||
                        "Chưa cập nhật"}
                    </strong>
                  </div>
                  <div>
                    <span>Mã nhóm</span>
                    <strong>{profile.maNhom || "—"}</strong>
                  </div>
                  <div>
                    <span>Loại tài khoản</span>
                    <strong>
                      {profile.maLoaiNguoiDung || "—"}
                    </strong>
                  </div>
                </div>
              ) : (
                <form
                  className="profile-edit-form"
                  onSubmit={handleSave}
                >
                  <div className="profile-edit-form__grid">
                    <div className="profile-edit-form__field">
                      <label htmlFor="profile-name">
                        Họ và tên
                      </label>
                      <input
                        id="profile-name"
                        value={form.hoTen}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            hoTen: e.target.value,
                          })
                        }
                        required
                      />
                    </div>

                    <div className="profile-edit-form__field">
                      <label htmlFor="profile-email">
                        Email
                      </label>
                      <input
                        id="profile-email"
                        type="email"
                        value={form.email}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            email: e.target.value,
                          })
                        }
                        required
                      />
                    </div>

                    <div className="profile-edit-form__field">
                      <label htmlFor="profile-phone">
                        Số điện thoại
                      </label>
                      <input
                        id="profile-phone"
                        type="tel"
                        value={form.soDT}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            soDT: e.target.value,
                          })
                        }
                        required
                      />
                    </div>

                    <div className="profile-edit-form__field">
                      <label htmlFor="profile-password">
                        Mật khẩu mới
                      </label>
                      <input
                        id="profile-password"
                        type="password"
                        value={form.matKhau}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            matKhau: e.target.value,
                          })
                        }
                        autoComplete="current-password"
                        required
                      />
                    </div>
                  </div>

                  <p className="profile-edit-form__note">
                    Nhập mật khẩu của tài khoản test để
                    gửi yêu cầu cập nhật. Không thay đổi
                    tên tài khoản hoặc phân quyền.
                  </p>

                  <div className="profile-edit-form__actions">
                    <button
                      type="button"
                      className="profile-edit-form__cancel"
                      onClick={handleCancel}
                      disabled={saving}
                    >
                      Hủy
                    </button>

                    <button
                      type="submit"
                      disabled={saving}
                    >
                      {saving
                        ? "Đang lưu..."
                        : "Lưu thay đổi"}
                    </button>
                  </div>
                </form>
              )}
            </section>

            <section className="profile-courses">
              <h2>Khóa học đã ghi danh</h2>

              {enrolledCourses.length === 0 ? (
                <div className="profile-courses__empty">
                  <p>
                    Bạn chưa có khóa học nào được ghi danh.
                  </p>
                  <Link href="/courses">
                    Khám phá khóa học
                  </Link>
                </div>
              ) : (
                <div className="profile-courses__list">
                  {enrolledCourses.map((course) => (
                    <div
                      className="profile-courses__item"
                      key={course.maKhoaHoc}
                    >
                      <div>
                        <h3>{course.tenKhoaHoc}</h3>
                        <p>Mã: {course.maKhoaHoc}</p>
                      </div>

                      <Link
                        href={`/courses/${encodeURIComponent(
                          course.maKhoaHoc
                        )}`}
                      >
                        Xem chi tiết
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </MainLayout>
  );
}
