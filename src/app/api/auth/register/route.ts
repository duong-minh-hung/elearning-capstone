
import { NextResponse } from "next/server";

interface RegisterRequest {
  taiKhoan: string;
  matKhau: string;
  hoTen: string;
  soDT: string;
  email: string;
}

function getApiMessage(data: unknown): string | null {
  if (typeof data === "string") {
    return data.trim() || null;
  }

  if (data && typeof data === "object") {
    const result = data as Record<string, unknown>;

    if (typeof result.message === "string") {
      return result.message;
    }

    if (typeof result.title === "string") {
      return result.title;
    }
  }

  return null;
}

export async function POST(request: Request) {
  const token = process.env.CYBERSOFT_TOKEN;
  const maNhom = process.env.CYBERSOFT_GROUP || "GP10";

  if (!token) {
    return NextResponse.json(
      { message: "Chưa cấu hình CYBERSOFT_TOKEN." },
      { status: 500 }
    );
  }

  let body: RegisterRequest;

  try {
    body = (await request.json()) as RegisterRequest;
  } catch {
    return NextResponse.json(
      { message: "Dữ liệu đăng ký không hợp lệ." },
      { status: 400 }
    );
  }

  const taiKhoan = body.taiKhoan?.trim();
  const matKhau = body.matKhau;
  const hoTen = body.hoTen?.trim();
  const soDT = body.soDT?.trim();
  const email = body.email?.trim();

  if (!taiKhoan || !matKhau || !hoTen || !soDT || !email) {
    return NextResponse.json(
      { message: "Vui lòng nhập đầy đủ thông tin." },
      { status: 400 }
    );
  }

  if (taiKhoan.length < 4 || matKhau.length < 6) {
    return NextResponse.json(
      { message: "Tài khoản hoặc mật khẩu quá ngắn." },
      { status: 400 }
    );
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { message: "Email không hợp lệ." },
      { status: 400 }
    );
  }

  if (!/^\d{9,11}$/.test(soDT)) {
    return NextResponse.json(
      { message: "Số điện thoại không hợp lệ." },
      { status: 400 }
    );
  }

  try {
    const response = await fetch(
      "https://elearningnew.cybersoft.edu.vn/api/QuanLyNguoiDung/DangKy",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          TokenCybersoft: token,
        },
        body: JSON.stringify({
          taiKhoan,
          matKhau,
          hoTen,
          soDT,
          email,
          maNhom,
        }),
        cache: "no-store",
      }
    );

    const contentType =
      response.headers.get("content-type") || "";

    const rawData = await response.text();

    let data: unknown = null;

    if (rawData.trim()) {
      try {
        data = JSON.parse(rawData);
      } catch {
        // Một số lỗi từ API được trả về dạng văn bản.
        if (contentType.includes("text/plain")) {
          data = rawData;
        }
      }
    }

    const apiMessage = getApiMessage(data);

    if (!response.ok) {
      return NextResponse.json(
        {
          message:
            apiMessage ||
            `Đăng ký thất bại. API trả về HTTP ${response.status}.`,
          status: response.status,
        },
        { status: response.status }
      );
    }

    // Không xem phản hồi HTML hoặc rỗng là thành công.
    if (data === null) {
      return NextResponse.json(
        {
          message:
            "Máy chủ trả về phản hồi không xác định.",
          status: response.status,
          contentType,
        },
        { status: 502 }
      );
    }

    if (typeof data === "string") {
      const isSuccess =
        /thành công|success|successful/i.test(data);

      if (!isSuccess) {
        return NextResponse.json(
          {
            message: data,
            status: response.status,
          },
          { status: 502 }
        );
      }
    }

    if (typeof data === "object" && data !== null) {
      const result = data as Record<string, unknown>;

      if (
        result.statusCode !== undefined &&
        typeof result.statusCode === "number" &&
        result.statusCode >= 400
      ) {
        return NextResponse.json(
          {
            message: apiMessage || "Đăng ký thất bại.",
          },
          { status: result.statusCode }
        );
      }
    }

    return NextResponse.json({
      message: "Đăng ký tài khoản thành công!",
    });
  } catch (error) {
    console.error(
      "Lỗi kết nối API đăng ký:",
      error instanceof Error ? error.message : "Unknown error"
    );

    return NextResponse.json(
      {
        message: "Không thể kết nối máy chủ Cybersoft.",
      },
      { status: 502 }
    );
  }
}
