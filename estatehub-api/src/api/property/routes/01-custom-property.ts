export default {
  routes: [
    {
      method: 'GET',
      path: '/properties/mine',
      handler: 'property.mine',
      config: {
        policies: ['global::is-agent'],
      },
    },
    {
      method: 'GET',
      path: '/properties/search',
      handler: 'property.search',
      config: {
        policies: [],
      },
    },
  ],
};