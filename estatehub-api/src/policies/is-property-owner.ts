import type { Core } from '@strapi/strapi';

const isFullAccessApiToken = (state: any): boolean => {
  const auth = state?.auth;
  return auth?.credentials?.type === 'full-access';
};

export default async (
  policyContext: any,
  _config: any,
  { strapi }: { strapi: Core.Strapi }
) => {
  if (isFullAccessApiToken(policyContext.state)) {
    return true;
  }

  const user = policyContext.state.user;
  if (!user) return false;

  const property: any = await strapi.documents('api::property.property').findOne({
    documentId: policyContext.params.id,
    populate: { agent: { populate: ['user'] } },
  });

  if (!property) return true;

  return property.agent?.user?.id === user.id;
};