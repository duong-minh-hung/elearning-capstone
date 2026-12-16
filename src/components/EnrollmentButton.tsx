
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";

import api from "../services/api";

interface EnrollmentButtonProps {
  maKhoaHoc: string;
}

interface EnrolledCourse {
  maKhoaHoc: string;
}

interface ProfileData {
  chiTietKhoaHocGhiDanh?: EnrolledCourse[];
  khoaHocGhiDanh?: EnrolledCourse[];
}

export default function EnrollmentButton({
  maKhoaHoc,
}: EnrollmentButtonProps) {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [enrolled, setEnrolled] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const checkEnrollment = async () => {
    const response = await api.get<ProfileData>("/profile");

    const courses =
      response.data.chiTietKhoaHocGhiDanh ||
      response.data.khoaHocGhiDanh ||
      [];

    setLoggedIn(true);
    setEnrolled(
      courses.some((course) => course.maKhoaHoc === maKhoaHoc)
    );
  };

  useEffect(() => {
    let active = true;

    async function loadEnrollment() {
      setLoading(true);
      setError("");

      try {
        const response = await api.get<ProfileData>("/profile");

        if (!active) return;

        const courses =
          response.data.chiTietKhoaHocGhiDanh ||
          response.data.khoaHocGhiDanh ||
          [];

        setLoggedIn(true);
        setEnrolled(
          courses.some(
            (course) => course.maKhoaHoc === maKhoaHoc
          )
        );
      } catch (err) {
        if (!active) return;

        if (
          axios.isAxiosError(err) &&
          err.response?.status === 401
        ) {
          setLoggedIn(false);
        } else {
          setError("Không thể kiểm tra trạng thái ghi danh.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadEnrollment();

    return () => {
      active = false;
    };
  }, [maKhoaHoc]);

  async function handleEnrollment() {
    if (submitting) return;

    const action = enrolled ? "cancel" : "register";

    if (action === "cancel") {
      const confirmed = window.confirm(
        "Bạn có chắc muốn hủy ghi danh khóa học này?"
      );

      if (!confirmed) return;
    }

    setSubmitting(true);
    setError("");
    setMessage("");

    try {
      const response = await api.post<{
        success: boolean;
        message: string;
      }>("/enrollment", {
        maKhoaHoc,
        action,
      });

      if (!response.data.success) {
        throw new Error("Thao tác không thành công.");
      }

      await checkEnrollment();
      setMessage(response.data.message);
    } catch (err) {
      setError(
        axios.isAxiosError(err)
          ? err.response?.data?.message ||
              "Không thể thực hiện thao tác."
          : "Không thể xác nhận kết quả ghi danh."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <p className="enrollment-status">
        Đang kiểm tra trạng thái ghi danh...
      </p>
    );
  }

  if (!loggedIn && !error) {
    return (
      <div className="enrollment-box">
        <p>Vui lòng đăng nhập để ghi danh khóa học.</p>
        <Link className="enrollment-button" href="/login">
          Đăng nhập để ghi danh
        </Link>
      </div>
    );
  }

  return (
    <div className="enrollment-box">
      {error && (
        <p className="enrollment-error" role="alert">
          {error}
        </p>
      )}

      {message && (
        <p className="enrollment-success" role="status">
          {message}
        </p>
      )}

      {error ? (
        <button
          type="button"
          className="enrollment-button"
          onClick={async () => {
            setLoading(true);
            setError("");

            try {
              await checkEnrollment();
            } catch {
              setError("Vẫn chưa thể kiểm tra trạng thái.");
            } finally {
              setLoading(false);
            }
          }}
        >
          Kiểm tra lại
        </button>
      ) : (
        <>
          <p className="enrollment-status">
            {enrolled
              ? "Bạn đã ghi danh khóa học này."
              : "Bạn chưa ghi danh khóa học này."}
          </p>

          <button
            type="button"
            className={
              enrolled
                ? "enrollment-button enrollment-button--cancel"
                : "enrollment-button"
            }
            onClick={handleEnrollment}
            disabled={submitting}
          >
            {submitting
              ? "Đang xử lý..."
              : enrolled
                ? "Hủy ghi danh"
                : "Ghi danh khóa học"}
          </button>
        </>
      )}
    </div>
  );
}
