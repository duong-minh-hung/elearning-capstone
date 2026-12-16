
"use client";

import { useSelector } from "react-redux";
import type { RootState } from "../redux/store";

export default function ReduxCheck() {
  const courseCount = useSelector(
    (state: RootState) => state.course.courses.length
  );

  return (
    <p>
      Redux hoạt động! Số khóa học hiện tại: {courseCount}
    </p>
  );
}
