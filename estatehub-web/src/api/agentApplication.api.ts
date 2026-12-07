import api from './axios';

export interface AgentApplication {
  documentId: string;
  fullName: string;
  applicationStatus: 'pending' | 'approved' | 'rejected';
  adminNote?: string | null;
  createdAt: string;
}

export interface ApplyPayload {
  fullName: string;
  phone: string;
  licenseNumber: string;
  experienceYears: number;
  bio?: string;
}

export const applyAsAgent = async (data: ApplyPayload): Promise<void> => {
  await api.post('/agent-applications', { data });
};

export const getMyApplications = async (): Promise<AgentApplication[]> => {
  const res = await api.get<{ data: AgentApplication[] }>('/agent-applications');
  return res.data.data;
};