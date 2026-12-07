import { factories } from '@strapi/strapi';
import { removeUnusedFiles } from '../../../utils/files';
const MAX_IMAGES = 10;
const MAX_DOCUMENTS = 5;

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const DOCUMENT_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

const SORT_OPTIONS: Record<string, string> = {
  newest: 'createdAt:desc',
  oldest: 'createdAt:asc',
  price_asc: 'price:asc',
  price_desc: 'price:desc',
  area_asc: 'areaSqft:asc',
  area_desc: 'areaSqft:desc',
};

const slugify = (text: string) =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

// Returns undefined when absent, null when invalid, a number otherwise.
const toNumber = (value: any): number | null | undefined => {
  if (value === undefined || value === '') return undefined;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : null;
};

const toInt = (value: any): number | null | undefined => {
  const n = toNumber(value);
  return n === undefined || n === null || Number.isInteger(n) ? n : null;
};

export default factories.createCoreController(
  'api::property.property',
  ({ strapi }) => {
    // Finds the agent profile linked to the logged-in user.
    const getAgentProfile = async (userId: number) =>
      strapi.db.query('api::agent.agent').findOne({
        where: { user: { id: userId } },
      });

    // Returns an error message, or null when the files are valid.
    const validateFiles = async (data: any): Promise<string | null> => {
      const checks = [
        { field: 'images', types: IMAGE_TYPES, max: MAX_IMAGES },
        { field: 'documents', types: DOCUMENT_TYPES, max: MAX_DOCUMENTS },
      ];

      for (const check of checks) {
        const ids = data?.[check.field];
        if (ids === undefined) continue;

        if (!Array.isArray(ids) || !ids.every((id) => Number.isInteger(id))) {
          return `"${check.field}" must be an array of file ids`;
        }
        if (ids.length > check.max) {
          return `A property can have at most ${check.max} ${check.field}`;
        }
        if (ids.length === 0) continue;

        const files: any[] = await strapi.db
          .query('plugin::upload.file')
          .findMany({ where: { id: { $in: ids } } });

        if (files.length !== new Set(ids).size) {
          return `Some ${check.field} files were not found`;
        }
        if (files.some((f) => !check.types.includes(f.mime))) {
          return `"${check.field}" contains a file type that is not allowed there`;
        }
      }
      return null;
    };

    return {
      // POST /api/properties
      async create(ctx: any) {
        const agent = await getAgentProfile(ctx.state.user.id);
        if (!agent) {
          return ctx.forbidden('No agent profile is linked to this account');
        }

        const body = ctx.request.body || {};
        const data = { ...(body.data || {}) };

        // The owner is always the logged-in agent.
        data.agent = agent.documentId;

        // Generate a unique slug when the client doesn't send one.
        if (data.title && !data.slug) {
          data.slug = `${slugify(String(data.title))}-${Math.random()
            .toString(36)
            .slice(2, 8)}`;
        }

        const fileError = await validateFiles(data);
        if (fileError) return ctx.badRequest(fileError);

        body.data = data;
        ctx.request.body = body;
        return await super.create(ctx);
      },

      // PUT /api/properties/:id
      async update(ctx: any) {
        const data = ctx.request.body?.data;
        const property: any = await strapi
          .documents('api::property.property')
          .findOne({
            documentId: ctx.params.id,
            populate: ['images', 'documents'],
          });

        if (data) {
          // A property can never be reassigned to another agent.
          delete data.agent;

          const fileError = await validateFiles(data);
          if (fileError) return ctx.badRequest(fileError);
        }

        const response = await super.update(ctx);
        if (property) {
          await removeUnusedFiles(strapi, [
            ...(property.images ?? []),
            ...(property.documents ?? []),
          ]);
        }
        return response;
      },

      // DELETE /api/properties/:id  (the ownership policy already ran)
      async delete(ctx: any) {
        const property: any = await strapi
          .documents('api::property.property')
          .findOne({ documentId: ctx.params.id, populate: ['images', 'documents'] });

        const response = await super.delete(ctx);

        if (property) {
          await removeUnusedFiles(strapi, [
            ...(property.images ?? []),
            ...(property.documents ?? []),
          ]);
        }
        return response;
      },

      // GET /api/properties/mine
      async mine(ctx: any) {
        const agent = await getAgentProfile(ctx.state.user.id);
        if (!agent) {
          return ctx.forbidden('No agent profile is linked to this account');
        }

        ctx.query = {
          ...ctx.query,
          filters: {
            ...((ctx.query.filters as object) || {}),
            agent: { documentId: { $eq: agent.documentId } },
          },
        };

        return await super.find(ctx);
      },

      // GET /api/properties/search
      async search(ctx: any) {
        const q: Record<string, any> = ctx.query || {};
        const and: any[] = [];

        // Keyword
        const keyword = typeof q.q === 'string' ? q.q.trim() : '';
        if (keyword.length > 100) {
          return ctx.badRequest('"q" must be at most 100 characters');
        }
        if (keyword) {
          and.push({
            $or: [
              { title: { $containsi: keyword } },
              { description: { $containsi: keyword } },
              { location: { area: { $containsi: keyword } } },
              { location: { city: { name: { $containsi: keyword } } } },
            ],
          });
        }

        // Listing type
        if (q.listingType !== undefined) {
          if (!['sale', 'rent'].includes(q.listingType)) {
            return ctx.badRequest('"listingType" must be sale or rent');
          }
          and.push({ listingType: { $eq: q.listingType } });
        }

        // Text filters
        if (typeof q.category === 'string' && q.category.trim()) {
          and.push({ category: { slug: { $eq: q.category.trim() } } });
        }
        if (typeof q.city === 'string' && q.city.trim()) {
          and.push({ location: { city: { name: { $eqi: q.city.trim() } } } });
        }
        if (typeof q.area === 'string' && q.area.trim()) {
          and.push({ location: { area: { $eqi: q.area.trim() } } });
        }

        // Numeric filters
        const minPrice = toNumber(q.minPrice);
        const maxPrice = toNumber(q.maxPrice);
        const minArea = toNumber(q.minArea);
        const maxArea = toNumber(q.maxArea);
        const bedrooms = toInt(q.bedrooms);
        const bathrooms = toInt(q.bathrooms);

        const numericChecks: [string, any][] = [
          ['minPrice', minPrice],
          ['maxPrice', maxPrice],
          ['minArea', minArea],
          ['maxArea', maxArea],
          ['bedrooms', bedrooms],
          ['bathrooms', bathrooms],
        ];
        for (const [name, value] of numericChecks) {
          if (value === null) {
            return ctx.badRequest(`"${name}" must be a valid non-negative number`);
          }
        }
        if (
          typeof minPrice === 'number' &&
          typeof maxPrice === 'number' &&
          minPrice > maxPrice
        ) {
          return ctx.badRequest('"minPrice" cannot be greater than "maxPrice"');
        }
        if (
          typeof minArea === 'number' &&
          typeof maxArea === 'number' &&
          minArea > maxArea
        ) {
          return ctx.badRequest('"minArea" cannot be greater than "maxArea"');
        }

        if (minPrice !== undefined) and.push({ price: { $gte: minPrice } });
        if (maxPrice !== undefined) and.push({ price: { $lte: maxPrice } });
        if (minArea !== undefined) and.push({ areaSqft: { $gte: minArea } });
        if (maxArea !== undefined) and.push({ areaSqft: { $lte: maxArea } });
        if (bedrooms !== undefined) and.push({ bedrooms: { $gte: bedrooms } });
        if (bathrooms !== undefined) and.push({ bathrooms: { $gte: bathrooms } });

        // Featured
        if (q.featured !== undefined) {
          if (!['true', 'false'].includes(q.featured)) {
            return ctx.badRequest('"featured" must be true or false');
          }
          and.push({ featured: { $eq: q.featured === 'true' } });
        }

        // Sort
        const sortKey = q.sort === undefined ? 'newest' : String(q.sort);
        if (!SORT_OPTIONS[sortKey]) {
          return ctx.badRequest(
            `"sort" must be one of: ${Object.keys(SORT_OPTIONS).join(', ')}`
          );
        }

        // Pagination
        const page = toInt(q.page);
        const pageSize = toInt(q.pageSize);
        if (page === null || page === 0) {
          return ctx.badRequest('"page" must be a whole number of 1 or more');
        }
        if (pageSize === null || pageSize === 0 || (pageSize ?? 0) > 50) {
          return ctx.badRequest('"pageSize" must be a whole number from 1 to 50');
        }

        // Rebuild the query so only validated values reach Strapi.
        ctx.query = {
          filters: and.length ? { $and: and } : {},
          sort: [SORT_OPTIONS[sortKey]],
          pagination: { page: page ?? 1, pageSize: pageSize ?? 12 },
          populate: ['category', 'location.city', 'images', 'agent'],
        };

        return await super.find(ctx);
      },
    };
  }
);