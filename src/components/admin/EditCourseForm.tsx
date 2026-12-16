
"use client";

import { useState, type FormEvent } from "react";
import axios from "axios";

import api from "../../services/api";
import type { CourseCategoryOption } from "./AddCourseForm";

type EditableCourse = {
  maKhoaHoc: string;
  tenKhoaHoc: string;
  moTa: string;
  hinhAnh: string;
  danhMucKhoaHoc?: {
    maDanhMucKhoahoc?: string;
    tenDanhMucKhoaHoc: string;
  };
};

interface EditCourseFormProps {
  course: EditableCourse;
  categories: CourseCategoryOption[];
  onSuccess: (message: string) => Promise<void>;
  onCancel: () => void;
}

export default function EditCourseForm({
  course,
  categories,
  onSuccess,
  onCancel,
}: EditCourseFormProps) {
  const [tenKhoaHoc, setTenKhoaHoc] = useState(
    course.tenKhoaHoc
  );

  const [moTa, setMoTa] = useState(course.moTa || "");
  const [hinhAnh, setHinhAnh] = useState(
    course.hinhAnh || ""
  );

  const [maDanhMucKhoaHoc, setMaDanhMucKhoaHoc] =
    useState(
      course.danhMucKhoaHoc?.maDanhMucKhoahoc || ""
    );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (saving) return;

    setError("");

    if (
      !tenKhoaHoc.trim() ||
      !moTa.trim() ||
      !hinhAnh.trim() ||
      !maDanhMucKhoaHoc
    ) {
      setError("Vui lòng nhập đầy đủ thông tin.");
      return;
    }

    const confirmed = window.confirm(
      `Bạn muốn lưu thay đổi cho khóa học "${course.tenKhoaHoc}"?`
    );

    if (!confirmed) return;

    setSaving(true);

    try {
      const response = await api.put<{
        message: string;
      }>(
        `/admin/courses/${encodeURIComponent(
          course.maKhoaHoc
        )}`,
        {
          tenKhoaHoc: tenKhoaHoc.trim(),
          moTa: moTa.trim(),
          hinhAnh: hinhAnh.trim(),
          maDanhMucKhoaHoc,
        }
      );

      await onSuccess(response.data.message);
    } catch (err) {
      const message = axios.isAxiosError(err)
        ? err.response?.data?.message
        : null;

      setError(
        typeof message === "string"
          ? message
          : "Không thể cập nhật khóa học."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="admin-course-form-box">
      <div className="admin-course-form-box__heading">
        <div>
          <h2>Sửa thông tin khóa học</h2>
          <p>Mã khóa học: {course.maKhoaHoc}</p>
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
              value={course.maKhoaHoc}
              disabled
            />
          </label>

          <label>
            Tên khóa học
            <input
              value={tenKhoaHoc}
              onChange={(event) =>
                setTenKhoaHoc(event.target.value)
              }
              maxLength={200}
              required
            />
          </label>

          <label>
            Danh mục
            <select
              value={maDanhMucKhoaHoc}
              onChange={(event) =>
                setMaDanhMucKhoaHoc(
                  event.target.value
                )
              }
              required
            >
              <option value="">Chọn danh mục</option>

              {categories.map((item) => (
                <option
                  key={item.maDanhMucKhoahoc}
                  value={item.maDanhMucKhoahoc}
                >
                  {item.tenDanhMucKhoaHoc}
                </option>
              ))}
            </select>
          </label>

          <label>
            Link hình ảnh
            <input
              type="url"
              value={hinhAnh}
              onChange={(event) =>
                setHinhAnh(event.target.value)
              }
              required
            />
          </label>

          <label className="admin-course-form-grid__full">
            Mô tả khóa học
            <textarea
              rows={6}
              value={moTa}
              onChange={(event) =>
                setMoTa(event.target.value)
              }
              maxLength={5000}
              required
            />
          </label>
        </div>

        <p className="admin-course-form-note">
          Mã khóa học, người tạo, ngày tạo và
          mã nhóm GP10 sẽ được giữ nguyên.
        </p>

        {error && (
          <p className="admin-course-form-error" role="alert">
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
            {saving ? "Đang lưu..." : "Lưu thay đổi"}
          </button>
        </div>
      </form>
    </section>
  );
}
