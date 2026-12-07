import type { Core } from '@strapi/strapi';

export default ({ strapi }: { strapi: Core.Strapi }) => ({
  async afterUpdate(event: any) {
    const status = event.params?.data?.applicationStatus;
    if (status !== 'approved') return;

    const application: any = await strapi.db
      .query('api::agent-application.agent-application')
      .findOne({
        where: { id: event.result.id },
        populate: { applicant: { populate: ['role', 'agent'] } },
      });

    if (!application?.applicant) return;
    if (application.applicant.role?.type === 'agent') return;

    if (!application.applicant.agent) {
      await strapi.documents('api::agent.agent').create({
        data: {
          fullName: application.fullName,
          phone: application.phone,
          licenseNo: application.licenseNumber,
          experienceYears: application.experienceYears,
          bio: application.bio,
          user: { connect: [application.applicant.documentId] },
        } as any,
      });
    }

    const agentRole: any = await strapi.db
      .query('plugin::users-permissions.role')
      .findOne({ where: { type: 'agent' } });

    if (agentRole) {
      await strapi.db.query('plugin::users-permissions.user').update({
        where: { id: application.applicant.id },
        data: { role: agentRole.id },
      });
    }
  },
});
