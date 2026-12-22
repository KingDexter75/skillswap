import { MESSAGE_PAGE } from '@/domain/attachments';
import type { ChatMessage, ConversationItem } from '@/types/skillswap';
import { rows, type Db } from './db';

const TIME_ZONE = process.env.TZ ?? 'Africa/Douala';

// $1 : lecteur, $2 : fuseau horaire, $3 : nombre de messages.
const lastMessages = (where: string) => `
  SELECT m.id, m.sender_id = $1 AS "fromMe", m.body AS text, to_char(m.created_at AT TIME ZONE $2, 'HH24:MI') AS time, m.created_at,
    CASE WHEN f.id IS NOT NULL THEN json_build_object('name', f.name, 'size', f.size, 'url', '/api/files/' || f.id,
      'kind', CASE WHEN f.mime LIKE 'image/%' THEN 'image' WHEN f.mime = 'application/pdf' THEN 'pdf' ELSE 'document' END) END AS attachment
  FROM messages m LEFT JOIN files f ON f.id = m.file_id WHERE ${where} ORDER BY m.created_at DESC, m.id DESC LIMIT $3`;

const AS_JSON = `json_agg(json_build_object('id', x.id, 'fromMe', x."fromMe", 'text', x.text, 'time', x.time, 'attachment', x.attachment) ORDER BY x.created_at, x.id)`;

export const conversationsOf = (db: Db, me: string): Promise<ConversationItem[]> =>
  rows(db, `
    SELECT c.id, p.id AS "partnerId", p.short_name AS name, p.initials, coalesce(m.last, '') AS "lastMessage", coalesce(m.list, '[]') AS messages,
      floor(extract(epoch FROM now() - coalesce(m.at, c.created_at)) / 60)::int AS "minutesAgo",
      (SELECT count(*)::int FROM messages WHERE conversation_id = c.id AND sender_id <> $1 AND read_at IS NULL) AS unread
    FROM conversations c JOIN users p ON p.id = CASE WHEN c.user_a = $1 THEN c.user_b ELSE c.user_a END
    LEFT JOIN LATERAL (
      SELECT ${AS_JSON} AS list, max(x.created_at) AS at, (array_agg(coalesce(nullif(x.text, ''), x.attachment ->> 'name') ORDER BY x.created_at DESC, x.id DESC))[1] AS last
      FROM (${lastMessages('m.conversation_id = c.id')}) x) m ON true
    WHERE c.user_a = $1 OR c.user_b = $1 ORDER BY coalesce(m.at, c.created_at) DESC`, [me, TIME_ZONE, MESSAGE_PAGE]);

export const messagesBefore = async (db: Db, me: string, conversation: string, before: string): Promise<ChatMessage[]> => {
  const [row] = await rows<{ list: ChatMessage[] | null }>(db, `
    SELECT ${AS_JSON} AS list FROM (${lastMessages('m.conversation_id = $4 AND (m.created_at, m.id) < (SELECT created_at, id FROM messages WHERE id = $5 AND conversation_id = $4)')}) x`, [me, TIME_ZONE, MESSAGE_PAGE, conversation, before]);
  return row?.list ?? [];
};
