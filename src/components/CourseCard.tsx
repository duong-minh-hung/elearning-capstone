
"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Course } from "../types/course";

interface CourseCardProps {
  course: Course;
}

const FALLBACK_IMAGE = "/course-placeholder.svg";

export default function CourseCard({
  course,
}: CourseCardProps) {
  const [imageError, setImageError] = useState(false);

  const imageSrc =
    !imageError && course.hinhAnh?.trim()
      ? course.hinhAnh
      : FALLBACK_IMAGE;

  return (
    <article className="course-card">
      <div className="course-card__image">
        <Image
          src={imageSrc}
          alt={course.tenKhoaHoc}
          width={640}
          height={400}
          unoptimized
          onError={() => setImageError(true)}
        />
      </div>

      <div className="course-card__content">
        <span className="course-card__category">
          {course.danhMucKhoaHoc
            ?.tenDanhMucKhoaHoc || "Chưa phân loại"}
        </span>

        <h3>{course.tenKhoaHoc}</h3>

        <p>
          {course.moTa ||
            "Khám phá kiến thức mới cùng CyberSoft."}
        </p>

        <div className="course-card__footer">
          <span>Lượt xem: {course.luotXem ?? 0}</span>

          <Link
            href={`/courses/${encodeURIComponent(course.maKhoaHoc)}`}
          >
            Chi tiết →
          </Link>
        </div>
      </div>
    </article>
  );
}
