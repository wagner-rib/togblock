import { defineMiddleware } from 'astro:middleware';
import { sendDueReviewRequests } from './lib/reviews';
import { getAdminUser } from './lib/adminAuth';
import { getSession, getTokenFromRequest } from './lib/auth';

// Background job: review request emails 7 days after dispatch (FIX-06).
// Started lazily on the first request so it only runs in the live server process,
// never during `astro build`. Set REVIEW_REQUESTS=off to disable.
const HOUR = 60 * 60 * 1000;
const g = globalThis as typeof globalThis & { __tbReviewJob?: NodeJS.Timeout };

function startReviewJob() {
  if (g.__tbReviewJob || process.env.REVIEW_REQUESTS === 'off') return;
  const run = () => sendDueReviewRequests()
    .then(n => { if (n) console.log(`[reviews] sent ${n} review request email(s)`); })
    .catch(err => console.error('[reviews] job failed:', err));
  g.__tbReviewJob = setInterval(run, HOUR);
  setTimeout(run, 60_000);
}

// Everything under /admin and /api/admin is for the admin account only. Each page and endpoint
// checks this too; the gate here means a new one can't be left open by mistake.
export const onRequest = defineMiddleware(async (ctx, next) => {
  startReviewJob();
  const path = ctx.url.pathname.toLowerCase();
  const isApi = /^\/api\/admin(\/|$)/.test(path);
  if ((isApi || /^\/admin(\/|$)/.test(path)) && !(await getAdminUser(ctx.request))) {
    if (isApi) return new Response('Forbidden', { status: 403 });
    const token = getTokenFromRequest(ctx.request);
    // Signed in as someone else: say nothing is here, rather than bouncing them through login
    if (token && (await getSession(token))) return new Response('Not found', { status: 404 });
    return ctx.redirect(`/login?returnTo=${encodeURIComponent(ctx.url.pathname)}`);
  }
  return next();
});
