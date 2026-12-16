
"use client";

import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";

import CourseCard from "../components/CourseCard";
import MainLayout from "../layouts/MainLayout";
import { getAllCourses } from "../redux/slices/courseSlice";
import type {
  AppDispatch,
  RootState,
} from "../redux/store";

export default function HomePage() {
  const dispatch = useDispatch<AppDispatch>();

  const { courses, loading, error } = useSelector(
    (state: RootState) => state.course
  );

  useEffect(() => {
    dispatch(getAllCourses());
  }, [dispatch]);

  return (
    <MainLayout>
      <main className="container home-page">
        <section className="home-hero">
          <span className="home-hero__label">
            CyberSoft Academy
          </span>

          <h1>Khám phá các khóa học lập trình</h1>

          <p>
            Học lập trình, phát triển kỹ năng và
            chuẩn bị cho hành trình nghề nghiệp của bạn.
          </p>

          <a href="#courses" className="home-hero__button">
            Khám phá khóa học
          </a>
        </section>

        <section
          id="courses"
          className="courses-section"
        >
          <div className="section-heading">
            <h2>Danh sách khóa học</h2>

            {!loading && !error && (
              <span>{courses.length} khóa học</span>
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

          {!loading &&
            !error &&
            courses.length === 0 && (
              <p>Nhóm này chưa có khóa học nào.</p>
            )}

          {!loading &&
            !error &&
            courses.length > 0 && (
              <div className="course-grid">
                {courses.map((course) => (
                  <CourseCard
                    key={course.maKhoaHoc}
                    course={course}
                  />
                ))}
              </div>
            )}
        </section>
      </main>
    </MainLayout>
  );
}
