import api from './axios';
import type { Appointment, AppointmentStatus, TimeSlot } from '../types/account';

export const bookAppointment = async (payload: {
  property: string;
  appointmentDate: string;
  timeSlot: TimeSlot;
  notes?: string;
}): Promise<Appointment> => {
  const res = await api.post<{ data: Appointment }>('/appointments', { data: payload });
  return res.data.data;
};

export const getAppointments = async (): Promise<Appointment[]> => {
  const res = await api.get<{ data: Appointment[] }>(
    '/appointments?populate[0]=property&populate[1]=agent&sort=appointmentDate:desc&pagination[pageSize]=50'
  );
  return res.data.data;
};

export const updateAppointmentStatus = async (
  id: string,
  appointmentStatus: AppointmentStatus
): Promise<void> => {
  await api.put(`/appointments/${id}`, { data: { appointmentStatus } });
};