import { factories } from '@strapi/strapi';
import { buildScope, limitToIds } from '../../../utils/access';

const UID = 'api::appointment.appointment';

const TIME_SLOTS = ['morning', 'afternoon', 'evening'];
const MAX_DAYS_AHEAD = 90;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const TRANSITIONS: Record<string, string[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['completed', 'cancelled'],
  cancelled: [],
  completed: [],
};
const AGENT_STATUSES = ['confirmed', 'cancelled', 'completed'];
const bookingLocks = new Set<string>();

const parseDate = (value: string): Date | null => {
  if (!DATE_PATTERN.test(value)) return null;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const real =
    date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
  return real ? date : null;
};

export default factories.createCoreController(UID, ({ strapi }) => ({
  // POST /api/appointments (customers only)
  async create(ctx: any) {
    const user = ctx.state.user;
    const data = ctx.request.body?.data;

    if (!data || typeof data !== 'object') {
      return ctx.badRequest('"data" object is required');
    }

    const propertyId = data.property;
    if (typeof propertyId !== 'string' || !propertyId) {
      return ctx.badRequest('"property" (documentId) is required');
    }

    const dateText = typeof data.appointmentDate === 'string' ? data.appointmentDate : '';
    const visit = parseDate(dateText);
    if (!visit) {
      return ctx.badRequest('"appointmentDate" must be a real date in YYYY-MM-DD format');
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const last = new Date(today);
    last.setDate(last.getDate() + MAX_DAYS_AHEAD);

    if (visit < today) {
      return ctx.badRequest('"appointmentDate" cannot be in the past');
    }
    if (visit > last) {
      return ctx.badRequest(`"appointmentDate" must be within the next ${MAX_DAYS_AHEAD} days`);
    }

    if (!TIME_SLOTS.includes(data.timeSlot)) {
      return ctx.badRequest(`"timeSlot" must be one of: ${TIME_SLOTS.join(', ')}`);
    }

    let notes: string | null = null;
    if (data.notes !== undefined && data.notes !== null) {
      notes = String(data.notes).trim();
      if (notes.length > 500) {
        return ctx.badRequest('"notes" must be at most 500 characters');
      }
    }

    const property: any = await strapi
      .documents('api::property.property')
      .findOne({ documentId: propertyId, populate: ['agent'] });
    if (!property) {
      return ctx.notFound('Property not found');
    }
    if (property.propertyStatus !== 'available') {
      return ctx.badRequest('This property is not available for visits');
    }
    if (!property.agent) {
      return ctx.badRequest('This property has no agent assigned');
    }

    const taken = await strapi.db.query(UID).findOne({
      where: {
        property: { documentId: propertyId },
        appointmentDate: dateText,
        timeSlot: data.timeSlot,
        appointmentStatus: { $in: ['pending', 'confirmed'] },
      },
    });
    if (taken) {
      return ctx.conflict('That time slot is already booked for this property');
    }

    const lockKey = `${propertyId}:${dateText}:${data.timeSlot}`;
    if (bookingLocks.has(lockKey)) {
      return ctx.conflict('Your appointment request is already being processed');
    }
    bookingLocks.add(lockKey);
    try {
      // Customer, agent and status are set by the server only.
      const payload: any = {
        appointmentDate: dateText,
        timeSlot: data.timeSlot,
        notes,
        appointmentStatus: 'pending',
        property: propertyId,
        customer: user.documentId,
        agent: property.agent.documentId,
      };

      const entity = await strapi.documents(UID).create({ data: payload });
      ctx.status = 201;
      return this.transformResponse(await this.sanitizeOutput(entity, ctx));
    } finally {
      bookingLocks.delete(lockKey);
    }
  },

  // GET /api/appointments (own only)
  async find(ctx: any) {
    const scope = await buildScope(strapi, ctx.state.user, 'agent');
    if (!scope) {
      return ctx.forbidden('Your account cannot view appointments');
    }
    const rows: any[] = await strapi.db
      .query(UID)
      .findMany({ where: scope, select: ['documentId'] });

    ctx.query = limitToIds(ctx.query, rows.map((r) => r.documentId));
    return await super.find(ctx);
  },

  // GET /api/appointments/:id (own only)
  async findOne(ctx: any) {
    const scope = await buildScope(strapi, ctx.state.user, 'agent');
    if (!scope) {
      return ctx.forbidden('Your account cannot view appointments');
    }
    const found = await strapi.db
      .query(UID)
      .findOne({ where: { documentId: ctx.params.id, ...scope } });
    if (!found) {
      return ctx.notFound('Appointment not found');
    }
    return await super.findOne(ctx);
  },

  // PUT /api/appointments/:id (status only)
  async update(ctx: any) {
    const user = ctx.state.user;
    const role = user.role?.type;

    const scope = await buildScope(strapi, user, 'agent');
    if (!scope) {
      return ctx.forbidden('Your account cannot update appointments');
    }
    const found: any = await strapi.db
      .query(UID)
      .findOne({ where: { documentId: ctx.params.id, ...scope } });
    if (!found) {
      return ctx.notFound('Appointment not found');
    }

    const next = ctx.request.body?.data?.appointmentStatus;
    if (typeof next !== 'string' || !next) {
      return ctx.badRequest('"appointmentStatus" is required');
    }

    if (role === 'customer') {
      if (next !== 'cancelled') {
        return ctx.forbidden('Customers can only cancel an appointment');
      }
    } else if (!AGENT_STATUSES.includes(next)) {
      return ctx.badRequest(
        `"appointmentStatus" must be one of: ${AGENT_STATUSES.join(', ')}`
      );
    }

    if (!TRANSITIONS[found.appointmentStatus]?.includes(next)) {
      return ctx.badRequest(
        `Cannot change an appointment from ${found.appointmentStatus} to ${next}`
      );
    }

    ctx.request.body = { data: { appointmentStatus: next } };
    return await super.update(ctx);
  },
}));