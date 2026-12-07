import type { Core } from '@strapi/strapi';

const config: Core.Config.Api = {
  rest: {
    defaultLimit: 25,
    maxLimit: 50,
    withCount: true,
  },
  documents: {
    strictParams: true,
    strictRelations: true,
  },
};

export default config;