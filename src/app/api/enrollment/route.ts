
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const API_URL =
  "https://elearningnew.cybersoft.edu.vn/api/QuanLyKhoaHoc";

type Action = "register" | "cancel";

function getErrorMessage(data: unknown): string | null {
  if (typeof data === "string") return data;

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

export async function POST(request: Request) {
  const cookieStore = await cookies();

  const accessToken =
    cookieStore.get("elearning_access_token")?.value;

  const userCookie =
    cookieStore.get("elearning_user")?.value;

  const tokenCybersoft = process.env.CYBERSOFT_TOKEN;

  if (!accessToken || !userCookie) {
    return NextResponse.json(
      { message: "Vui lòng đăng nhập để tiếp tục." },
      { status: 401 }
    );
  }

  if (!tokenCybersoft) {
    return NextResponse.json(
      { message: "Chưa cấu hình CYBERSOFT_TOKEN." },
      { status: 500 }
    );
  }

  let taiKhoan = "";

  try {
    const user = JSON.parse(
      decodeURIComponent(userCookie)
    ) as { taiKhoan?: string };

    taiKhoan = user.taiKhoan || "";
  } catch {
    return NextResponse.json(
      { message: "Phiên đăng nhập không hợp lệ." },
      { status: 401 }
    );
  }

  if (!taiKhoan) {
    return NextResponse.json(
      { message: "Không tìm thấy tài khoản." },
      { status: 401 }
    );
  }

  let body: {
    maKhoaHoc?: string;
    action?: Action;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { message: "Dữ liệu gửi lên không hợp lệ." },
      { status: 400 }
    );
  }

  const maKhoaHoc = body.maKhoaHoc?.trim();
  const action = body.action;

  if (
    !maKhoaHoc ||
    (action !== "register" && action !== "cancel")
  ) {
    return NextResponse.json(
      { message: "Thiếu mã khóa học hoặc thao tác." },
      { status: 400 }
    );
  }

  const endpoint =
    action === "register"
      ? "DangKyKhoaHoc"
      : "HuyGhiDanh";

  try {
    const response = await fetch(
      `${API_URL}/${endpoint}`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          TokenCybersoft: tokenCybersoft,
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          maKhoaHoc,
          taiKhoan,
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(20000),
      }
    );

    const raw = await response.text();

    let data: unknown = raw;

    try {
      data = JSON.parse(raw);
    } catch {
      // Một số phản hồi thành công có thể là text.
    }

    if (!response.ok) {
      return NextResponse.json(
        {
          message:
            getErrorMessage(data) ||
            `Thao tác thất bại (HTTP ${response.status}).`,
        },
        { status: response.status }
      );
    }

    // Nếu API bọc lỗi trong response JSON.
    if (
      data &&
      typeof data === "object" &&
      "statusCode" in data &&
      typeof data.statusCode === "number" &&
      data.statusCode >= 400
    ) {
      return NextResponse.json(
        {
          message:
            getErrorMessage(data) ||
            "Không thể thực hiện thao tác.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      message:
        getErrorMessage(data) ||
        (action === "register"
          ? "Ghi danh khóa học thành công!"
          : "Hủy ghi danh thành công!"),
    });
  } catch (error) {
    console.error("Lỗi API ghi danh:", error);

    return NextResponse.json(
      {
        message:
          "Không thể kết nối Cybersoft. Chưa xác định được thao tác có thành công hay không.",
      },
      { status: 502 }
    );
  }
}
