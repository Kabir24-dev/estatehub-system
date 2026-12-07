export interface AdminStats {
  customers: number;
  agents: number;
  admins: number;
  properties: number;
  pendingApplications: number;
  newInquiries: number;
  pendingAppointments: number;
}

export interface AdminUser {
  id: number;
  documentId: string;
  username: string;
  email: string;
  phone?: string | null;
  blocked: boolean;
  createdAt: string;
  role?: { name: string; type: string } | null;
  agent?: { documentId: string; fullName: string } | null;
  propertyCount: number;
}

export interface AdminAgent {
  documentId: string;
  fullName: string;
  phone?: string | null;
  experienceYears?: number | null;
  propertyCount: number;
  user?: {
    username: string;
    email: string;
    role?: { name: string; type: string } | null;
  } | null;
}

export interface AdminApplication {
  documentId: string;
  fullName: string;
  phone: string;
  licenseNumber: string;
  experienceYears: number;
  bio?: string | null;
  applicationStatus: 'pending' | 'approved' | 'rejected';
  adminNote?: string | null;
  createdAt: string;
  applicant?: { username: string; email: string } | null;
}