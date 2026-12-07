import { factories } from '@strapi/strapi';

export default factories.createCoreRouter('api::wishlist.wishlist', {
  only: ['find', 'create', 'delete'],
  config: {
    find: { policies: ['global::is-customer'] },
    create: { policies: ['global::is-customer'] },
    delete: { policies: ['global::is-customer'] },
  },
});