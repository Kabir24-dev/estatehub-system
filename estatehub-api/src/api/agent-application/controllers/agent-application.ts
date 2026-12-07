import { factories } from '@strapi/strapi';

const UID = 'api::agent-application.agent-application';
const PHONE_PATTERN = /^[0-9+\-\s]{10,15}$/;
const LICENSE_PATTERN = /^[A-Za-z0-9\-/]{5,30}$/;

export default factories.createCoreController(UID, ({ strapi }) => ({
  async create(ctx: any) {
    const user = ctx.state.user;
    if (user?.role?.type !== 'customer') {
      return ctx.forbidden('Only customers can apply to become agents');
    }

    const data = ctx.request.body?.data;
    if (!data || typeof data !== 'object') {
      return ctx.badRequest('"data" object is required');
    }

    const pending = await strapi.db.query(UID).findOne({
      where: {
        applicant: { id: user.id },
        applicationStatus: 'pending',
      },
    });
    if (pending) {
      return ctx.conflict('You already have a pending agent application');
    }

    const fullName = typeof data.fullName === 'string' ? data.fullName.trim() : '';
    const phone = typeof data.phone === 'string' ? data.phone.trim() : '';
    const licenseNumber = typeof data.licenseNumber === 'string'
      ? data.licenseNumber.trim()
      : '';
    const experienceYears = Number(data.experienceYears);
    const bio = typeof data.bio === 'string' ? data.bio.trim().slice(0, 1000) : '';

    if (fullName.length < 3) {
      return ctx.badRequest('Full name must be at least 3 characters');
    }
    if (!PHONE_PATTERN.test(phone) || phone.replace(/\D/g, '').length < 10) {
      return ctx.badRequest('Phone number is invalid');
    }
    if (!LICENSE_PATTERN.test(licenseNumber)) {
      return ctx.badRequest('Licence number is invalid');
    }
    if (!Number.isInteger(experienceYears) || experienceYears < 0 || experienceYears > 60) {
      return ctx.badRequest('Experience years must be a whole number from 0 to 60');
    }

    const taken = await strapi.db.query(UID).findOne({
      where: { licenseNumber },
    });
    if (taken) {
      return ctx.conflict('This licence number is already in use');
    }

    const entity = await strapi.documents(UID).create({
      data: {
        fullName,
        phone,
        licenseNumber,
        experienceYears,
        bio,
        applicationStatus: 'pending',
        applicant: user.documentId,
      } as any,
    });

    ctx.status = 201;
    return this.transformResponse(await this.sanitizeOutput(entity, ctx));
  },

  async find(ctx: any) {
    const user = ctx.state.user;
    if (user?.role?.type !== 'customer') {
      return ctx.forbidden('Only customers can view their applications');
    }
    ctx.query = {
      ...ctx.query,
      filters: { applicant: { id: user.id } },
      sort: ['createdAt:desc'],
      pagination: { page: 1, pageSize: 50 },
    };
    return await super.find(ctx);
  },
}));
