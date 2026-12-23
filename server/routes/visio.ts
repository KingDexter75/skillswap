import type { ServerResponse } from 'node:http';
import type { FastifyInstance } from 'fastify';
import { visioPhase } from '@/domain/visio';
import type { SessionItem } from '@/types/skillswap';
import { one, type Db } from '../db';
import { account, body, fail, integer, oneOf, param, text, type Context } from '../http';
import { sessionFor } from '../sessions';

interface Room { round: number; members: Map<string, ServerResponse> }
interface Signal { round: number; sdp: { type: 'offer' | 'answer'; sdp: string } }

const HEARTBEAT_MS = 15_000;

const SIGNAL = {
  round: integer(1, 1_000_000),
  sdp: { type: 'object', additionalProperties: false, required: ['type', 'sdp'], properties: { type: oneOf('offer', 'answer'), sdp: text(30_000) } },
};

const openSession = async (db: Db, id: string, me: string): Promise<SessionItem> => {
  const s = await sessionFor(db, id, me);
  if (!s || ![s.tutorId, s.learnerId].includes(me)) throw fail(404, 'Séance introuvable.');
  if (visioPhase(s, Date.now()) !== 'open') throw fail(403, 'La salle est ouverte seulement pendant le créneau de la séance.');
  return s;
};

const send = (stream: ServerResponse | undefined, event: string, data: object = {}) => {
  if (stream && !stream.writableEnded) stream.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
};

const leave = (rooms: Map<string, Room>, id: string, me: string, stream: ServerResponse) => {
  const room = rooms.get(id);
  if (room?.members.get(me) !== stream) return;
  room.members.delete(me);
  if (!room.members.size) rooms.delete(id);
  for (const partner of room.members.values()) send(partner, 'left');
};

const enter = (rooms: Map<string, Room>, s: SessionItem, me: string, stream: ServerResponse) => {
  const room = rooms.get(s.id) ?? { round: 0, members: new Map<string, ServerResponse>() };
  rooms.set(s.id, room);
  const previous = room.members.get(me);
  room.members.set(me, stream);
  send(previous, 'replaced');
  previous?.end();
  if (room.members.size < 2) return;
  // Un nouveau numéro à chaque mise en relation : les réponses de la précédente sont ignorées.
  room.round += 1;
  for (const [id, member] of room.members) send(member, 'ready', { round: room.round, caller: id === s.tutorId });
};

// Le droit d'entrer est revérifié pendant l'appel : fin du créneau, séance annulée ou compte suspendu.
const watch = (db: Db, id: string, me: string, stream: ServerResponse) => setInterval(() => {
  Promise.all([openSession(db, id, me), one(db, `SELECT 1 FROM users WHERE id = $1 AND status = 'Actif'`, [me])])
    .then(([, active]) => { if (!active) throw fail(403, 'Compte suspendu.'); send(stream, 'alive'); })
    .catch((error: { statusCode?: number }) => { if (error.statusCode) { send(stream, 'closed'); stream.end(); } });
}, HEARTBEAT_MS);

const endOnClose = (app: FastifyInstance, rooms: Map<string, Room>) =>
  app.addHook('preClose', async () => { for (const room of rooms.values()) for (const member of room.members.values()) member.end(); });

export const visioRoutes = ({ app, pool }: Context) => {
  const rooms = new Map<string, Room>();
  endOnClose(app, rooms);

  app.get('/api/sessions/:id/visio', async (request, reply) => {
    const me = account(request).id;
    const s = await openSession(pool, param(request), me);
    reply.hijack();
    const stream = reply.raw;
    // Page fermée pendant la vérification : personne n'entre.
    if (stream.destroyed) return;
    // Sans cet en-tête, Nginx garderait les événements en mémoire au lieu de les transmettre.
    stream.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' });
    send(stream, 'alive');
    const timer = watch(pool, s.id, me, stream);
    stream.on('close', () => { clearInterval(timer); leave(rooms, s.id, me, stream); });
    enter(rooms, s, me, stream);
  });

  app.post<{ Body: Signal }>('/api/sessions/:id/visio', body(SIGNAL), async (request) => {
    const me = account(request).id;
    const s = await openSession(pool, param(request), me);
    const room = rooms.get(s.id);
    const partner = room?.members.get(s.partnerId);
    if (!room?.members.has(me) || !partner || room.round !== request.body.round) throw fail(409, 'Votre partenaire a quitté la salle.');
    send(partner, 'signal', request.body);
    return { ok: true };
  });
};
