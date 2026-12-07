export default {
  routes: [
    { method: 'GET', path: '/profile', handler: 'profile.me', config: { policies: [] } },
    { method: 'PUT', path: '/profile', handler: 'profile.update', config: { policies: [] } },
    { method: 'GET', path: '/profile/summary', handler: 'profile.summary', config: { policies: [] } },
    { method: 'POST', path: '/profile/avatar', handler: 'profile.uploadAvatar', config: { policies: [] } },
    { method: 'DELETE', path: '/profile/avatar', handler: 'profile.removeAvatar', config: { policies: [] } },
  ],
};