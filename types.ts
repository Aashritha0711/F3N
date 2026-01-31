// types.ts

// User type for frontend (without password, used for session/storage)
export interface User {
  id: string;
  name: string;
  email: string;
  role: 'DOCTOR' | 'PATIENT';
  speciality?: string;
}

export interface AuthenticatedUser extends User {
  token: string; // JWT from backend
}

export interface UserWithPassword extends User {
  password: string;
}




// Patient info for notes
export interface PatientData {
  id: string;
  name: string;
  mobileOrEmail: string;
  dob: string;
  age?: number;
}

// SOAP content structure
export interface SoapContent {
  subjective: string;
  objective: string;
  assessment: string;
  plan: string[];
}

// Attachments for notes
export interface NoteAttachment {
  id: string;
  name: string;
  type: string;
}

// Note structure
export interface Note {
  id: string;
  doctorId: string;
  patientId: string;       // Patient-level ACL

  title: string;
  soap: {
    subjective: string;
    objective: string;
    assessment: string;
    plan: string[];
  };
  transcript: string;
  createdAt: number;       // epoch ms (from backend mapping)
  tags: string[];
  patient?: Patient;
  audioUrl?: string;
  attachments?: NoteAttachment[];
  
}

export interface AuthResponse {
  user: AuthenticatedUser;
}


export interface Patient {
  id: string;
  name: string;
  dob: string;
  gender: string;
  chiefComplaint: string;
}
// App views
export enum AppView {
  DASHBOARD = 'DASHBOARD',
  NEW_SCRIBE = 'NEW_SCRIBE',
  NOTE_DETAILS = 'NOTE_DETAILS'
}

// Processing state for UI
export interface ProcessingState {
  isProcessing: boolean;
  statusMessage: string;
  errorMessage?: string;
}

// Audio recording info
export interface AudioRecording {
  blob: Blob;
  url: string;
  duration: number;
}
