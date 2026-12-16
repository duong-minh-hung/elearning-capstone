
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export interface AuthUser {
  taiKhoan: string;
  hoTen: string;
  email: string;
  maLoaiNguoiDung: string;
}

interface AuthState {
  user: AuthUser | null;
  checking: boolean;
}

const initialState: AuthState = {
  user: null,
  checking: true,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setUser(state, action: PayloadAction<AuthUser>) {
      state.user = action.payload;
      state.checking = false;
    },

    clearUser(state) {
      state.user = null;
      state.checking = false;
    },

    finishChecking(state) {
      state.checking = false;
    },
  },
});

export const {
  setUser,
  clearUser,
  finishChecking,
} = authSlice.actions;

export default authSlice.reducer;
