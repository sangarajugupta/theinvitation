import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { UserAccountDashboard } from "@/lib/dashboard-service";
import type { OccasionType } from "@/lib/types";

export type AccountTab = "dashboard" | "invites" | "orders" | "account";

interface AccountState {
  activeTab: AccountTab;
  dashboard: UserAccountDashboard | null;
  creatingOccasion: OccasionType | null;
}

const initialState: AccountState = {
  activeTab: "dashboard",
  dashboard: null,
  creatingOccasion: null,
};

const accountSlice = createSlice({
  name: "account",
  initialState,
  reducers: {
    hydrateAccountDashboard(
      state,
      action: PayloadAction<{
        dashboard: UserAccountDashboard;
        tab?: AccountTab;
      }>
    ) {
      state.dashboard = action.payload.dashboard;
      if (action.payload.tab) {
        state.activeTab = action.payload.tab;
      }
    },
    setAccountTab(state, action: PayloadAction<AccountTab>) {
      state.activeTab = action.payload;
    },
    setCreatingOccasion(state, action: PayloadAction<OccasionType | null>) {
      state.creatingOccasion = action.payload;
    },
  },
});

export const {
  hydrateAccountDashboard,
  setAccountTab,
  setCreatingOccasion,
} = accountSlice.actions;

export default accountSlice.reducer;
