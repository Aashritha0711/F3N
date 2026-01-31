// src/services/api.ts
import axios from 'axios';
import { User, UserWithPassword, AuthenticatedUser, Note } from '../../types';

// ----------------------------------
// Axios instance
// ----------------------------------
export const apiClient = axios.create({
  baseURL: 'http://localhost:3001/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// ----------------------------------
// Auth token helper
// ----------------------------------
export const setAuthToken = (token?: string) => {
  if (token) {
    apiClient.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    delete apiClient.defaults.headers.common['Authorization'];
  }
};

// ----------------------------------
// AUTH
// ----------------------------------
export const auth = {
  login: async (
    data: { email: string; password: string; role: 'DOCTOR' | 'PATIENT' }
  ): Promise<AuthenticatedUser> => {
    const res = await apiClient.post<{ user: AuthenticatedUser }>(
      '/auth/login',
      data
    );
    return res.data.user;
  },

  signup: async (data: UserWithPassword): Promise<AuthenticatedUser> => {
    const res = await apiClient.post<{ user: AuthenticatedUser }>(
      '/auth/signup',
      data
    );
    return res.data.user;
  },
};

// ----------------------------------
// USERS
// ----------------------------------
export const users = {
  getAll: async (): Promise<User[]> => {
    const res = await apiClient.get<{ users: User[] }>('/users');
    return res.data.users;
  },
};

// ----------------------------------
// NOTES
// ----------------------------------
export const notes = {
  getAll: async (): Promise<Note[]> => {
    const res = await apiClient.get<{ notes: Note[] }>('/notes');
    return res.data.notes;
  },

  getById: async (id: string): Promise<Note> => {
    const res = await apiClient.get<{ note: Note }>(`/notes/${id}`);
    return res.data.note;
  },

  create: async (note: Partial<Note>): Promise<Note> => {
    const res = await apiClient.post<{ note: Note }>('/notes', note);
    return res.data.note;
  },

  update: async (id: string, note: Partial<Note>): Promise<Note> => {
    const res = await apiClient.put<{ note: Note }>(`/notes/${id}`, note);
    return res.data.note;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/notes/${id}`);
  },
};

// ----------------------------------
// EXPORT
// ----------------------------------
export default {
  apiClient,
  setAuthToken,
  auth,
  users,
  notes,
};
