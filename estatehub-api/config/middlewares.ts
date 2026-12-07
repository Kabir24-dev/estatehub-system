import type { Core } from '@strapi/strapi';

const config = ({ env }: Core.Config.Shared.ConfigParams) => [
  'strapi::logger',
  'strapi::errors',
  {
    name: 'strapi::security',
    config: {
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          'connect-src': ["'self'", 'https:'],
          'img-src': ["'self'", 'data:', 'blob:', env('PUBLIC_URL', 'http://localhost:1337')],
          'media-src': ["'self'", 'data:', 'blob:', env('PUBLIC_URL', 'http://localhost:1337')],
          upgradeInsecureRequests: null,
        },
      },
    },
  },
  {
    name: 'strapi::cors',
    config: {
      // The React app (Vite). Both forms of the local address are allowed.
      origin: [
        env('CLIENT_URL', 'http://localhost:5173'),
        'http://127.0.0.1:5173',
      ],
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'],
      headers: ['Content-Type', 'Authorization', 'Origin', 'Accept'],
      keepHeaderOnError: true,
    },
  },
  'strapi::poweredBy',
  'strapi::query',
  {
    name: 'strapi::body',
    config: {
      formidable: { maxFileSize: 10 * 1024 * 1024 }, // 10 MB, same as the upload plugin limit
    },
  },
  'global::upload-guard', // src/middlewares/upload-guard.ts, runs after the body is parsed
  'strapi::session',
  'strapi::favicon',
  'strapi::public',
];

export default config;