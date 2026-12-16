
import { NextResponse } from "next/server";

interface LoginBody {
  taiKhoan?: string;
  matKhau?: string;
}

interface LoginResult {
  taiKhoan?: string;
  hoTen?: string;
  email?: string;
  maLoaiNguoiDung?: string;
  accessToken?: string;
}

export async function POST(request: Request) {
  const tokenCybersoft = process.env.CYBERSOFT_TOKEN;

  if (!tokenCybersoft) {
    return NextResponse.json(
      { message: "Chưa cấu hình CYBERSOFT_TOKEN." },
      { status: 500 }
    );
  }

  let body: LoginBody;

  try {
    body = (await request.json()) as LoginBody;
  } catch {
    return NextResponse.json(
      { message: "Dữ liệu đăng nhập không hợp lệ." },
      { status: 400 }
    );
  }

  const taiKhoan = body.taiKhoan?.trim();
  const matKhau = body.matKhau;

  if (!taiKhoan || !matKhau) {
    return NextResponse.json(
      { message: "Vui lòng nhập tài khoản và mật khẩu." },
      { status: 400 }
    );
  }

  try {
    const response = await fetch(
      "https://elearningnew.cybersoft.edu.vn/api/QuanLyNguoiDung/DangNhap",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          TokenCybersoft: tokenCybersoft,
        },
        body: JSON.stringify({ taiKhoan, matKhau }),
        cache: "no-store",
      }
    );

    const raw = await response.text();

    let data: unknown = null;

    try {
      data = JSON.parse(raw);
    } catch {
      if (!response.ok) {
        return NextResponse.json(
          {
            message:
              `Đăng nhập thất bại (HTTP ${response.status}).`,
          },
          { status: response.status }
        );
      }

      return NextResponse.json(
        { message: "Phản hồi đăng nhập không hợp lệ." },
        { status: 502 }
      );
    }

    const result = data as {
      message?: string;
      content?: unknown;
      statusCode?: number;
    };

    if (!response.ok ||
        (typeof result.statusCode === "number" &&
         result.statusCode >= 400)) {
      return NextResponse.json(
        {
          message: result.message || "Đăng nhập thất bại.",
        },
        {
          status: !response.ok
            ? response.status
            : result.statusCode!,
        }
      );
    }

    const userData = (
      result.content &&
      typeof result.content === "object" &&
      !Array.isArray(result.content)
        ? result.content
        : data
    ) as LoginResult;

    if (
      !userData ||
      typeof userData.accessToken !== "string" ||
      !userData.accessToken
    ) {
      return NextResponse.json(
        {
          message:
            "API không trả về accessToken hợp lệ.",
        },
        { status: 502 }
      );
    }

    const user = {
      taiKhoan: userData.taiKhoan || taiKhoan,
      hoTen: userData.hoTen || taiKhoan,
      email: userData.email || "",
      maLoaiNguoiDung:
        userData.maLoaiNguoiDung || "",
    };

    const resultResponse = NextResponse.json({
      message: "Đăng nhập thành công!",
      user,
    });

    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax" as const,
      path: "/",
      maxAge: 60 * 60 * 8,
    };

    resultResponse.cookies.set(
      "elearning_access_token",
      userData.accessToken,
      cookieOptions
    );

    resultResponse.cookies.set(
      "elearning_user",
      encodeURIComponent(JSON.stringify(user)),
      cookieOptions
    );

    return resultResponse;
  } catch (error) {
    console.error("Lỗi đăng nhập:", error);

    return NextResponse.json(
      { message: "Không thể kết nối API Cybersoft." },
      { status: 502 }
    );
  }
}
