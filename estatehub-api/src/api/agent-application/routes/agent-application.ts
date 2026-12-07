import { factories } from '@strapi/strapi';

export default factories.createCoreRouter('api::agent-application.agent-application', {
  only: ['create', 'find'],
  config: {
    create: { policies: ['global::is-customer'] },
    find: { policies: ['global::is-customer'] },
  },
});
