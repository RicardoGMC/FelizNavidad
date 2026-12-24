import { put, list } from '@vercel/blob';
import { getCache, metric } from '@vercel/functions';

const ALLOWED_COLORS = new Set([
  '#f5c84c',
  '#ef476f',
  '#2ec4b6',
  '#60a5fa',
  '#c084fc'
]);

const ITEM_PREFIX = 'wishes/items/';
const CHEER_PREFIX = 'wishes/cheers/';
const LIST_CACHE_KEY = 'wishes-list-v1';
const LIST_CACHE_TAG = 'wishes-list';

const TREE_SPOTS = [
  { x: 210, y: 212 }, { x: 168, y: 148 }, { x: 244, y: 148 },
  { x: 160, y: 222 }, { x: 256, y: 220 }, { x: 144, y: 292 },
  { x: 204, y: 282 }, { x: 262, y: 286 }, { x: 178, y: 342 },
  { x: 234, y: 338 }, { x: 132, y: 374 }, { x: 192, y: 382 },
  { x: 248, y: 378 }, { x: 288, y: 368 }, { x: 210, y: 134 },
  { x: 115, y: 356 }
];

async function listAllBlobs(prefix) {
  const all = [];
  let cursor;
  let pages = 0;
  do {
    const page = await list({ prefix, limit: 1000, cursor });
    all.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
    pages += 1;
  } while (cursor && pages < 5);
  return all;
}

async function loadWishesFromStore(cache) {
  const blobs = await listAllBlobs('wishes/');
  const cheerCounts = Object.create(null);
  const itemBlobs = [];

  for (const blob of blobs) {
    if (blob.pathname.startsWith(CHEER_PREFIX)) {
      const rest = blob.pathname.slice(CHEER_PREFIX.length);
      const slashIdx = rest.indexOf('/');
      if (slashIdx > 0) {
        const wishId = rest.slice(0, slashIdx);
        cheerCounts[wishId] = (cheerCounts[wishId] || 0) + 1;
      }
    } else if (blob.pathname.startsWith(ITEM_PREFIX) && blob.pathname.endsWith('.json')) {
      itemBlobs.push(blob);
    }
  }

  itemBlobs.sort((a, b) => a.pathname.localeCompare(b.pathname));

  const resolved = await Promise.all(
    itemBlobs.map(async (blob) => {
      const itemKey = `item:${blob.pathname}`;
      let item = await cache.get(itemKey).catch(() => null);
      if (!item) {
        const response = await fetch(blob.url);
        if (!response.ok) return null;
        item = await response.json();
        await cache.set(itemKey, item, { ttl: 86400 * 30, name: 'wish-item' }).catch(() => {});
      }
      return {
        ...item,
        cheers: 1 + (cheerCounts[item.id] || 0)
      };
    })
  );

  return resolved.filter(Boolean);
}

export async function GET(request) {
  const startedAt = performance.now();
  try {
    const url = new URL(request.url);
    const fresh = url.searchParams.get('fresh') === '1';
    const cache = getCache({ namespace: 'feliznavidad' });

    if (!fresh) {
      const cached = await cache.get(LIST_CACHE_KEY).catch(() => null);
      if (cached && Array.isArray(cached.wishes)) {
        metric('wishes.read', 1, { outcome: 'cache_hit' });
        return Response.json(cached, {
          headers: { 'Cache-Control': 'no-store, max-age=0' }
        });
      }
    }

    const wishes = await loadWishesFromStore(cache);
    const payload = { wishes, updatedAt: Date.now() };

    await cache
      .set(LIST_CACHE_KEY, payload, {
        ttl: 12,
        tags: [LIST_CACHE_TAG],
        name: 'wishes-list'
      })
      .catch(() => {});

    metric('wishes.read', 1, { outcome: 'success' });
    return Response.json(payload, {
      headers: { 'Cache-Control': 'no-store, max-age=0' }
    });
  } catch (error) {
    console.error('Failed to load shared wishes:', error);
    metric('wishes.read', 1, { outcome: 'error' });
    return Response.json(
      { error: 'No se pudieron cargar las esferas compartidas.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  } finally {
    metric('wishes.read_duration_ms', performance.now() - startedAt);
  }
}

export async function POST(request) {
  const startedAt = performance.now();
  try {
    const body = await request.json();
    const action = body?.action || 'create';
    const cache = getCache({ namespace: 'feliznavidad' });

    if (action === 'cheer') {
      const wishId = String(body?.wishId || '').trim();
      if (!/^w-[a-zA-Z0-9_-]{4,48}$/.test(wishId)) {
        return Response.json({ error: 'Identificador de esfera inválido.' }, { status: 400 });
      }

      const now = Date.now();
      const rand = Math.random().toString(36).slice(2, 9);
      await put(`${CHEER_PREFIX}${wishId}/${now}-${rand}.txt`, '1', {
        access: 'public',
        addRandomSuffix: false,
        contentType: 'text/plain'
      });

      await Promise.allSettled([
        cache.delete(LIST_CACHE_KEY),
        cache.expireTag(LIST_CACHE_TAG)
      ]);

      metric('wishes.cheered', 1, { outcome: 'success' });
      return Response.json(
        { ok: true },
        { status: 201, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const author = String(body?.author || '').trim().slice(0, 40);
    const text = String(body?.text || '').trim().slice(0, 150);

    if (!author || !text) {
      return Response.json(
        { error: 'Por favor escribe tu nombre y tu deseo navideño.' },
        { status: 400 }
      );
    }

    const rawColor = String(body?.color || '#f5c84c').trim().toLowerCase();
    const color = ALLOWED_COLORS.has(rawColor) ? rawColor : '#f5c84c';

    const numX = Number(body?.x);
    const numY = Number(body?.y);
    const fallbackSpot = TREE_SPOTS[Math.floor(Math.random() * TREE_SPOTS.length)];
    const x = Number.isFinite(numX) ? Math.round(Math.min(325, Math.max(95, numX))) : fallbackSpot.x;
    const y = Number.isFinite(numY) ? Math.round(Math.min(400, Math.max(115, numY))) : fallbackSpot.y;

    const now = Date.now();
    const rand = Math.random().toString(36).slice(2, 8);
    const id = `w-${now}-${rand}`;
    const pathname = `${ITEM_PREFIX}${String(now).padStart(14, '0')}-${rand}.json`;

    const wish = {
      id,
      author,
      tag: 'Deseo Navideño',
      color,
      text,
      x,
      y,
      createdAt: now
    };

    await put(pathname, JSON.stringify(wish), {
      access: 'public',
      addRandomSuffix: false,
      contentType: 'application/json'
    });

    await Promise.allSettled([
      cache.set(`item:${pathname}`, wish, { ttl: 86400 * 30, name: 'wish-item' }),
      cache.delete(LIST_CACHE_KEY),
      cache.expireTag(LIST_CACHE_TAG)
    ]);

    metric('wishes.created', 1, { outcome: 'success' });
    return Response.json(
      { ok: true, wish: { ...wish, cheers: 1 } },
      { status: 201, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Failed to store shared wish:', error);
    metric('wishes.created', 1, { outcome: 'error' });
    return Response.json(
      { error: 'No se pudo guardar la esfera. Inténtalo de nuevo.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  } finally {
    metric('wishes.write_duration_ms', performance.now() - startedAt);
  }
}
