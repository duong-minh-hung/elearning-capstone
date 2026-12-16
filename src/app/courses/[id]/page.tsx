
"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import axios from "axios";

import MainLayout from "../../../layouts/MainLayout";
import EnrollmentButton from "../../../components/EnrollmentButton";
import api from "../../../services/api";
import type { Course } from "../../../types/course";

export default function CourseDetailPage() {
  const params = useParams<{ id: string }>();

  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadCourse() {
      setLoading(true);
      setError("");
      setCourse(null);
      setImageError(false);

      try {
        const response = await api.get<Course>(
          `/courses/${encodeURIComponent(params.id)}`
        );

        if (active) {
          setCourse(response.data);
        }
      } catch (err) {
        if (!active) return;

        setError(
          axios.isAxiosError(err)
            ? err.response?.data?.message ||
                "Không thể tải thông tin khóa học."
            : "Đã xảy ra lỗi khi tải khóa học."
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    if (params.id) {
      void loadCourse();
    }

    return () => {
      active = false;
    };
  }, [params.id]);

  const courseImage =
    !imageError && course?.hinhAnh
      ? course.hinhAnh
      : "/course-placeholder.svg";

  return (
    <MainLayout>
      <main className="container course-detail-page">
        <Link href="/courses">
          ← Quay lại danh sách khóa học
        </Link>

        {loading && (
          <p>Đang tải thông tin khóa học...</p>
        )}

        {!loading && error && (
          <div className="error-message" role="alert">
            <p>{error}</p>
          </div>
        )}

        {!loading && !error && course && (
          <div className="course-detail">
            <div className="course-detail__main">
              <p className="course-detail__category">
                {course.danhMucKhoaHoc?.tenDanhMucKhoaHoc ||
                  "Khóa học trực tuyến"}
              </p>

              <h1>{course.tenKhoaHoc}</h1>

              <div className="course-detail__image">
                <Image
                  src={courseImage}
                  alt={course.tenKhoaHoc}
                  width={800}
                  height={500}
                  unoptimized
                  onError={() => setImageError(true)}
                  style={{
                    width: "100%",
                    height: "auto",
                    objectFit: "cover",
                    borderRadius: "12px",
                  }}
                />
              </div>

              <div className="course-detail__description">
                <h2>Giới thiệu khóa học</h2>
                <p>
                  {course.moTa ||
                    "Khóa học hiện chưa có mô tả."}
                </p>
              </div>
            </div>

            <aside className="course-detail__sidebar">
              <h2>Thông tin khóa học</h2>

              <p>
                <strong>Mã khóa học:</strong>{" "}
                {course.maKhoaHoc}
              </p>

              <p>
                <strong>Giảng viên:</strong>{" "}
                {course.nguoiTao?.hoTen ||
                  "Chưa cập nhật"}
              </p>

              <p>
                <strong>Lượt xem:</strong>{" "}
                {course.luotXem ?? 0}
              </p>

              <p>
                <strong>Ngày tạo:</strong>{" "}
                {course.ngayTao || "Chưa cập nhật"}
              </p>

              <div className="course-detail__actions">
                <EnrollmentButton
                  maKhoaHoc={course.maKhoaHoc}
                />
              </div>
            </aside>
          </div>
        )}
      </main>
    </MainLayout>
  );
}
