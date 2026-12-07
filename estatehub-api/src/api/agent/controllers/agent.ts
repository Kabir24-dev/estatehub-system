import { factories } from '@strapi/strapi';

export default factories.createCoreController('api::agent.agent', () => ({
  // PUT /api/agents/:id
  async update(ctx: any) {
    // Agents logged in with a JWT cannot change the license number or the
    // linked user. Admin API tokens have no user and can change both.
    if (ctx.state.user && ctx.request.body?.data) {
      delete ctx.request.body.data.user;
      delete ctx.request.body.data.licenseNo;
    }
    return await super.update(ctx);
  },
}));