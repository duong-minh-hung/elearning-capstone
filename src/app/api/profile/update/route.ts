
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const BASE_URL =
  "https://elearningnew.cybersoft.edu.vn/api/QuanLyNguoiDung";

interface UpdateBody {
  hoTen?: string;
  email?: string;
  soDT?: string;
  matKhau?: string;
}

interface ProfileData {
  taiKhoan: string;
  hoTen: string;
  email: string;
  soDT?: string;
  soDt?: string;
  maNhom?: string;
  maLoaiNguoiDung?: string;
}

function unwrapData(data: unknown): unknown {
  if (!data || typeof data !== "object") {
    return data;
  }

  const result = data as Record<string, unknown>;

  return result.content &&
    typeof result.content === "object"
    ? result.content
    : data;
}

function getMessage(data: unknown): string | null {
  if (typeof data === "string") {
    return data;
  }

  if (data && typeof data === "object") {
    const result = data as Record<string, unknown>;

    if (typeof result.message === "string") {
      return result.message;
    }
  }

  return null;
}

export async function PUT(request: Request) {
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

  let body: UpdateBody;

  try {
    body = (await request.json()) as UpdateBody;
  } catch {
    return NextResponse.json(
      { message: "Dữ liệu không hợp lệ." },
      { status: 400 }
    );
  }

  const hoTen = body.hoTen?.trim();
  const email = body.email?.trim();
  const soDT = body.soDT?.trim();
  const matKhau = body.matKhau;

  if (!hoTen || !email || !soDT || !matKhau) {
    return NextResponse.json(
      { message: "Vui lòng nhập đầy đủ thông tin." },
      { status: 400 }
    );
  }

  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !/^\d{9,11}$/.test(soDT)
  ) {
    return NextResponse.json(
      { message: "Email hoặc số điện thoại không hợp lệ." },
      { status: 400 }
    );
  }

  const headers = {
    Accept: "application/json",
    "Content-Type": "application/json",
    TokenCybersoft: tokenCybersoft,
    Authorization: `Bearer ${accessToken}`,
  };

  try {
    // Lấy thông tin hiện tại từ API bằng token đăng nhập.
    const profileResponse = await fetch(
      `${BASE_URL}/ThongTinTaiKhoan`,
      {
        method: "POST",
        headers,
        body: JSON.stringify({}),
        cache: "no-store",
      }
    );

    const profileRaw = await profileResponse.text();

    let profileData: unknown;

    try {
      profileData = JSON.parse(profileRaw);
    } catch {
      return NextResponse.json(
        { message: "API tài khoản trả về dữ liệu không hợp lệ." },
        { status: 502 }
      );
    }

    if (!profileResponse.ok) {
      return NextResponse.json(
        {
          message:
            getMessage(profileData) ||
            "Không lấy được thông tin tài khoản.",
        },
        { status: profileResponse.status }
      );
    }

    const profile = unwrapData(profileData) as ProfileData;

    if (
      !profile?.taiKhoan ||
      !profile.maNhom ||
      !profile.maLoaiNguoiDung
    ) {
      return NextResponse.json(
        {
          message:
            "Thiếu mã nhóm hoặc loại người dùng từ API.",
        },
        { status: 502 }
      );
    }

    // Không cho client thay đổi tài khoản hoặc quyền.
    const updateResponse = await fetch(
      `${BASE_URL}/CapNhatThongTinNguoiDung`,
      {
        method: "PUT",
        headers,
        body: JSON.stringify({
          taiKhoan: profile.taiKhoan,
          matKhau,
          hoTen,
          email,
          soDT,
          maNhom: profile.maNhom,
          maLoaiNguoiDung: profile.maLoaiNguoiDung,
        }),
        cache: "no-store",
      }
    );

    const updateRaw = await updateResponse.text();

    let updateData: unknown = null;

    if (updateRaw.trim()) {
      try {
        updateData = JSON.parse(updateRaw);
      } catch {
        if (
          updateResponse.headers
            .get("content-type")
            ?.includes("text/plain")
        ) {
          updateData = updateRaw;
        }
      }
    }

    if (!updateResponse.ok) {
      return NextResponse.json(
        {
          message:
            getMessage(updateData) ||
            `Cập nhật thất bại (HTTP ${updateResponse.status}).`,
        },
        { status: updateResponse.status }
      );
    }

    if (
      updateData &&
      typeof updateData === "object" &&
      "statusCode" in updateData &&
      typeof updateData.statusCode === "number" &&
      updateData.statusCode >= 400
    ) {
      return NextResponse.json(
        {
          message:
            getMessage(updateData) || "Cập nhật thất bại.",
        },
        { status: 502 }
      );
    }

    if (updateData === null) {
      return NextResponse.json(
        {
          message:
            "Chưa xác nhận được kết quả cập nhật từ Cybersoft.",
        },
        { status: 502 }
      );
    }

    const user = {
      taiKhoan: profile.taiKhoan,
      hoTen,
      email,
      maLoaiNguoiDung: profile.maLoaiNguoiDung,
    };

    const response = NextResponse.json({
      message: "Cập nhật thông tin thành công!",
      user,
    });

    response.cookies.set(
      "elearning_user",
      encodeURIComponent(JSON.stringify(user)),
      {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 8,
      }
    );

    return response;
  } catch (error) {
    console.error("Lỗi cập nhật Profile:", error);

    return NextResponse.json(
      { message: "Không thể kết nối API Cybersoft." },
      { status: 502 }
    );
  }
}
