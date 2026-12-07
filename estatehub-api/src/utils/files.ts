import type { Core } from '@strapi/strapi';

// Deletes uploaded files that nothing uses any more.
export const removeUnusedFiles = async (strapi: Core.Strapi, files: any[]) => {
  for (const file of files) {
    if (!file?.id) continue;

    const inProperties = await strapi.db.query('api::property.property').count({
      where: { $or: [{ images: { id: file.id } }, { documents: { id: file.id } }] },
    });
    const inAgents = await strapi.db
      .query('api::agent.agent')
      .count({ where: { photo: { id: file.id } } });
    const inUsers = await strapi.db
      .query('plugin::users-permissions.user')
      .count({ where: { avatar: { id: file.id } } });

    if (inProperties + inAgents + inUsers > 0) continue;

    try {
      const full = await strapi.db.query('plugin::upload.file').findOne({ where: { id: file.id } });
      if (full) await strapi.plugin('upload').service('upload').remove(full);
    } catch {
      strapi.log.warn(`Could not delete file ${file.id}`);
    }
  }
};