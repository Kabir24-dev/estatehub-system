// Checks every file sent to POST /api/upload before Strapi saves it.
const ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

const MAX_FILES_PER_REQUEST = 10;

export default () => async (ctx: any, next: () => Promise<any>) => {
  if (ctx.method === 'POST' && ctx.path === '/api/upload') {
    const sent = ctx.request.files?.files;
    const files = Array.isArray(sent) ? sent : sent ? [sent] : [];

    if (files.length === 0) {
      return ctx.badRequest('No files received. Send them in a form-data field named "files"');
    }
    if (files.length > MAX_FILES_PER_REQUEST) {
      return ctx.badRequest(`You can upload at most ${MAX_FILES_PER_REQUEST} files at once`);
    }

    const bad = files.find((f: any) => !ALLOWED_TYPES.includes(f.mimetype));
    if (bad) {
      return ctx.badRequest(`File type not allowed: ${bad.mimetype}`);
    }
  }

  await next();
};