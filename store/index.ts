import { configureStore } from "@reduxjs/toolkit";
import accountReducer from "@/store/slices/accountSlice";
import authReducer from "@/store/slices/authSlice";
import editorReducer from "@/store/slices/editorSlice";
import uiReducer from "@/store/slices/uiSlice";

export function makeStore() {
  return configureStore({
    reducer: {
      ui: uiReducer,
      auth: authReducer,
      account: accountReducer,
      editor: editorReducer,
    },
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
