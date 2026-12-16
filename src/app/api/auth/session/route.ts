
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function GET() {
  const cookieStore = await cookies();

  const token = cookieStore.get(
    "elearning_access_token"
  )?.value;

  const savedUser = cookieStore.get(
    "elearning_user"
  )?.value;

  if (!token || !savedUser) {
    return NextResponse.json(
      { user: null },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const user = JSON.parse(
      decodeURIComponent(savedUser)
    );

    return NextResponse.json(
      { user },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { user: null },
      { headers: { "Cache-Control": "no-store" } }
    );
  }
}
