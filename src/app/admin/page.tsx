
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import axios from "axios";

import api from "../../services/api";
import type { AdminUser } from "../../types/user";

type UserRole = "HV" | "GV";
type FormMode = "add" | "edit";

type UserForm = {
  taiKhoan: string;
  hoTen: string;
  email: string;
  soDT: string;
  maLoaiNguoiDung: UserRole;
  matKhau: string;
  confirmPassword: string;
};

const emptyForm: UserForm = {
  taiKhoan: "",
  hoTen: "",
  email: "",
  soDT: "",
  maLoaiNguoiDung: "HV",
  matKhau: "",
  confirmPassword: "",
};

function normalizeText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

function getApiError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;

    if (typeof message === "string") {
      return message;
    }
  }

  return "Đã xảy ra lỗi. Vui lòng thử lại.";
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [keyword, setKeyword] = useState("");
  const [role, setRole] = useState("all");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [mode, setMode] = useState<FormMode>("add");
  const [form, setForm] = useState<UserForm>({
    ...emptyForm,
  });

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get<AdminUser[]>(
        "/admin/users"
      );

      setUsers(response.data);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function fetchInitialUsers() {
      try {
        const response = await api.get<AdminUser[]>(
          "/admin/users"
        );

        if (active) {
          setUsers(response.data);
        }
      } catch (err) {
        if (active) {
          setError(getApiError(err));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void fetchInitialUsers();

    return () => {
      active = false;
    };
  }, []);

  const filteredUsers = useMemo(() => {
    const search = normalizeText(keyword);

    return users.filter((user) => {
      const matchesKeyword =
        normalizeText(user.taiKhoan).includes(search) ||
        normalizeText(user.hoTen).includes(search) ||
        normalizeText(user.email).includes(search);

      const matchesRole =
        role === "all" ||
        user.maLoaiNguoiDung === role;

      return matchesKeyword && matchesRole;
    });
  }, [users, keyword, role]);

  function updateForm<K extends keyof UserForm>(
    field: K,
    value: UserForm[K]
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function openAddForm() {
    setMode("add");
    setForm({ ...emptyForm });
    setFormError("");
    setNotice("");
    setShowForm(true);
  }

  function openEditForm(user: AdminUser) {
    const userRole: UserRole =
      user.maLoaiNguoiDung === "GV"
        ? "GV"
        : "HV";

    setMode("edit");
    setForm({
      taiKhoan: user.taiKhoan,
      hoTen: user.hoTen,
      email: user.email,
      soDT: user.soDT || user.soDt || "",
      maLoaiNguoiDung: userRole,
      matKhau: "",
      confirmPassword: "",
    });
    setFormError("");
    setNotice("");
    setShowForm(true);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  function closeForm() {
    if (saving) return;

    setShowForm(false);
    setFormError("");
    setForm({ ...emptyForm });
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (saving) return;

    setFormError("");
    setNotice("");

    if (
      !form.taiKhoan.trim() ||
      !form.hoTen.trim() ||
      !form.email.trim() ||
      !form.soDT.trim() ||
      !form.matKhau
    ) {
      setFormError(
        "Vui lòng nhập đầy đủ thông tin."
      );
      return;
    }

    if (form.matKhau.length < 6) {
      setFormError(
        "Mật khẩu cần ít nhất 6 ký tự."
      );
      return;
    }

    if (
      form.matKhau !== form.confirmPassword
    ) {
      setFormError(
        "Mật khẩu nhập lại không khớp."
      );
      return;
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        form.email.trim()
      )
    ) {
      setFormError("Email không hợp lệ.");
      return;
    }

    if (
      !/^\d{9,11}$/.test(form.soDT.trim())
    ) {
      setFormError(
        "Số điện thoại phải có 9–11 chữ số."
      );
      return;
    }

    if (mode === "edit") {
      const confirmed = window.confirm(
        `Xác nhận cập nhật tài khoản "${form.taiKhoan}"?\n\nLưu ý: thao tác này cũng đặt lại mật khẩu của tài khoản.`
      );

      if (!confirmed) return;
    }

    setSaving(true);

    const payload = {
      hoTen: form.hoTen.trim(),
      email: form.email.trim(),
      soDT: form.soDT.trim(),
      maLoaiNguoiDung: form.maLoaiNguoiDung,
      matKhau: form.matKhau,
    };

    try {
      let message = "";

      if (mode === "add") {
        const response = await api.post<{
          message: string;
        }>("/admin/users", {
          ...payload,
          taiKhoan: form.taiKhoan.trim(),
        });

        message = response.data.message;
      } else {
        const response = await api.put<{
          message: string;
        }>(
          `/admin/users/${encodeURIComponent(
            form.taiKhoan
          )}`,
          payload
        );

        message = response.data.message;
      }

      setShowForm(false);
      setForm({ ...emptyForm });
      setNotice(message);

      await loadUsers();
    } catch (err) {
      setFormError(getApiError(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="admin-users">
      <div className="admin-users__heading">
        <div>
          <h1>Quản lý người dùng</h1>
          <p>
            Xem và quản lý tài khoản học viên,
            giáo vụ trong hệ thống.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddForm}
        >
          + Thêm người dùng
        </button>
      </div>

      {notice && (
        <p
          className="admin-user-notice"
          role="status"
        >
          {notice}
        </p>
      )}

      {showForm && (
        <section className="admin-user-form-box">
          <div className="admin-user-form-box__heading">
            <h2>
              {mode === "add"
                ? "Thêm người dùng mới"
                : `Sửa người dùng: ${form.taiKhoan}`}
            </h2>

            <button
              type="button"
              disabled={saving}
              onClick={closeForm}
            >
              Đóng
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="admin-user-form-grid">
              <label>
                Tài khoản
                <input
                  value={form.taiKhoan}
                  onChange={(event) =>
                    updateForm(
                      "taiKhoan",
                      event.target.value
                    )
                  }
                  disabled={mode === "edit"}
                  required
                />
              </label>

              <label>
                Họ và tên
                <input
                  value={form.hoTen}
                  onChange={(event) =>
                    updateForm(
                      "hoTen",
                      event.target.value
                    )
                  }
                  required
                />
              </label>

              <label>
                Email
                <input
                  type="email"
                  value={form.email}
                  onChange={(event) =>
                    updateForm(
                      "email",
                      event.target.value
                    )
                  }
                  required
                />
              </label>

              <label>
                Số điện thoại
                <input
                  type="tel"
                  value={form.soDT}
                  onChange={(event) =>
                    updateForm(
                      "soDT",
                      event.target.value
                    )
                  }
                  required
                />
              </label>

              <label>
                {mode === "add"
                  ? "Mật khẩu"
                  : "Mật khẩu mới"}
                <input
                  type="password"
                  value={form.matKhau}
                  onChange={(event) =>
                    updateForm(
                      "matKhau",
                      event.target.value
                    )
                  }
                  autoComplete="new-password"
                  minLength={6}
                  required
                />
              </label>

              <label>
                Nhập lại mật khẩu
                <input
                  type="password"
                  value={form.confirmPassword}
                  onChange={(event) =>
                    updateForm(
                      "confirmPassword",
                      event.target.value
                    )
                  }
                  autoComplete="new-password"
                  minLength={6}
                  required
                />
              </label>

              <label>
                Vai trò
                <select
                  value={form.maLoaiNguoiDung}
                  onChange={(event) =>
                    updateForm(
                      "maLoaiNguoiDung",
                      event.target.value as UserRole
                    )
                  }
                >
                  <option value="HV">
                    Học viên
                  </option>
                  <option value="GV">
                    Giáo vụ
                  </option>
                </select>
              </label>

              <label>
                Mã nhóm
                <input value="GP10" disabled />
              </label>
            </div>

            {mode === "edit" && (
              <p className="admin-user-form-warning">
                Lưu ý: API Cybersoft yêu cầu
                mật khẩu khi cập nhật. Mật khẩu
                nhập ở đây sẽ được gửi như mật
                khẩu mới của người dùng.
                Chỉ thao tác với tài khoản
                test được phép quản lý.
              </p>
            )}

            {formError && (
              <p
                className="admin-user-form-error"
                role="alert"
              >
                {formError}
              </p>
            )}

            <div className="admin-user-form-actions">
              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                className="admin-user-form-actions__cancel"
              >
                Hủy
              </button>

              <button
                type="submit"
                disabled={saving}
              >
                {saving
                  ? "Đang lưu..."
                  : mode === "add"
                    ? "Thêm người dùng"
                    : "Lưu thay đổi"}
              </button>
            </div>
          </form>
        </section>
      )}

      <div className="admin-users__toolbar">
        <input
          type="search"
          placeholder="Tìm tài khoản, họ tên, email..."
          value={keyword}
          onChange={(event) =>
            setKeyword(event.target.value)
          }
        />

        <select
          value={role}
          onChange={(event) =>
            setRole(event.target.value)
          }
          aria-label="Lọc theo vai trò"
        >
          <option value="all">
            Tất cả vai trò
          </option>
          <option value="HV">
            Học viên
          </option>
          <option value="GV">
            Giáo vụ
          </option>
        </select>

        <button
          type="button"
          onClick={() => {
            setKeyword("");
            setRole("all");
          }}
        >
          Xóa bộ lọc
        </button>

        <button
          type="button"
          onClick={() => void loadUsers()}
          disabled={loading}
        >
          Làm mới
        </button>
      </div>

      <p className="admin-users__count">
        {loading
          ? "Đang tải..."
          : `${filteredUsers.length} / ${users.length} người dùng`}
      </p>

      {loading && (
        <p>Đang tải danh sách người dùng...</p>
      )}

      {error && (
        <div
          className="error-message"
          role="alert"
        >
          <p>{error}</p>

          <button
            type="button"
            onClick={() => void loadUsers()}
          >
            Thử lại
          </button>
        </div>
      )}

      {!loading && !error && (
        <div className="admin-users__table-wrapper">
          <table className="admin-users__table">
            <thead>
              <tr>
                <th>Tài khoản</th>
                <th>Họ và tên</th>
                <th>Email</th>
                <th>Số điện thoại</th>
                <th>Vai trò</th>
                <th>Thao tác</th>
              </tr>
            </thead>

            <tbody>
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    Không tìm thấy người dùng.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => (
                  <tr key={user.taiKhoan}>
                    <td>{user.taiKhoan}</td>
                    <td>{user.hoTen}</td>
                    <td>{user.email}</td>
                    <td>
                      {user.soDT ||
                        user.soDt ||
                        "—"}
                    </td>
                    <td>
                      {user.maLoaiNguoiDung === "GV"
                        ? "Giáo vụ"
                        : "Học viên"}
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() =>
                          openEditForm(user)
                        }
                      >
                        Sửa
                      </button>

                      <button
                        type="button"
                        disabled
                      >
                        Xóa
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
