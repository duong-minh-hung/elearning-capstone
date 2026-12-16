
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function GET() {
  const cookieStore = await cookies();

  const accessToken = cookieStore.get(
    "elearning_access_token"
  )?.value;

  const tokenCybersoft = process.env.CYBERSOFT_TOKEN;

  if (!accessToken) {
    return NextResponse.json(
      { message: "Bạn chưa đăng nhập." },
      { status: 401 }
    );
  }

  if (!tokenCybersoft) {
    return NextResponse.json(
      { message: "Chưa cấu hình CYBERSOFT_TOKEN." },
      { status: 500 }
    );
  }

  try {
    const response = await fetch(
      "https://elearningnew.cybersoft.edu.vn/api/QuanLyNguoiDung/ThongTinTaiKhoan",
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          TokenCybersoft: tokenCybersoft,
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({}),
        cache: "no-store",
      }
    );

    const rawData = await response.text();

    let data: unknown;

    try {
      data = JSON.parse(rawData);
    } catch {
      return NextResponse.json(
        {
          message:
            `API thông tin tài khoản trả về dữ liệu không hợp lệ (HTTP ${response.status}).`,
        },
        { status: 502 }
      );
    }

    const result = data as {
      statusCode?: number;
      message?: string;
      content?: unknown;
    };

    if (
      !response.ok ||
      (typeof result.statusCode === "number" &&
        result.statusCode >= 400)
    ) {
      const status = !response.ok
        ? response.status
        : result.statusCode!;

      return NextResponse.json(
        {
          message:
            result.message ||
            "Không thể lấy thông tin tài khoản.",
        },
        {
          status:
            status >= 400 && status <= 599
              ? status
              : 502,
        }
      );
    }

    const profile =
      result.content &&
      typeof result.content === "object" &&
      !Array.isArray(result.content)
        ? result.content
        : data;

    if (
      !profile ||
      typeof profile !== "object" ||
      Array.isArray(profile) ||
      typeof (profile as Record<string, unknown>)
        .taiKhoan !== "string"
    ) {
      return NextResponse.json(
        { message: "Thông tin tài khoản không đúng định dạng." },
        { status: 502 }
      );
    }

    return NextResponse.json(profile, {
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json(
      { message: "Không thể kết nối API Cybersoft." },
      { status: 502 }
    );
  }
}
