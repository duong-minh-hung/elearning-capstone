
import {
  createAsyncThunk,
  createSlice,
} from "@reduxjs/toolkit";
import axios from "axios";

import api from "../../services/api";
import type { Course } from "../../types/course";

interface CourseState {
  courses: Course[];
  loading: boolean;
  error: string | null;
}

const initialState: CourseState = {
  courses: [],
  loading: false,
  error: null,
};

export const getAllCourses = createAsyncThunk<
  Course[],
  void,
  { rejectValue: string }
>(
  "course/getAllCourses",
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get<Course[]>("/courses");
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        return rejectWithValue(
          error.response?.data?.message ||
            "Không thể tải danh sách khóa học"
        );
      }

      return rejectWithValue("Đã xảy ra lỗi không xác định");
    }
  }
);

const courseSlice = createSlice({
  name: "course",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(getAllCourses.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getAllCourses.fulfilled, (state, action) => {
        state.loading = false;
        state.courses = action.payload;
      })
      .addCase(getAllCourses.rejected, (state, action) => {
        state.loading = false;
        state.error =
          action.payload || "Không tải được khóa học";
      });
  },
});

export default courseSlice.reducer;
