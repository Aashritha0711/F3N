export interface Note {
  id: string;
  title: string;
  summary: string;
  transcript: string;
  actionItems: string[];
  createdAt: number;
  tags: string[];
  audioUrl?: string; // URL for playback (session based)
}

export enum AppView {
  DASHBOARD = 'DASHBOARD',
  NEW_SCRIBE = 'NEW_SCRIBE',
  NOTE_DETAILS = 'NOTE_DETAILS'
}

export interface ProcessingState {
  isProcessing: boolean;
  statusMessage: string;
  errorMessage?: string;
}

export interface AudioRecording {
  blob: Blob;
  url: string;
  duration: number;
}