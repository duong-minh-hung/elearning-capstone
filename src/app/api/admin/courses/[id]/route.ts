
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { checkAdminAccess } from "../../../../../lib/admin-auth";

const BASE_URL =
  "https://elearningnew.cybersoft.edu.vn/api/QuanLyKhoaHoc";

type RouteContext = {
  params: Promise<{ id: string }>;
};

type UpdateCourseBody = {
  tenKhoaHoc?: string;
  moTa?: string;
  hinhAnh?: string;
  maDanhMucKhoaHoc?: string;
};

type CourseRecord = {
  maKhoaHoc: string;
  tenKhoaHoc: string;
  biDanh?: string;
  moTa?: string;
  hinhAnh?: string;
  maNhom?: string;
  luotXem?: number;
  danhGia?: number;
  ngayTao?: string;
  taiKhoanNguoiTao?: string;
  nguoiTao?: {
    taiKhoan?: string;
  };
  danhMucKhoaHoc?: {
    maDanhMucKhoahoc?: string;
  };
};

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text();

  if (!text.trim()) return null;

  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

function getMessage(data: unknown): string | null {
  if (typeof data === "string") return data;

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

function unwrapList(data: unknown): unknown {
  if (
    data &&
    typeof data === "object" &&
    !Array.isArray(data) &&
    "content" in data
  ) {
    return (data as { content: unknown }).content;
  }

  return data;
}

export async function PUT(
  request: Request,
  context: RouteContext
) {
  // 1. Kiểm tra quyền GV trên server.
  const access = await checkAdminAccess();

  if (access.status === "unauthenticated") {
    return NextResponse.json(
      { message: "Vui lòng đăng nhập." },
      { status: 401 }
    );
  }

  if (access.status === "forbidden") {
    return NextResponse.json(
      { message: "Bạn không có quyền sửa khóa học." },
      { status: 403 }
    );
  }

  if (access.status === "unavailable") {
    return NextResponse.json(
      { message: "Chưa xác minh được quyền Admin." },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  const maKhoaHoc = id.trim();

  const token = process.env.CYBERSOFT_TOKEN;
  const group = process.env.CYBERSOFT_GROUP || "GP10";

  if (!maKhoaHoc) {
    return NextResponse.json(
      { message: "Thiếu mã khóa học." },
      { status: 400 }
    );
  }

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

  // 2. Kiểm tra dữ liệu được gửi từ form.
  let body: UpdateCourseBody;

  try {
    const raw: unknown = await request.json();

    if (
      !raw ||
      typeof raw !== "object" ||
      Array.isArray(raw)
    ) {
      throw new Error("Invalid body");
    }

    body = raw as UpdateCourseBody;
  } catch {
    return NextResponse.json(
      { message: "Dữ liệu gửi lên không hợp lệ." },
      { status: 400 }
    );
  }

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

  if (tenKhoaHoc.length > 200 || moTa.length > 5000) {
    return NextResponse.json(
      { message: "Nội dung vượt quá độ dài cho phép." },
      { status: 400 }
    );
  }

  try {
    const url = new URL(hinhAnh);

    if (!["http:", "https:"].includes(url.protocol)) {
      throw new Error("Invalid URL");
    }
  } catch {
    return NextResponse.json(
      { message: "Link hình ảnh không hợp lệ." },
      { status: 400 }
    );
  }

  const headers = {
    Accept: "application/json",
    "Content-Type": "application/json",
    TokenCybersoft: token,
    Authorization: `Bearer ${accessToken}`,
  };

  try {
    // 3. Lấy dữ liệu gốc từ Cybersoft.
    const listUrl = new URL(
      `${BASE_URL}/LayDanhSachKhoaHoc`
    );

    listUrl.searchParams.set("MaNhom", group);

    const listResponse = await fetch(
      listUrl.toString(),
      {
        headers,
        cache: "no-store",
        signal: AbortSignal.timeout(20000),
      }
    );

    const listData = await readJson(listResponse);

    if (!listResponse.ok) {
      return NextResponse.json(
        {
          message:
            getMessage(listData) ||
            "Không lấy được thông tin khóa học.",
        },
        { status: 502 }
      );
    }

    const list = unwrapList(listData);

    if (!Array.isArray(list)) {
      return NextResponse.json(
        { message: "Danh sách khóa học không hợp lệ." },
        { status: 502 }
      );
    }

    const existing = list.find((item: unknown) => {
      if (!item || typeof item !== "object") {
        return false;
      }

      return (
        (item as CourseRecord).maKhoaHoc === maKhoaHoc
      );
    }) as CourseRecord | undefined;

    if (!existing) {
      return NextResponse.json(
        { message: "Không tìm thấy khóa học trong GP10." },
        { status: 404 }
      );
    }

    if (existing.maNhom !== group) {
      return NextResponse.json(
        {
          message: "Khóa học không thuộc nhóm quản lý.",
        },
        { status: 403 }
      );
    }

    const creator =
      existing.nguoiTao?.taiKhoan ||
      existing.taiKhoanNguoiTao;

    if (!creator || !existing.ngayTao) {
      return NextResponse.json(
        {
          message:
            "Thiếu thông tin người tạo hoặc ngày tạo. Chưa thể cập nhật an toàn.",
        },
        { status: 502 }
      );
    }

    // 4. Giữ lại metadata của khóa học cũ.
    const payload = {
      maKhoaHoc: existing.maKhoaHoc,
      biDanh: existing.biDanh || existing.maKhoaHoc,
      tenKhoaHoc,
      moTa,
      luotXem: existing.luotXem ?? 0,
      danhGia: existing.danhGia ?? 0,
      hinhAnh,
      maNhom: group,
      ngayTao: existing.ngayTao,
      maDanhMucKhoaHoc,
      taiKhoanNguoiTao: creator,
    };

    // 5. Gửi yêu cầu cập nhật.
    const response = await fetch(
      `${BASE_URL}/CapNhatKhoaHoc`,
      {
        method: "PUT",
        headers,
        body: JSON.stringify(payload),
        cache: "no-store",
        signal: AbortSignal.timeout(20000),
      }
    );

    const result = await readJson(response);

    if (!response.ok) {
      return NextResponse.json(
        {
          message:
            getMessage(result) ||
            `Cập nhật thất bại (HTTP ${response.status}).`,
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
            getMessage(result) ||
            "Cập nhật khóa học thất bại.",
        },
        { status: 502 }
      );
    }

    if (result === null) {
      return NextResponse.json(
        {
          message:
            "Chưa xác nhận được kết quả cập nhật. Hãy kiểm tra danh sách.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      message: "Đã gửi yêu cầu cập nhật khóa học thành công!",
    });
  } catch (error) {
    console.error("Lỗi cập nhật khóa học:", error);

    return NextResponse.json(
      {
        message:
          "Không thể xác nhận kết quả cập nhật. Kiểm tra lại dữ liệu trước khi thử tiếp.",
      },
      { status: 502 }
    );
  }
}


export async function DELETE(
  _request: Request,
  context: RouteContext
) {
  // Kiểm tra quyền Admin từ phía server.
  const access = await checkAdminAccess();

  if (access.status === "unauthenticated") {
    return NextResponse.json(
      { message: "Vui lòng đăng nhập." },
      { status: 401 }
    );
  }

  if (access.status === "forbidden") {
    return NextResponse.json(
      { message: "Bạn không có quyền xóa khóa học." },
      { status: 403 }
    );
  }

  if (access.status === "unavailable") {
    return NextResponse.json(
      { message: "Chưa thể xác minh quyền Admin." },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  const maKhoaHoc = id.trim();

  if (!maKhoaHoc) {
    return NextResponse.json(
      { message: "Thiếu mã khóa học." },
      { status: 400 }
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

  const headers = {
    Accept: "application/json",
    TokenCybersoft: token,
    Authorization: `Bearer ${accessToken}`,
  };

  try {
    // 1. Kiểm tra khóa học có thuộc GP10 không.
    const listUrl = new URL(
      `${BASE_URL}/LayDanhSachKhoaHoc`
    );

    listUrl.searchParams.set("MaNhom", group);

    const listResponse = await fetch(listUrl.toString(), {
      method: "GET",
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });

    const listData = await readJson(listResponse);

    if (!listResponse.ok) {
      return NextResponse.json(
        {
          message:
            getMessage(listData) ||
            "Không thể kiểm tra khóa học.",
        },
        { status: 502 }
      );
    }

    const list = unwrapList(listData);

    if (!Array.isArray(list)) {
      return NextResponse.json(
        {
          message: "Dữ liệu khóa học không hợp lệ.",
        },
        { status: 502 }
      );
    }

    const existing = list.find((item: unknown) => {
      if (
        !item ||
        typeof item !== "object" ||
        Array.isArray(item)
      ) {
        return false;
      }

      return (
        (item as CourseRecord).maKhoaHoc === maKhoaHoc
      );
    }) as CourseRecord | undefined;

    if (!existing) {
      return NextResponse.json(
        {
          message: "Không tìm thấy khóa học trong GP10.",
        },
        { status: 404 }
      );
    }

    if (existing.maNhom !== group) {
      return NextResponse.json(
        {
          message: "Khóa học không thuộc nhóm quản lý.",
        },
        { status: 403 }
      );
    }

    // 2. Gọi API xóa khóa học.
    const deleteUrl = new URL(
      `${BASE_URL}/XoaKhoaHoc`
    );

    deleteUrl.searchParams.set("MaKhoaHoc", maKhoaHoc);

    const response = await fetch(
      deleteUrl.toString(),
      {
        method: "DELETE",
        headers,
        cache: "no-store",
        signal: AbortSignal.timeout(20000),
      }
    );

    const result = await readJson(response);

    if (!response.ok) {
      return NextResponse.json(
        {
          message:
            getMessage(result) ||
            `Xóa khóa học thất bại (HTTP ${response.status}).`,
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
            getMessage(result) ||
            "Xóa khóa học thất bại.",
        },
        { status: 502 }
      );
    }

    // Chưa xác nhận được kết quả nếu server trả rỗng.
    if (result === null) {
      return NextResponse.json(
        {
          message:
            "Chưa xác nhận được kết quả xóa. Kiểm tra danh sách trước khi thử lại.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      message: `Đã gửi yêu cầu xóa khóa học "${maKhoaHoc}" thành công.`,
    });
  } catch (error) {
    console.error("Lỗi xóa khóa học:", error);

    return NextResponse.json(
      {
        message:
          "Kết nối bị lỗi. Chưa xác định được khóa học đã xóa hay chưa. Kiểm tra danh sách trước khi thử lại.",
      },
      { status: 502 }
    );
  }
}
