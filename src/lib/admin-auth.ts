
import { cookies } from "next/headers";

const API_URL =
  "https://elearningnew.cybersoft.edu.vn/api/QuanLyNguoiDung/ThongTinTaiKhoan";

type AdminAccess =
  | { status: "authorized"; taiKhoan: string }
  | { status: "unauthenticated" }
  | { status: "forbidden" }
  | { status: "unavailable" };

type AccountInfo = {
  taiKhoan?: string;
  maLoaiNguoiDung?: string;
};

export async function checkAdminAccess(): Promise<AdminAccess> {
  const cookieStore = await cookies();

  const accessToken = cookieStore.get(
    "elearning_access_token"
  )?.value;

  const tokenCybersoft = process.env.CYBERSOFT_TOKEN;

  if (!accessToken) {
    return { status: "unauthenticated" };
  }

  if (!tokenCybersoft) {
    console.error("Thiếu CYBERSOFT_TOKEN");
    return { status: "unavailable" };
  }

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        TokenCybersoft: tokenCybersoft,
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({}),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });

    if (response.status === 401) {
      return { status: "unauthenticated" };
    }

    if (response.status === 403) {
      return { status: "forbidden" };
    }

    if (!response.ok) {
      console.error(
        "Lỗi kiểm tra Admin:",
        response.status
      );
      return { status: "unavailable" };
    }

    const raw: unknown = await response.json();

    if (!raw || typeof raw !== "object") {
      return { status: "unavailable" };
    }

    const result = raw as Record<string, unknown>;

    const account =
      result.content &&
      typeof result.content === "object" &&
      !Array.isArray(result.content)
        ? (result.content as AccountInfo)
        : (raw as AccountInfo);

    if (
      typeof account.taiKhoan !== "string" ||
      typeof account.maLoaiNguoiDung !== "string"
    ) {
      return { status: "unavailable" };
    }

    if (account.maLoaiNguoiDung !== "GV") {
      return { status: "forbidden" };
    }

    return {
      status: "authorized",
      taiKhoan: account.taiKhoan,
    };
  } catch (error) {
    console.error("Không thể kiểm tra quyền Admin:", error);

    return { status: "unavailable" };
  }
}
