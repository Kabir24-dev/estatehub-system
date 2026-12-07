import type { AgentSummary, Property } from './property';

export interface WishlistEntry {
  id: number;
  documentId: string;
  createdAt: string;
  property?: Property | null;
}

export interface Inquiry {
  id: number;
  documentId: string;
  message: string;
  name: string;
  email: string;
  phone?: string | null;
  inquiryStatus: 'new' | 'contacted' | 'closed';
  createdAt: string;
  property?: Property | null;
}

export type TimeSlot = 'morning' | 'afternoon' | 'evening';
export type AppointmentStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed';

export interface Appointment {
  id: number;
  documentId: string;
  appointmentDate: string; // YYYY-MM-DD
  timeSlot: TimeSlot;
  appointmentStatus: AppointmentStatus;
  notes?: string | null;
  property?: Property | null;
  agent?: AgentSummary | null;
}