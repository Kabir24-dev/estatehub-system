import type { Core } from '@strapi/strapi';

const config = ({ env }: Core.Config.Shared.ConfigParams) => ({
  'users-permissions': {
    config: {
      jwtSecret: env('JWT_SECRET'),
      jwt: { expiresIn: '7d' },
      register: {
        allowedFields: ['phone'],
      },
    },
  },

  upload: {
    config: {
      sizeLimit: 10 * 1024 * 1024, // 10 MB per file
    },
  },

  documentation: {
    enabled: true,
    config: {
      openapi: '3.0.0',
      info: {
        version: '1.0.0',
        title: 'EstateHub API',
        description: 'Real Estate Management System API',
        contact: { name: 'Kabir Alam' },
      },
      'x-strapi-config': {
        path: '/documentation',
        plugins: ['upload', 'users-permissions'],
      },
      servers: [
        { url: env('PUBLIC_URL', 'http://localhost:1337') + '/api', description: 'Local' },
      ],
      security: [{ bearerAuth: [] }],
    },
  },
});

export default config;