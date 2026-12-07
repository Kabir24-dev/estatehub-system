import { createContext } from 'react';
import type { RegisterPayload, User } from '../types/user';

export interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => void;
  refresh: () => Promise<void>; // reload the user after a profile or photo change
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);