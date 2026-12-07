import type { Core } from '@strapi/strapi';

// True when the request was made with a full-access admin API token.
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

  const agent: any = await strapi.documents('api::agent.agent').findOne({
    documentId: policyContext.params.id,
    populate: ['user'],
  });

  // Not found: let the controller answer with 404.
  if (!agent) return true;

  return agent.user?.id === user.id;
};