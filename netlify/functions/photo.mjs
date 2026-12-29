import { getStore } from '@netlify/blobs';
import { createHash, timingSafeEqual, randomBytes } from 'node:crypto';

const KEEP = 7 * 24 * 60 * 60 * 1000; // 사진 보관 기간: 7일
const MAX = 4 * 1024 * 1024;
const json = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });
const hash = t => createHash('sha256').update(t).digest();
const born = id => parseInt(id.split('-')[0], 36);
const allowed = req => {
  const key = process.env.BOOTH_KEY;
  return !!key && timingSafeEqual(hash(decodeURIComponent(req.headers.get('x-booth-key') || '')), hash(key));
};

export default async (req, context) => {
  const store = getStore({ name: 'photos', consistency: 'strong' });
  const id = context.params?.id;

  if (req.method === 'GET' && id) {
    if (!/^[a-z0-9]{8,10}-[a-f0-9]{32}$/.test(id) || Date.now() - born(id) > KEEP) return json({ error: 'not_found' }, 404);
    const data = await store.get(id, { type: 'arrayBuffer' });
    if (!data) return json({ error: 'not_found' }, 404);
    // ?download=1 이면 휴대폰이 바로 파일로 내려받는다
    const save = new URL(req.url).searchParams.has('download') ? { 'content-disposition': 'attachment; filename="photobooth.jpg"' } : {};
    return new Response(data, { headers: { ...save, 'content-type': 'image/jpeg', 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex', 'x-content-type-options': 'nosniff' } });
  }
  if (!process.env.BOOTH_KEY) return json({ error: 'no_key_set' }, 503);
  if (!allowed(req)) return json({ error: 'wrong_key' }, 401);

  if (req.method === 'POST' && !id) {
    const data = await req.arrayBuffer(), b = new Uint8Array(data);
    if (b.length > MAX) return json({ error: 'too_large' }, 413);
    if (b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) return json({ error: 'not_jpeg' }, 415);
    const newId = Date.now().toString(36) + '-' + randomBytes(16).toString('hex');
    await store.set(newId, data);
    try { // 보관 기간이 지난 사진 정리
      const { blobs } = await store.list();
      await Promise.all(blobs.filter(x => Date.now() - born(x.key) > KEEP).map(x => store.delete(x.key)));
    } catch {}
    return json({ id: newId });
  }
  if (req.method === 'DELETE' && !id) {
    const { blobs } = await store.list();
    await Promise.all(blobs.map(x => store.delete(x.key)));
    return json({ deleted: blobs.length });
  }
  return json({ error: 'bad_request' }, 400);
};

export const config = { path: ['/api/photo', '/api/photo/:id'] };
