
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { checkAdminAccess } from "../../../../lib/admin-auth";
import type { AdminUser } from "../../../../types/user";

const BASE_URL =
  "https://elearningnew.cybersoft.edu.vn/api/QuanLyNguoiDung";

type NewUserBody = {
  taiKhoan?: string;
  matKhau?: string;
  hoTen?: string;
  email?: string;
  soDT?: string;
  maLoaiNguoiDung?: string;
};

function getApiMessage(data: unknown): string | null {
  if (typeof data === "string") {
    return data;
  }

  if (data && typeof data === "object") {
    const obj = data as Record<string, unknown>;

    if (typeof obj.message === "string") {
      return obj.message;
    }

    if (typeof obj.content === "string") {
      return obj.content;
    }
  }

  return null;
}

async function requireAdmin() {
  const access = await checkAdminAccess();

  if (access.status === "unauthenticated") {
    return NextResponse.json(
      { message: "Vui lòng đăng nhập." },
      { status: 401 }
    );
  }

  if (access.status === "forbidden") {
    return NextResponse.json(
      { message: "Bạn không có quyền quản trị." },
      { status: 403 }
    );
  }

  if (access.status === "unavailable") {
    return NextResponse.json(
      { message: "Chưa thể xác minh quyền quản trị." },
      { status: 503 }
    );
  }

  return null;
}

// =======================================
// GET - LẤY DANH SÁCH NGƯỜI DÙNG
// =======================================

export async function GET() {
  const denied = await requireAdmin();

  if (denied) {
    return denied;
  }

  const token = process.env.CYBERSOFT_TOKEN;
  const group = process.env.CYBERSOFT_GROUP || "GP10";

  if (!token) {
    return NextResponse.json(
      { message: "Thiếu CYBERSOFT_TOKEN." },
      { status: 500 }
    );
  }

  const url = new URL(
    `${BASE_URL}/LayDanhSachNguoiDung`
  );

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

    const raw = await response.text();

    let data: unknown;

    try {
      data = JSON.parse(raw);
    } catch {
      return NextResponse.json(
        {
          message:
            "Cybersoft trả về dữ liệu không hợp lệ.",
        },
        { status: 502 }
      );
    }

    if (!response.ok) {
      return NextResponse.json(
        {
          message:
            getApiMessage(data) ||
            `Lấy danh sách thất bại (HTTP ${response.status}).`,
        },
        { status: response.status }
      );
    }

    let users: unknown = data;

    if (
      data &&
      typeof data === "object" &&
      !Array.isArray(data)
    ) {
      const obj = data as Record<string, unknown>;

      if (Array.isArray(obj.content)) {
        users = obj.content;
      }
    }

    if (!Array.isArray(users)) {
      return NextResponse.json(
        {
          message:
            "Danh sách người dùng không đúng định dạng.",
        },
        { status: 502 }
      );
    }

    // Chỉ trả về trường cần dùng.
    // Không gửi mật khẩu hay accessToken về frontend.
    const safeUsers: AdminUser[] = users
      .filter(
        (item): item is Record<string, unknown> =>
          item !== null &&
          typeof item === "object" &&
          !Array.isArray(item) &&
          typeof item.taiKhoan === "string"
      )
      .map((item) => ({
        taiKhoan: String(item.taiKhoan),
        hoTen: String(item.hoTen ?? ""),
        email: String(item.email ?? ""),
        soDT: String(item.soDT ?? item.soDt ?? ""),
        maNhom: String(item.maNhom ?? group),
        maLoaiNguoiDung: String(
          item.maLoaiNguoiDung ?? ""
        ),
      }));

    return NextResponse.json(safeUsers);
  } catch (error) {
    console.error("Lỗi lấy danh sách người dùng:", error);

    return NextResponse.json(
      {
        message:
          "Không thể kết nối Cybersoft. Vui lòng thử lại.",
      },
      { status: 502 }
    );
  }
}

// =======================================
// POST - THÊM NGƯỜI DÙNG
// =======================================

export async function POST(request: Request) {
  const denied = await requireAdmin();

  if (denied) {
    return denied;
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

  let body: NewUserBody;

  try {
    const rawBody: unknown = await request.json();

    if (
      !rawBody ||
      typeof rawBody !== "object" ||
      Array.isArray(rawBody)
    ) {
      throw new Error("Invalid body");
    }

    body = rawBody as NewUserBody;
  } catch {
    return NextResponse.json(
      { message: "Dữ liệu gửi lên không hợp lệ." },
      { status: 400 }
    );
  }

  const {
    taiKhoan,
    matKhau,
    hoTen,
    email,
    soDT,
    maLoaiNguoiDung,
  } = body;

  if (
    typeof taiKhoan !== "string" ||
    typeof matKhau !== "string" ||
    typeof hoTen !== "string" ||
    typeof email !== "string" ||
    typeof soDT !== "string" ||
    typeof maLoaiNguoiDung !== "string"
  ) {
    return NextResponse.json(
      { message: "Vui lòng nhập đầy đủ thông tin." },
      { status: 400 }
    );
  }

  const username = taiKhoan.trim();
  const fullName = hoTen.trim();
  const userEmail = email.trim();
  const phone = soDT.trim();

  if (!username || !fullName || !userEmail || !phone) {
    return NextResponse.json(
      { message: "Không được bỏ trống thông tin." },
      { status: 400 }
    );
  }

  if (/\s/.test(username)) {
    return NextResponse.json(
      { message: "Tài khoản không được chứa khoảng trắng." },
      { status: 400 }
    );
  }

  if (matKhau.length < 6) {
    return NextResponse.json(
      { message: "Mật khẩu phải có ít nhất 6 ký tự." },
      { status: 400 }
    );
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(userEmail)) {
    return NextResponse.json(
      { message: "Email không hợp lệ." },
      { status: 400 }
    );
  }

  if (!/^\d{9,11}$/.test(phone)) {
    return NextResponse.json(
      { message: "Số điện thoại phải có 9–11 chữ số." },
      { status: 400 }
    );
  }

  if (!["HV", "GV"].includes(maLoaiNguoiDung)) {
    return NextResponse.json(
      { message: "Vai trò người dùng không hợp lệ." },
      { status: 400 }
    );
  }

  try {
    const response = await fetch(
      `${BASE_URL}/ThemNguoiDung`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          TokenCybersoft: token,
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          taiKhoan: username,
          matKhau,
          hoTen: fullName,
          email: userEmail,
          soDt: phone,
          maNhom: group,
          maLoaiNguoiDung,
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(20000),
      }
    );

    const raw = await response.text();
    let data: unknown = raw;

    if (raw.trim()) {
      try {
        data = JSON.parse(raw);
      } catch {
        // Cybersoft có thể trả về text thuần.
      }
    }

    const message = getApiMessage(data);

    if (!response.ok) {
      return NextResponse.json(
        {
          message:
            message ||
            `Thêm người dùng thất bại (HTTP ${response.status}).`,
        },
        { status: response.status }
      );
    }

    if (
      data &&
      typeof data === "object" &&
      "statusCode" in data &&
      typeof data.statusCode === "number" &&
      data.statusCode >= 400
    ) {
      return NextResponse.json(
        {
          message: message || "Thêm người dùng thất bại.",
        },
        { status: 502 }
      );
    }

    if (!raw.trim()) {
      return NextResponse.json(
        {
          message:
            "Chưa xác nhận được kết quả tạo tài khoản. Hãy kiểm tra danh sách trước khi thử lại.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json(
      {
        message: "Thêm người dùng thành công!",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Lỗi thêm người dùng:", error);

    return NextResponse.json(
      {
        message:
          "Không thể xác nhận kết quả tạo tài khoản. Kiểm tra danh sách trước khi gửi lại.",
      },
      { status: 502 }
    );
  }
}
