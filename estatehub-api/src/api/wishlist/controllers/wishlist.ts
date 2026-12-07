import { factories } from '@strapi/strapi';
import { limitToIds } from '../../../utils/access';

const UID = 'api::wishlist.wishlist';

export default factories.createCoreController(UID, ({ strapi }) => ({
    // POST /api/wishlists
    async create(ctx: any) {
        const user = ctx.state.user;
        const propertyId = ctx.request.body?.data?.property;

        if (typeof propertyId !== 'string' || !propertyId) {
            return ctx.badRequest('"property" (documentId) is required');
        }

        const property = await strapi
            .documents('api::property.property')
            .findOne({ documentId: propertyId });
        if (!property) {
            return ctx.notFound('Property not found');
        }

        const existing = await strapi.db.query(UID).findOne({
            where: {
                customer: { id: user.id },
                property: { documentId: propertyId },
            },
        });
        if (existing) {
            return ctx.conflict('This property is already in your wishlist');
        }

        // The customer is always the logged-in user.
        const payload: any = {
            property: { connect: [propertyId] },
            customer: { connect: [user.documentId] },
        };

        const entity = await strapi.documents(UID).create({ data: payload });
        ctx.status = 201;
        return this.transformResponse(await this.sanitizeOutput(entity, ctx));
    },

    // GET /api/wishlists (own entries only)
    async find(ctx: any) {
        const rows: any[] = await strapi.db.query(UID).findMany({
            where: { customer: { id: ctx.state.user.id } },
            select: ['documentId'],
        });

        ctx.query = limitToIds(ctx.query, rows.map((r) => r.documentId));
        return await super.find(ctx);
    },

    // DELETE /api/wishlists/:id (own entry only)
    async delete(ctx: any) {
        const found = await strapi.db.query(UID).findOne({
            where: { documentId: ctx.params.id, customer: { id: ctx.state.user.id } },
        });
        if (!found) {
            return ctx.notFound('Wishlist entry not found');
        }
        return await super.delete(ctx);
    },
}));