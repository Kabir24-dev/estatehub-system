const config = { policies: [] };

export default {
  routes: [
    { method: 'GET', path: '/admin-panel/stats', handler: 'admin-panel.stats', config },
    { method: 'GET', path: '/admin-panel/users', handler: 'admin-panel.users', config },
    { method: 'PUT', path: '/admin-panel/users/:id/role', handler: 'admin-panel.setRole', config },
    { method: 'GET', path: '/admin-panel/agents', handler: 'admin-panel.agents', config },
    { method: 'GET', path: '/admin-panel/agents/:id/properties', handler: 'admin-panel.agentProperties', config },
    { method: 'GET', path: '/admin-panel/applications', handler: 'admin-panel.applications', config },
    { method: 'PUT', path: '/admin-panel/applications/:id', handler: 'admin-panel.decideApplication', config },
  ],
};