import { factories } from '@strapi/strapi';
import { buildScope, limitToIds } from '../../../utils/access';

const UID = 'api::inquiry.inquiry';
const STATUSES = ['new', 'contacted', 'closed'];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[0-9+\-\s]{10,15}$/;
const inquiryLocks = new Set<string>();

export default factories.createCoreController(UID, ({ strapi }) => ({
    // POST /api/inquiries  (customers only)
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

        const message = typeof data.message === 'string' ? data.message.trim() : '';
        if (message.length < 10 || message.length > 1000) {
            return ctx.badRequest('"message" must be 10 to 1000 characters');
        }

        const name =
            typeof data.name === 'string' && data.name.trim()
                ? data.name.trim()
                : user.username;

        const email =
            typeof data.email === 'string' && data.email.trim()
                ? data.email.trim()
                : user.email;
        if (!EMAIL_PATTERN.test(email)) {
            return ctx.badRequest('"email" is not a valid email address');
        }

        let phone = typeof user.phone === 'string' ? user.phone : '';
        if (data.phone !== undefined && data.phone !== null && data.phone !== '') {
            phone = String(data.phone).trim();
            if (!PHONE_PATTERN.test(phone) || phone.replace(/\D/g, '').length < 10) {
                return ctx.badRequest('"phone" is not a valid phone number');
            }
        }

        const property = await strapi
            .documents('api::property.property')
            .findOne({ documentId: propertyId });
        if (!property) {
            return ctx.notFound('Property not found');
        }

        // One open inquiry per customer per property.
        const open = await strapi.db.query(UID).findOne({
            where: {
                customer: { id: user.id },
                property: { documentId: propertyId },
                inquiryStatus: { $ne: 'closed' },
            },
        });
        if (open) {
            return ctx.conflict('You already have an open inquiry for this property');
        }

        const lockKey = `${user.id}:${propertyId}`;
        if (inquiryLocks.has(lockKey)) {
            return ctx.conflict('Your inquiry request is already being processed');
        }
        inquiryLocks.add(lockKey);
        try {
            // Only whitelisted fields are saved. The customer and status are set here,
            // so anything the client sent for them is ignored.
            // Typed as any: the generated types don't accept null for optional fields.
            const payload: any = {
                message,
                name,
                email,
                phone,
                inquiryStatus: 'new',
                property: propertyId,
                customer: user.documentId,
            };

            const entity = await strapi.documents(UID).create({ data: payload });
            ctx.status = 201;
            return this.transformResponse(await this.sanitizeOutput(entity, ctx));
        } finally {
            inquiryLocks.delete(lockKey);
        }
    },

    // GET /api/inquiries  (own inquiries only)
    async find(ctx: any) {
        const scope = await buildScope(strapi, ctx.state.user, 'property');
        if (!scope) {
            return ctx.forbidden('Your account cannot view inquiries');
        }

        const rows: any[] = await strapi.db
            .query(UID)
            .findMany({ where: scope, select: ['documentId'] });

        ctx.query = limitToIds(ctx.query, rows.map((r) => r.documentId));
        return await super.find(ctx);
    },

    // GET /api/inquiries/:id  (own inquiry only)
    async findOne(ctx: any) {
        const scope = await buildScope(strapi, ctx.state.user, 'property');
        if (!scope) {
            return ctx.forbidden('Your account cannot view inquiries');
        }

        const found = await strapi.db
            .query(UID)
            .findOne({ where: { documentId: ctx.params.id, ...scope } });
        if (!found) {
            return ctx.notFound('Inquiry not found');
        }

        return await super.findOne(ctx);
    },

    // PUT /api/inquiries/:id  (agents, status only)
    async update(ctx: any) {
        const user = ctx.state.user;
        if (user.role?.type !== 'agent') {
            return ctx.forbidden('Only agents can update inquiries');
        }

        const scope = await buildScope(strapi, user, 'property');
        if (!scope) {
            return ctx.forbidden('No agent profile is linked to this account');
        }

        const found = await strapi.db
            .query(UID)
            .findOne({ where: { documentId: ctx.params.id, ...scope } });
        if (!found) {
            return ctx.notFound('Inquiry not found');
        }

        const inquiryStatus = ctx.request.body?.data?.inquiryStatus;
        if (!STATUSES.includes(inquiryStatus)) {
            return ctx.badRequest(`"inquiryStatus" must be one of: ${STATUSES.join(', ')}`);
        }

        // Nothing but the status can be changed.
        ctx.request.body = { data: { inquiryStatus } };
        return await super.update(ctx);
    },
}));