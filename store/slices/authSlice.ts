import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { AuthUserSummary } from "@/lib/types";

interface AuthState {
  user: AuthUserSummary | null;
  initialized: boolean;
}

const initialState: AuthState = {
  user: null,
  initialized: false,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setAuthUser(state, action: PayloadAction<AuthUserSummary | null>) {
      state.user = action.payload;
      state.initialized = true;
    },
    clearAuthUser(state) {
      state.user = null;
      state.initialized = true;
    },
  },
});

export const { setAuthUser, clearAuthUser } = authSlice.actions;
export default authSlice.reducer;
