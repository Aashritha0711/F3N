import { User, Note } from '../../types';

export const db = {
  // Authentication
  login: async ({
    email,
    role,
    password
  }: {
    email: string;
    role: 'DOCTOR' | 'PATIENT';
    password: string;
  }): Promise<User | null> => {
    try {
      // Normally, you would call your backend API here
      const session = localStorage.getItem('mock_users');
      const users: User[] = session ? JSON.parse(session) : [];
      const user = users.find(u => u.email === email && u.role === role);
      if (user) {
        localStorage.setItem('scriberyte_session', JSON.stringify(user));
        return user;
      }
      return null;
    } catch (e) {
      console.error('Login Error:', e);
      return null;
    }
  },

  signup: async (userData: Partial<User>): Promise<User | null> => {
    try {
      const newUser: User = {
        ...userData,
        id: crypto.randomUUID(),
      } as User;

      // Save to local mock storage
      const session = localStorage.getItem('mock_users');
      const users: User[] = session ? JSON.parse(session) : [];
      users.push(newUser);
      localStorage.setItem('mock_users', JSON.stringify(users));

      localStorage.setItem('scriberyte_session', JSON.stringify(newUser));
      return newUser;
    } catch (e) {
      console.error('Signup Error:', e);
      return null;
    }
  },

  logout: () => {
    localStorage.removeItem('scriberyte_session');
  },

  getCurrentUser: (): User | null => {
    const session = localStorage.getItem('scriberyte_session');
    return session ? JSON.parse(session) : null;
  },

  // User Management
  getUsers: async (): Promise<User[]> => {
    try {
      const session = localStorage.getItem('mock_users');
      return session ? JSON.parse(session) : [];
    } catch (e) {
      console.error('Get Users Error:', e);
      return [];
    }
  },

  // Notes
  getNotes: async (currentUser: User): Promise<Note[]> => {
    try {
      const stored = localStorage.getItem('mock_notes');
      const all: Note[] = stored ? JSON.parse(stored) : [];
      return currentUser.role === 'DOCTOR' ? all : all.filter(n => n.patientId === currentUser.id);
    } catch (e) {
      console.error('Get Notes Error:', e);
      return [];
    }
  },

  saveNote: async (note: Note): Promise<boolean> => {
    try {
      const stored = localStorage.getItem('mock_notes');
      const all: Note[] = stored ? JSON.parse(stored) : [];
      all.push(note);
      localStorage.setItem('mock_notes', JSON.stringify(all));
      return true;
    } catch (e) {
      console.error('Save Note Error:', e);
      return false;
    }
  },

deleteNote: async (id: string, currentUser: User): Promise<boolean> => {
  try {
    if (!currentUser) {
      throw new Error('Unauthorized');
    }

    const stored = localStorage.getItem('mock_notes');
    let all: Note[] = stored ? JSON.parse(stored) : [];

    const noteToDelete = all.find(n => n.id === id);
    if (!noteToDelete) {
      console.warn('Note not found');
      return false;
    }

    // Authorization check (VERY IMPORTANT)
    if (noteToDelete.doctorId !== currentUser.id) {
      throw new Error('You are not allowed to delete this note');
    }

    const updated = all.filter(n => n.id !== id);
    localStorage.setItem('mock_notes', JSON.stringify(updated));

    return true;
  } catch (e) {
    console.error('Delete Note Error:', e);
    return false;
  }
}

};
