import { factories } from '@strapi/strapi';

export default factories.createCoreRouter('api::property.property', {
  config: {
    create: { policies: ['global::is-agent'] },
    update: { policies: ['global::is-property-owner'] },
    delete: { policies: ['global::is-property-owner'] },
  },
});