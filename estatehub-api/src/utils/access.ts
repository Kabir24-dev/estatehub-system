import type { Core } from '@strapi/strapi';

// Builds a database "where" clause that limits records to the ones this
// user is allowed to see:
//   customer -> their own records
//   agent    -> records on their own properties (or assigned to them)
//   others   -> null (no access)
export const buildScope = async (
  strapi: Core.Strapi,
  user: any,
  agentPath: 'property' | 'agent'
) => {
  const type = user?.role?.type;

  if (type === 'customer') {
    return { customer: { id: user.id } };
  }

  if (type === 'agent') {
    const agent: any = await strapi.db
      .query('api::agent.agent')
      .findOne({ where: { user: { id: user.id } } });
    if (!agent) return null;

    return agentPath === 'agent'
      ? { agent: { id: agent.id } }
      : { property: { agent: { id: agent.id } } };
  }

  return null;
};

// Adds "only these documentIds" to whatever filters the client sent.
export const limitToIds = (query: any, ids: string[]) => {
  const parts: any[] = [];
  if (query?.filters && Object.keys(query.filters).length > 0) {
    parts.push(query.filters);
  }
  parts.push({ documentId: { $in: ids.length ? ids : ['none'] } });
  return { ...query, filters: { $and: parts } };
};