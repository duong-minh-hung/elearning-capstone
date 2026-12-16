
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { checkAdminAccess } from "../../../../lib/admin-auth";
import type { Course } from "../../../../types/course";

const BASE_URL =
  "https://elearningnew.cybersoft.edu.vn/api/QuanLyKhoaHoc";

type NewCourseBody = {
  maKhoaHoc?: string;
  tenKhoaHoc?: string;
  moTa?: string;
  hinhAnh?: string;
  maDanhMucKhoaHoc?: string;
};

function getErrorMessage(data: unknown): string | null {
  if (typeof data === "string") {
    return data;
  }

  if (data && typeof data === "object") {
    const result = data as Record<string, unknown>;

    if (typeof result.message === "string") {
      return result.message;
    }

    if (typeof result.content === "string") {
      return result.content;
    }
  }

  return null;
}

async function readResponse(response: Response): Promise<unknown> {
  const raw = await response.text();

  if (!raw.trim()) return null;

  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return raw;
  }
}

async function requireAdmin() {
  const access = await checkAdminAccess();

  if (access.status === "unauthenticated") {
    return {
      access: null,
      denied: NextResponse.json(
        { message: "Vui lòng đăng nhập." },
        { status: 401 }
      ),
    };
  }

  if (access.status === "forbidden") {
    return {
      access: null,
      denied: NextResponse.json(
        { message: "Bạn không có quyền quản trị." },
        { status: 403 }
      ),
    };
  }

  if (access.status === "unavailable") {
    return {
      access: null,
      denied: NextResponse.json(
        { message: "Chưa xác minh được quyền Admin." },
        { status: 503 }
      ),
    };
  }

  return {
    access,
    denied: null,
  };
}

// ======================================
// GET - DANH SÁCH KHÓA HỌC
// ======================================

export async function GET() {
  const { denied } = await requireAdmin();
  if (denied) return denied;

  const token = process.env.CYBERSOFT_TOKEN;
  const group = process.env.CYBERSOFT_GROUP || "GP10";

  if (!token) {
    return NextResponse.json(
      { message: "Thiếu CYBERSOFT_TOKEN." },
      { status: 500 }
    );
  }

  const url = new URL(`${BASE_URL}/LayDanhSachKhoaHoc`);
  url.searchParams.set("MaNhom", group);

  try {
    const response = await fetch(url.toString(), {
      method: "GET",
      headers: {
        Accept: "application/json",
        TokenCybersoft: token,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });

    const data = await readResponse(response);

    if (!response.ok) {
      return NextResponse.json(
        {
          message:
            getErrorMessage(data) ||
            `Lấy danh sách thất bại (HTTP ${response.status}).`,
        },
        { status: response.status }
      );
    }

    const courses =
      data &&
      typeof data === "object" &&
      !Array.isArray(data) &&
      "content" in data
        ? (data as { content: unknown }).content
        : data;

    if (!Array.isArray(courses)) {
      return NextResponse.json(
        { message: "Danh sách khóa học sai định dạng." },
        { status: 502 }
      );
    }

    const validCourses = courses.filter(
      (item): item is Course =>
        item !== null &&
        typeof item === "object" &&
        !Array.isArray(item) &&
        typeof item.maKhoaHoc === "string" &&
        typeof item.tenKhoaHoc === "string" &&
        item.maNhom === group
    );

    return NextResponse.json(validCourses);
  } catch (error) {
    console.error("Lỗi lấy khóa học Admin:", error);

    return NextResponse.json(
      { message: "Không thể kết nối API Cybersoft." },
      { status: 502 }
    );
  }
}

// ======================================
// POST - THÊM KHÓA HỌC
// ======================================

export async function POST(request: Request) {
  const { access, denied } = await requireAdmin();
  if (denied) return denied;

  if (!access) {
    return NextResponse.json(
      { message: "Chưa xác minh được quyền Admin." },
      { status: 403 }
    );
  }

  const token = process.env.CYBERSOFT_TOKEN;
  const group = process.env.CYBERSOFT_GROUP || "GP10";

  if (!token) {
    return NextResponse.json(
      { message: "Thiếu CYBERSOFT_TOKEN." },
      { status: 500 }
    );
  }

  const cookieStore = await cookies();
  const accessToken = cookieStore.get(
    "elearning_access_token"
  )?.value;

  if (!accessToken) {
    return NextResponse.json(
      { message: "Phiên đăng nhập đã hết hạn." },
      { status: 401 }
    );
  }

  let body: NewCourseBody;

  try {
    const raw: unknown = await request.json();

    if (
      !raw ||
      typeof raw !== "object" ||
      Array.isArray(raw)
    ) {
      throw new Error("Invalid body");
    }

    body = raw as NewCourseBody;
  } catch {
    return NextResponse.json(
      { message: "Dữ liệu không hợp lệ." },
      { status: 400 }
    );
  }

  const maKhoaHoc =
    typeof body.maKhoaHoc === "string"
      ? body.maKhoaHoc.trim()
      : "";

  const tenKhoaHoc =
    typeof body.tenKhoaHoc === "string"
      ? body.tenKhoaHoc.trim()
      : "";

  const moTa =
    typeof body.moTa === "string"
      ? body.moTa.trim()
      : "";

  const hinhAnh =
    typeof body.hinhAnh === "string"
      ? body.hinhAnh.trim()
      : "";

  const maDanhMucKhoaHoc =
    typeof body.maDanhMucKhoaHoc === "string"
      ? body.maDanhMucKhoaHoc.trim()
      : "";

  if (
    !maKhoaHoc ||
    !tenKhoaHoc ||
    !moTa ||
    !hinhAnh ||
    !maDanhMucKhoaHoc
  ) {
    return NextResponse.json(
      { message: "Vui lòng nhập đầy đủ thông tin." },
      { status: 400 }
    );
  }

  if (
    maKhoaHoc.length > 100 ||
    tenKhoaHoc.length > 200 ||
    moTa.length > 5000
  ) {
    return NextResponse.json(
      { message: "Nội dung vượt quá độ dài cho phép." },
      { status: 400 }
    );
  }

  try {
    const imageUrl = new URL(hinhAnh);

    if (
      imageUrl.protocol !== "http:" &&
      imageUrl.protocol !== "https:"
    ) {
      throw new Error("Invalid image URL");
    }
  } catch {
    return NextResponse.json(
      { message: "Link hình ảnh phải là URL HTTP/HTTPS." },
      { status: 400 }
    );
  }

  const today = new Date();

  const ngayTao = [
    String(today.getDate()).padStart(2, "0"),
    String(today.getMonth() + 1).padStart(2, "0"),
    today.getFullYear(),
  ].join("/");

  // Tài khoản người tạo lấy từ quyền Admin
  // đã xác minh, không lấy từ body của client.
  const payload = {
    maKhoaHoc,
    biDanh: maKhoaHoc
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .replace(/[^a-zA-Z0-9-]/g, "-")
      .replace(/-+/g, "-")
      .toLowerCase(),
    tenKhoaHoc,
    moTa,
    luotXem: 0,
    danhGia: 0,
    hinhAnh,
    maNhom: group,
    ngayTao,
    maDanhMucKhoaHoc,
    taiKhoanNguoiTao: access.taiKhoan,
  };

  try {
    const response = await fetch(
      `${BASE_URL}/ThemKhoaHoc`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          TokenCybersoft: token,
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(payload),
        cache: "no-store",
        signal: AbortSignal.timeout(20000),
      }
    );

    const result = await readResponse(response);

    if (!response.ok) {
      return NextResponse.json(
        {
          message:
            getErrorMessage(result) ||
            `Thêm khóa học thất bại (HTTP ${response.status}).`,
        },
        { status: response.status }
      );
    }

    if (
      result &&
      typeof result === "object" &&
      "statusCode" in result &&
      typeof result.statusCode === "number" &&
      result.statusCode >= 400
    ) {
      return NextResponse.json(
        {
          message:
            getErrorMessage(result) ||
            "Không thể thêm khóa học.",
        },
        { status: 502 }
      );
    }

    if (result === null) {
      return NextResponse.json(
        {
          message:
            "Chưa xác nhận được kết quả tạo khóa học. Kiểm tra danh sách trước khi thử lại.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json(
      {
        message: "Thêm khóa học thành công!",
        maKhoaHoc,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Lỗi thêm khóa học:", error);

    return NextResponse.json(
      {
        message:
          "Kết nối bị lỗi. Chưa xác nhận được khóa học đã tạo hay chưa. Hãy kiểm tra danh sách trước khi gửi lại.",
      },
      { status: 502 }
    );
  }
}
