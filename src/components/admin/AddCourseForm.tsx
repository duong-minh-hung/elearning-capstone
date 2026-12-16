
"use client";

import {
  useState,
  type FormEvent,
} from "react";
import axios from "axios";

import api from "../../services/api";

export interface CourseCategoryOption {
  maDanhMucKhoahoc: string;
  tenDanhMucKhoaHoc: string;
}

interface AddCourseFormProps {
  categories: CourseCategoryOption[];
  onSuccess: (message: string) => Promise<void>;
  onCancel: () => void;
}

type FormData = {
  maKhoaHoc: string;
  tenKhoaHoc: string;
  maDanhMucKhoaHoc: string;
  hinhAnh: string;
  moTa: string;
};

const initialForm: FormData = {
  maKhoaHoc: "",
  tenKhoaHoc: "",
  maDanhMucKhoaHoc: "",
  hinhAnh: "",
  moTa: "",
};

export default function AddCourseForm({
  categories,
  onSuccess,
  onCancel,
}: AddCourseFormProps) {
  const [form, setForm] = useState<FormData>({
    ...initialForm,
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function updateField(
    field: keyof FormData,
    value: string
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (saving) return;

    setError("");

    const {
      maKhoaHoc,
      tenKhoaHoc,
      maDanhMucKhoaHoc,
      hinhAnh,
      moTa,
    } = form;

    if (
      !maKhoaHoc.trim() ||
      !tenKhoaHoc.trim() ||
      !maDanhMucKhoaHoc ||
      !hinhAnh.trim() ||
      !moTa.trim()
    ) {
      setError("Vui lòng nhập đầy đủ thông tin.");
      return;
    }

    setSaving(true);

    try {
      const response = await api.post<{
        message: string;
        maKhoaHoc: string;
      }>("/admin/courses", {
        maKhoaHoc: maKhoaHoc.trim(),
        tenKhoaHoc: tenKhoaHoc.trim(),
        maDanhMucKhoaHoc,
        hinhAnh: hinhAnh.trim(),
        moTa: moTa.trim(),
      });

      await onSuccess(response.data.message);
    } catch (err) {
      const message = axios.isAxiosError(err)
        ? err.response?.data?.message
        : null;

      setError(
        typeof message === "string"
          ? message
          : "Không thể thêm khóa học."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="admin-course-form-box">
      <div className="admin-course-form-box__heading">
        <div>
          <h2>Thêm khóa học mới</h2>
          <p>
            Thông tin sẽ được lưu vào nhóm GP10.
          </p>
        </div>

        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
        >
          Đóng
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="admin-course-form-grid">
          <label>
            Mã khóa học
            <input
              value={form.maKhoaHoc}
              onChange={(event) =>
                updateField(
                  "maKhoaHoc",
                  event.target.value
                )
              }
              placeholder="VD: react-nextjs-001"
              required
            />
          </label>

          <label>
            Tên khóa học
            <input
              value={form.tenKhoaHoc}
              onChange={(event) =>
                updateField(
                  "tenKhoaHoc",
                  event.target.value
                )
              }
              placeholder="Nhập tên khóa học"
              required
            />
          </label>

          <label>
            Danh mục
            <select
              value={form.maDanhMucKhoaHoc}
              onChange={(event) =>
                updateField(
                  "maDanhMucKhoaHoc",
                  event.target.value
                )
              }
              required
            >
              <option value="">
                Chọn danh mục
              </option>

              {categories.map((category) => (
                <option
                  key={category.maDanhMucKhoahoc}
                  value={category.maDanhMucKhoahoc}
                >
                  {category.tenDanhMucKhoaHoc}
                </option>
              ))}
            </select>
          </label>

          <label>
            Link hình ảnh
            <input
              type="url"
              value={form.hinhAnh}
              onChange={(event) =>
                updateField(
                  "hinhAnh",
                  event.target.value
                )
              }
              placeholder="https://example.com/course.jpg"
              required
            />
          </label>

          <label className="admin-course-form-grid__full">
            Mô tả khóa học
            <textarea
              rows={5}
              value={form.moTa}
              onChange={(event) =>
                updateField(
                  "moTa",
                  event.target.value
                )
              }
              placeholder="Nhập nội dung giới thiệu khóa học..."
              required
            />
          </label>
        </div>

        {categories.length === 0 && (
          <p className="admin-course-form-error">
            Chưa lấy được mã danh mục từ dữ liệu
            khóa học. Cần tải danh mục trước khi
            tạo khóa học.
          </p>
        )}

        {error && (
          <p
            className="admin-course-form-error"
            role="alert"
          >
            {error}
          </p>
        )}

        <div className="admin-course-form-actions">
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="admin-course-form-actions__cancel"
          >
            Hủy
          </button>

          <button
            type="submit"
            disabled={saving || categories.length === 0}
          >
            {saving
              ? "Đang lưu..."
              : "Thêm khóa học"}
          </button>
        </div>
      </form>
    </section>
  );
}
