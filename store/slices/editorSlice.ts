import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { StudioEventRecord, StudioShareLink } from "@/lib/dev-store";
import type { InvitePhoto, InviteSubEvent, OccasionType } from "@/lib/types";

export interface EditorEventOption {
  id: string;
  title: string;
  type: OccasionType;
  status: string;
}

interface EditorState {
  event: StudioEventRecord | null;
  allEvents: EditorEventOption[];
  selectedLinkId: string;
  saving: boolean;
  paying: boolean;
  creatingEvent: boolean;
  payModalOpen: boolean;
  shareModalOpen: boolean;
}

const initialState: EditorState = {
  event: null,
  allEvents: [],
  selectedLinkId: "",
  saving: false,
  paying: false,
  creatingEvent: false,
  payModalOpen: false,
  shareModalOpen: false,
};

const editorSlice = createSlice({
  name: "editor",
  initialState,
  reducers: {
    hydrateEditor(
      state,
      action: PayloadAction<{
        event: StudioEventRecord;
        allEvents: EditorEventOption[];
      }>
    ) {
      state.event = action.payload.event;
      state.allEvents = action.payload.allEvents;
      state.selectedLinkId = action.payload.event.shareLinks[0]?.id ?? "";
      state.saving = false;
      state.paying = false;
      state.creatingEvent = false;
      state.payModalOpen = false;
      state.shareModalOpen = false;
    },
    setEditorEvent(state, action: PayloadAction<StudioEventRecord>) {
      state.event = action.payload;
    },
    patchEditorFields(
      state,
      action: PayloadAction<Partial<StudioEventRecord>>
    ) {
      if (!state.event) return;
      state.event = { ...state.event, ...action.payload };
    },
    setEditorSubEvents(state, action: PayloadAction<InviteSubEvent[]>) {
      if (!state.event) return;
      state.event.subEvents = action.payload;
    },
    setEditorPhotos(state, action: PayloadAction<InvitePhoto[]>) {
      if (!state.event) return;
      state.event.photos = action.payload;
    },
    setSelectedLinkId(state, action: PayloadAction<string>) {
      state.selectedLinkId = action.payload;
    },
    addEditorShareLink(state, action: PayloadAction<StudioShareLink>) {
      if (!state.event) return;
      state.event.shareLinks.push(action.payload);
      state.selectedLinkId = action.payload.id;
    },
    updateEditorShareLink(
      state,
      action: PayloadAction<{
        linkId: string;
        patch: Partial<StudioShareLink>;
      }>
    ) {
      if (!state.event) return;
      state.event.shareLinks = state.event.shareLinks.map((link) =>
        link.id === action.payload.linkId
          ? { ...link, ...action.payload.patch }
          : link
      );
    },
    removeEditorShareLink(state, action: PayloadAction<string>) {
      if (!state.event) return;
      const remaining = state.event.shareLinks.filter(
        (l) => l.id !== action.payload
      );
      state.event.shareLinks = remaining;
      if (state.selectedLinkId === action.payload && remaining[0]) {
        state.selectedLinkId = remaining[0].id;
      }
    },
    setEditorSaving(state, action: PayloadAction<boolean>) {
      state.saving = action.payload;
    },
    setEditorPaying(state, action: PayloadAction<boolean>) {
      state.paying = action.payload;
    },
    setEditorCreatingEvent(state, action: PayloadAction<boolean>) {
      state.creatingEvent = action.payload;
    },
    setPayModalOpen(state, action: PayloadAction<boolean>) {
      state.payModalOpen = action.payload;
    },
    setShareModalOpen(state, action: PayloadAction<boolean>) {
      state.shareModalOpen = action.payload;
    },
  },
});

export const {
  hydrateEditor,
  setEditorEvent,
  patchEditorFields,
  setEditorSubEvents,
  setEditorPhotos,
  setSelectedLinkId,
  addEditorShareLink,
  updateEditorShareLink,
  removeEditorShareLink,
  setEditorSaving,
  setEditorPaying,
  setEditorCreatingEvent,
  setPayModalOpen,
  setShareModalOpen,
} = editorSlice.actions;

export default editorSlice.reducer;
