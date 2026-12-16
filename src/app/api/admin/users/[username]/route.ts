
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { checkAdminAccess } from "../../../../../lib/admin-auth";

const BASE_URL =
  "https://elearningnew.cybersoft.edu.vn/api/QuanLyNguoiDung";

type UpdateUserBody = {
  hoTen?: string;
  email?: string;
  soDT?: string;
  matKhau?: string;
  maLoaiNguoiDung?: string;
};

type RouteContext = {
  params: Promise<{ username: string }>;
};

function getMessage(value: unknown): string | null {
  if (typeof value === "string") {
    return value;
  }

  if (value && typeof value === "object") {
    const data = value as Record<string, unknown>;

    if (typeof data.message === "string") {
      return data.message;
    }

    if (typeof data.content === "string") {
      return data.content;
    }
  }

  return null;
}

async function readApiResponse(response: Response) {
  const raw = await response.text();

  if (!raw.trim()) {
    return null;
  }

  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return raw;
  }
}

export async function PUT(
  request: Request,
  context: RouteContext
) {
  // Chỉ GV đã xác minh mới được cập nhật.
  const access = await checkAdminAccess();

  if (access.status === "unauthenticated") {
    return NextResponse.json(
      { message: "Vui lòng đăng nhập." },
      { status: 401 }
    );
  }

  if (access.status === "forbidden") {
    return NextResponse.json(
      { message: "Bạn không có quyền cập nhật." },
      { status: 403 }
    );
  }

  if (access.status === "unavailable") {
    return NextResponse.json(
      { message: "Chưa thể xác minh quyền quản trị." },
      { status: 503 }
    );
  }

  const { username } = await context.params;
  const taiKhoan = username.trim();

  if (!taiKhoan) {
    return NextResponse.json(
      { message: "Thiếu tài khoản cần sửa." },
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

  let body: UpdateUserBody;

  try {
    const raw: unknown = await request.json();

    if (
      !raw ||
      typeof raw !== "object" ||
      Array.isArray(raw)
    ) {
      throw new Error("Invalid body");
    }

    body = raw as UpdateUserBody;
  } catch {
    return NextResponse.json(
      { message: "Dữ liệu không hợp lệ." },
      { status: 400 }
    );
  }

  if (
    typeof body.hoTen !== "string" ||
    typeof body.email !== "string" ||
    typeof body.soDT !== "string" ||
    typeof body.matKhau !== "string" ||
    typeof body.maLoaiNguoiDung !== "string"
  ) {
    return NextResponse.json(
      { message: "Vui lòng nhập đầy đủ thông tin." },
      { status: 400 }
    );
  }

  const hoTen = body.hoTen.trim();
  const email = body.email.trim();
  const soDt = body.soDT.trim();
  const matKhau = body.matKhau;
  const role = body.maLoaiNguoiDung;

  if (!hoTen) {
    return NextResponse.json(
      { message: "Vui lòng nhập họ tên." },
      { status: 400 }
    );
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { message: "Email không hợp lệ." },
      { status: 400 }
    );
  }

  if (!/^\d{9,11}$/.test(soDt)) {
    return NextResponse.json(
      { message: "Số điện thoại phải có 9–11 chữ số." },
      { status: 400 }
    );
  }

  if (matKhau.length < 6) {
    return NextResponse.json(
      {
        message:
          "Mật khẩu mới phải có ít nhất 6 ký tự.",
      },
      { status: 400 }
    );
  }

  if (role !== "HV" && role !== "GV") {
    return NextResponse.json(
      { message: "Vai trò không hợp lệ." },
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
    // Xác nhận tài khoản thuộc nhóm đang quản lý.
    const listUrl = new URL(
      `${BASE_URL}/LayDanhSachNguoiDung`
    );

    listUrl.searchParams.set("MaNhom", group);

    const listResponse = await fetch(
      listUrl.toString(),
      {
        method: "GET",
        headers,
        cache: "no-store",
        signal: AbortSignal.timeout(20000),
      }
    );

    const listData = await readApiResponse(
      listResponse
    );

    if (!listResponse.ok) {
      return NextResponse.json(
        {
          message:
            getMessage(listData) ||
            "Không kiểm tra được tài khoản.",
        },
        { status: 502 }
      );
    }

    const unwrapped =
      listData &&
      typeof listData === "object" &&
      !Array.isArray(listData) &&
      "content" in listData
        ? (listData as { content: unknown }).content
        : listData;

    if (!Array.isArray(unwrapped)) {
      return NextResponse.json(
        { message: "Danh sách người dùng không hợp lệ." },
        { status: 502 }
      );
    }

    const existing = unwrapped.find(
      (user: unknown) => {
        if (!user || typeof user !== "object") {
          return false;
        }

        const item = user as Record<string, unknown>;

        return item.taiKhoan === taiKhoan;
      }
    ) as Record<string, unknown> | undefined;

    if (!existing) {
      return NextResponse.json(
        {
          message:
            "Không tìm thấy tài khoản trong nhóm.",
        },
        { status: 404 }
      );
    }

    if (
      typeof existing.maNhom === "string" &&
      existing.maNhom !== group
    ) {
      return NextResponse.json(
        {
          message:
            "Tài khoản không thuộc nhóm được quản lý.",
        },
        { status: 403 }
      );
    }

    const response = await fetch(
      `${BASE_URL}/CapNhatThongTinNguoiDung`,
      {
        method: "PUT",
        headers,
        body: JSON.stringify({
          taiKhoan,
          matKhau,
          hoTen,
          email,
          soDt,
          maNhom: group,
          maLoaiNguoiDung: role,
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(20000),
      }
    );

    const result = await readApiResponse(response);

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
            "Cập nhật người dùng thất bại.",
        },
        { status: 502 }
      );
    }

    if (result === null) {
      return NextResponse.json(
        {
          message:
            "Chưa xác nhận được kết quả. Hãy kiểm tra danh sách trước khi thử lại.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      message:
        "Đã gửi yêu cầu cập nhật thành công!",
    });
  } catch (error) {
    console.error(
      "Lỗi cập nhật người dùng:",
      error
    );

    return NextResponse.json(
      {
        message:
          "Không thể xác nhận kết quả cập nhật. Kiểm tra lại dữ liệu trước khi gửi tiếp.",
      },
      { status: 502 }
    );
  }
}
