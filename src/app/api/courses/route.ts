
import { NextResponse } from "next/server";

export async function GET() {
  const token = process.env.CYBERSOFT_TOKEN;
  const group = process.env.CYBERSOFT_GROUP || "GP10";

  if (!token) {
    return NextResponse.json(
      { message: "Chưa cấu hình CYBERSOFT_TOKEN" },
      { status: 500 }
    );
  }

  const url = new URL(
    "https://elearningnew.cybersoft.edu.vn/api/QuanLyKhoaHoc/LayDanhSachKhoaHoc"
  );

  url.searchParams.set("MaNhom", group);

  try {
    const response = await fetch(url.toString(), {
      headers: {
        Accept: "application/json",
        TokenCybersoft: token,
      },
      cache: "no-store",
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        {
          message:
            data?.message || "Không lấy được danh sách khóa học",
        },
        { status: response.status }
      );
    }

    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      { message: "Không thể kết nối API Cybersoft" },
      { status: 502 }
    );
  }
}
