
"use client";

import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import CourseCard from "../../components/CourseCard";
import MainLayout from "../../layouts/MainLayout";
import { getAllCourses } from "../../redux/slices/courseSlice";
import type {
  AppDispatch,
  RootState,
} from "../../redux/store";

function normalizeText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

export default function CoursesPage() {
  const dispatch = useDispatch<AppDispatch>();

  const { courses, loading, error } = useSelector(
    (state: RootState) => state.course
  );

  const [keyword, setKeyword] = useState("");
  const [category, setCategory] = useState("all");

  useEffect(() => {
    dispatch(getAllCourses());
  }, [dispatch]);

  const categories = useMemo(() => {
    const names = courses
      .map(
        (course) =>
          course.danhMucKhoaHoc?.tenDanhMucKhoaHoc
      )
      .filter((name): name is string => Boolean(name));

    return [...new Set(names)].sort();
  }, [courses]);

  const filteredCourses = useMemo(() => {
    const searchText = normalizeText(keyword);

    return courses.filter((course) => {
      const matchesKeyword = normalizeText(
        course.tenKhoaHoc
      ).includes(searchText);

      const matchesCategory =
        category === "all" ||
        course.danhMucKhoaHoc?.tenDanhMucKhoaHoc ===
          category;

      return matchesKeyword && matchesCategory;
    });
  }, [courses, keyword, category]);

  const handleReset = () => {
    setKeyword("");
    setCategory("all");
  };

  return (
    <MainLayout>
      <main className="container courses-page">
        <div className="courses-page__heading">
          <span>CyberSoft E-learning</span>
          <h1>Danh sách khóa học</h1>
          <p>
            Tìm kiếm và khám phá những khóa học phù hợp
            với định hướng của bạn.
          </p>
        </div>

        <div className="course-filters">
          <div className="course-filters__field">
            <label htmlFor="course-search">
              Tìm kiếm khóa học
            </label>

            <input
              id="course-search"
              type="search"
              placeholder="Nhập tên khóa học..."
              value={keyword}
              onChange={(event) =>
                setKeyword(event.target.value)
              }
            />
          </div>

          <div className="course-filters__field">
            <label htmlFor="course-category">
              Danh mục
            </label>

            <select
              id="course-category"
              value={category}
              onChange={(event) =>
                setCategory(event.target.value)
              }
            >
              <option value="all">
                Tất cả danh mục
              </option>

              {categories.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className="course-filters__reset"
            onClick={handleReset}
          >
            Xóa bộ lọc
          </button>
        </div>

        <div className="section-heading">
          <h2>Khóa học</h2>

          {!loading && !error && (
            <span>
              {filteredCourses.length} / {courses.length}
              {" "}khóa học
            </span>
          )}
        </div>

        {loading && (
          <p>Đang tải danh sách khóa học...</p>
        )}

        {error && (
          <div className="error-message">
            <p>{error}</p>

            <button
              type="button"
              onClick={() => dispatch(getAllCourses())}
            >
              Thử lại
            </button>
          </div>
        )}

        {!loading && !error &&
          filteredCourses.length === 0 && (
            <div className="courses-empty">
              <h3>Không tìm thấy khóa học</h3>
              <p>
                Hãy thử tên khóa học hoặc danh mục khác.
              </p>

              <button
                type="button"
                onClick={handleReset}
              >
                Hiển thị tất cả
              </button>
            </div>
          )}

        {!loading && !error &&
          filteredCourses.length > 0 && (
            <div className="course-grid">
              {filteredCourses.map((course) => (
                <CourseCard
                  key={course.maKhoaHoc}
                  course={course}
                />
              ))}
            </div>
          )}
      </main>
    </MainLayout>
  );
}
