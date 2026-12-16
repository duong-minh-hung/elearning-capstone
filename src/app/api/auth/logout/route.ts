
import { NextResponse } from "next/server";

export async function POST() {
  const response = NextResponse.json({
    message: "Đăng xuất thành công!",
  });

  response.cookies.delete("elearning_access_token");
  response.cookies.delete("elearning_user");

  return response;
}
