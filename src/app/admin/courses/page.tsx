
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import Link from "next/link";
import axios from "axios";

import api from "../../../services/api";
import type { Course } from "../../../types/course";

import AddCourseForm, {
  type CourseCategoryOption,
} from "../../../components/admin/AddCourseForm";

import EditCourseForm from "../../../components/admin/EditCourseForm";

type AdminCourse = Course & {
  danhMucKhoaHoc?: {
    maDanhMucKhoahoc?: string;
    tenDanhMucKhoaHoc: string;
  };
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

  return "Không thể thực hiện yêu cầu.";
}

export default function AdminCoursesPage() {
  const [courses, setCourses] = useState<AdminCourse[]>([]);
  const [keyword, setKeyword] = useState("");
  const [category, setCategory] = useState("all");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [showAddForm, setShowAddForm] = useState(false);

  const [editingCourse, setEditingCourse] =
    useState<AdminCourse | null>(null);

  const [deletingId, setDeletingId] =
    useState<string | null>(null);

  const loadCourses = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get<AdminCourse[]>(
        "/admin/courses"
      );

      setCourses(response.data);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function fetchInitialCourses() {
      try {
        const response = await api.get<AdminCourse[]>(
          "/admin/courses"
        );

        if (active) {
          setCourses(response.data);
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

    void fetchInitialCourses();

    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    const map = new Map<string, CourseCategoryOption>();

    courses.forEach((course) => {
      const item = course.danhMucKhoaHoc;

      if (
        item?.maDanhMucKhoahoc &&
        item.tenDanhMucKhoaHoc
      ) {
        map.set(item.maDanhMucKhoahoc, {
          maDanhMucKhoahoc: item.maDanhMucKhoahoc,
          tenDanhMucKhoaHoc: item.tenDanhMucKhoaHoc,
        });
      }
    });

    return [...map.values()].sort((a, b) =>
      a.tenDanhMucKhoaHoc.localeCompare(
        b.tenDanhMucKhoaHoc,
        "vi"
      )
    );
  }, [courses]);

  const filteredCourses = useMemo(() => {
    const search = normalizeText(keyword);

    return courses.filter((course) => {
      const matchesKeyword =
        normalizeText(course.tenKhoaHoc).includes(search) ||
        normalizeText(course.maKhoaHoc).includes(search);

      const matchesCategory =
        category === "all" ||
        course.danhMucKhoaHoc?.maDanhMucKhoahoc === category;

      return matchesKeyword && matchesCategory;
    });
  }, [courses, keyword, category]);

  function resetFilters() {
    setKeyword("");
    setCategory("all");
  }

  function openAddForm() {
    setEditingCourse(null);
    setShowAddForm(true);
    setNotice("");
    setError("");
  }

  function openEditForm(course: AdminCourse) {
    setShowAddForm(false);
    setEditingCourse(course);
    setNotice("");
    setError("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  async function handleSaved(message: string) {
    setShowAddForm(false);
    setEditingCourse(null);
    setNotice(message);
    resetFilters();

    await loadCourses();
  }

  async function handleDeleteCourse(course: AdminCourse) {
    if (deletingId !== null) return;

    // Yêu cầu nhập lại mã để tránh xóa nhầm.
    const confirmation = window.prompt(
      `Bạn sắp XÓA khóa học:\n\n` +
        `${course.tenKhoaHoc}\n` +
        `Mã: ${course.maKhoaHoc}\n\n` +
        `Thao tác này có thể không khôi phục được.\n` +
        `Nhập chính xác mã khóa học để xác nhận:`
    );

    if (confirmation === null) return;

    if (confirmation.trim() !== course.maKhoaHoc) {
      window.alert(
        "Mã khóa học không khớp. Đã hủy thao tác xóa."
      );
      return;
    }

    setDeletingId(course.maKhoaHoc);
    setNotice("");
    setError("");

    try {
      await api.delete(
        `/admin/courses/${encodeURIComponent(
          course.maKhoaHoc
        )}`
      );

      // Đọc lại dữ liệu từ API để xác nhận kết quả.
      const response = await api.get<AdminCourse[]>(
        "/admin/courses"
      );

      setCourses(response.data);

      const stillExists = response.data.some(
        (item) =>
          item.maKhoaHoc === course.maKhoaHoc
      );

      if (stillExists) {
        setError(
          "Máy chủ đã phản hồi nhưng khóa học vẫn còn trong danh sách. Hãy kiểm tra trước khi thử lại."
        );
        return;
      }

      setNotice(
        `Đã xóa khóa học "${course.tenKhoaHoc}" thành công.`
      );

      if (
        editingCourse?.maKhoaHoc === course.maKhoaHoc
      ) {
        setEditingCourse(null);
      }
    } catch (err) {
      setError(
        getApiError(err) +
          " Hãy kiểm tra danh sách trước khi thử lại."
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="admin-courses">
      <div className="admin-courses__heading">
        <div>
          <span className="admin-courses__eyebrow">
            CyberSoft E-learning
          </span>

          <h1>Quản lý khóa học</h1>

          <p>
            Xem, thêm, sửa và xóa khóa học
            thuộc nhóm GP10.
          </p>
        </div>

        <button
          type="button"
          disabled={loading || deletingId !== null}
          onClick={openAddForm}
        >
          + Thêm khóa học
        </button>
      </div>

      {notice && (
        <p className="admin-course-notice" role="status">
          {notice}
        </p>
      )}

      {showAddForm && (
        <AddCourseForm
          categories={categories}
          onSuccess={handleSaved}
          onCancel={() => setShowAddForm(false)}
        />
      )}

      {editingCourse && (
        <EditCourseForm
          key={editingCourse.maKhoaHoc}
          course={editingCourse}
          categories={categories}
          onSuccess={handleSaved}
          onCancel={() => setEditingCourse(null)}
        />
      )}

      <div className="admin-courses__stats">
        <div>
          <span>Tổng khóa học</span>
          <strong>{courses.length}</strong>
        </div>

        <div>
          <span>Danh mục</span>
          <strong>{categories.length}</strong>
        </div>

        <div>
          <span>Khóa học phù hợp</span>
          <strong>{filteredCourses.length}</strong>
        </div>
      </div>

      <div className="admin-courses__toolbar">
        <input
          type="search"
          placeholder="Tìm tên hoặc mã khóa học..."
          aria-label="Tìm kiếm khóa học"
          value={keyword}
          onChange={(event) =>
            setKeyword(event.target.value)
          }
        />

        <select
          value={category}
          onChange={(event) =>
            setCategory(event.target.value)
          }
          aria-label="Lọc danh mục"
        >
          <option value="all">Tất cả danh mục</option>

          {categories.map((item) => (
            <option
              key={item.maDanhMucKhoahoc}
              value={item.maDanhMucKhoahoc}
            >
              {item.tenDanhMucKhoaHoc}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={resetFilters}
        >
          Xóa bộ lọc
        </button>

        <button
          type="button"
          onClick={() => void loadCourses()}
          disabled={loading || deletingId !== null}
        >
          {loading ? "Đang tải..." : "Làm mới"}
        </button>
      </div>

      <p className="admin-courses__count">
        {loading
          ? "Đang tải danh sách..."
          : `${filteredCourses.length} / ${courses.length} khóa học`}
      </p>

      {loading && (
        <p>Đang tải danh sách khóa học...</p>
      )}

      {error && (
        <div className="error-message" role="alert">
          <p>{error}</p>

          <button
            type="button"
            onClick={() => void loadCourses()}
            disabled={loading}
          >
            Thử lại
          </button>
        </div>
      )}

      {!loading && !error && (
        <div className="admin-courses__table-wrapper">
          <table className="admin-courses__table">
            <thead>
              <tr>
                <th>Mã khóa học</th>
                <th>Tên khóa học</th>
                <th>Danh mục</th>
                <th>Người tạo</th>
                <th>Học viên</th>
                <th>Lượt xem</th>
                <th>Thao tác</th>
              </tr>
            </thead>

            <tbody>
              {filteredCourses.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="admin-courses__empty"
                  >
                    {courses.length === 0
                      ? "Chưa có khóa học trong GP10."
                      : "Không tìm thấy khóa học phù hợp."}
                  </td>
                </tr>
              ) : (
                filteredCourses.map((course) => (
                  <tr key={course.maKhoaHoc}>
                    <td>
                      <strong>{course.maKhoaHoc}</strong>
                    </td>

                    <td>
                      <span className="admin-courses__course-name">
                        {course.tenKhoaHoc}
                      </span>
                    </td>

                    <td>
                      {course.danhMucKhoaHoc
                        ?.tenDanhMucKhoaHoc || "—"}
                    </td>

                    <td>
                      {course.nguoiTao?.hoTen || "—"}
                    </td>

                    <td>
                      {course.soLuongHocVien ?? 0}
                    </td>

                    <td>{course.luotXem ?? 0}</td>

                    <td>
                      <div className="admin-courses__actions">
                        <Link
                          href={`/courses/${encodeURIComponent(
                            course.maKhoaHoc
                          )}`}
                        >
                          Xem
                        </Link>

                        <button
                          type="button"
                          onClick={() => openEditForm(course)}
                          disabled={deletingId !== null}
                        >
                          Sửa
                        </button>

                        <button
                          type="button"
                          className="admin-course-delete-button"
                          onClick={() =>
                            void handleDeleteCourse(course)
                          }
                          disabled={deletingId !== null}
                        >
                          {deletingId === course.maKhoaHoc
                            ? "Đang xóa..."
                            : "Xóa"}
                        </button>
                      </div>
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
