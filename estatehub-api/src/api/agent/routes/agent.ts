import { factories } from '@strapi/strapi';

export default factories.createCoreRouter('api::agent.agent', {
  config: {
    update: { policies: ['global::is-agent-profile-owner'] },
  },
});