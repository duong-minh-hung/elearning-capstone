
import { NextResponse } from "next/server";
import type { Course } from "../../../../types/course";

const BASE_URL =
  "https://elearningnew.cybersoft.edu.vn/api/QuanLyKhoaHoc";

interface RouteContext {
  params: Promise<{ id: string }>;
}

function isCourse(data: unknown): data is Course {
  if (!data || typeof data !== "object") {
    return false;
  }

  const course = data as Record<string, unknown>;

  return (
    typeof course.maKhoaHoc === "string" &&
    typeof course.tenKhoaHoc === "string"
  );
}

async function fetchCybersoft(
  url: URL,
  token: string
): Promise<unknown> {
  const response = await fetch(url.toString(), {
    headers: {
      Accept: "application/json",
      TokenCybersoft: token,
    },
    cache: "no-store",
  });

  const rawData = await response.text();

  if (!response.ok) {
    throw new Error(
      `Cybersoft trả về HTTP ${response.status}`
    );
  }

  try {
    return JSON.parse(rawData) as unknown;
  } catch {
    throw new Error(
      "Cybersoft trả về dữ liệu không phải JSON"
    );
  }
}

export async function GET(
  _request: Request,
  { params }: RouteContext
) {
  const { id } = await params;
  const token = process.env.CYBERSOFT_TOKEN;
  const group = process.env.CYBERSOFT_GROUP || "GP10";

  if (!token) {
    return NextResponse.json(
      { message: "Chưa cấu hình CYBERSOFT_TOKEN" },
      { status: 500 }
    );
  }

  // Ưu tiên API chi tiết
  const detailUrl = new URL(
    `${BASE_URL}/LayThongTinKhoaHoc`
  );

  detailUrl.searchParams.set("maKhoaHoc", id);

  try {
    const data = await fetchCybersoft(
      detailUrl,
      token
    );

    if (isCourse(data) && data.maKhoaHoc === id) {
      return NextResponse.json(data);
    }
  } catch (error) {
    console.warn(
      "API chi tiết gặp lỗi:",
      error instanceof Error ? error.message : error
    );
  }

  // Dự phòng: tìm khóa học trong danh sách GP10
  const listUrl = new URL(
    `${BASE_URL}/LayDanhSachKhoaHoc`
  );

  listUrl.searchParams.set("MaNhom", group);

  try {
    const data = await fetchCybersoft(
      listUrl,
      token
    );

    if (!Array.isArray(data)) {
      throw new Error("Danh sách không đúng định dạng");
    }

    const course = data
      .filter(isCourse)
      .find((item) => item.maKhoaHoc === id);

    if (!course) {
      return NextResponse.json(
        { message: "Không tìm thấy khóa học." },
        { status: 404 }
      );
    }

    return NextResponse.json(course);
  } catch (error) {
    console.error(
      "Lỗi API danh sách:",
      error instanceof Error ? error.message : error
    );

    return NextResponse.json(
      {
        message:
          "Không thể tải thông tin khóa học từ Cybersoft.",
      },
      { status: 502 }
    );
  }
}
