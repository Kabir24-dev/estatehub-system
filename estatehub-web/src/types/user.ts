export interface Role {
  name: string;
  type: string; // 'customer' | 'agent'
}

export interface AgentLink {
  documentId: string;
  fullName: string;
}

export interface User {
  id: number;
  documentId?: string;
  username: string;
  email: string;
  phone?: string | null;
  role?: Role | null;
  agent?: AgentLink | null;
  avatarUrl?: string | null;
}

export interface AuthResponse {
  jwt: string;
  user: User;
}

export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
  phone?: string;
}