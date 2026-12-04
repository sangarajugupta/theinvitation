import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

interface UiState {
  navigating: boolean;
  activeRequests: number;
  toastMessage: string | null;
}

const initialState: UiState = {
  navigating: false,
  activeRequests: 0,
  toastMessage: null,
};

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    startNavigation(state) {
      state.navigating = true;
    },
    stopNavigation(state) {
      state.navigating = false;
    },
    incrementRequests(state) {
      state.activeRequests += 1;
    },
    decrementRequests(state) {
      state.activeRequests = Math.max(0, state.activeRequests - 1);
    },
    showToast(state, action: PayloadAction<string>) {
      state.toastMessage = action.payload;
    },
    clearToast(state) {
      state.toastMessage = null;
    },
  },
});

export const {
  startNavigation,
  stopNavigation,
  incrementRequests,
  decrementRequests,
  showToast,
  clearToast,
} = uiSlice.actions;

export default uiSlice.reducer;
