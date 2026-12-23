import type { Action, AppState } from '@/context/reducer';
import type { AccountForm, ProfileForm } from '@/domain/registration';
import type { OpenTest, TestResult } from '@/domain/skillTest';
import type { ChatMessage, Page } from '@/types/skillswap';
import { toAvatar, toCover } from './image';
import { ME } from './me';
import { mergeState, type Catalog, type Personal } from './state';

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

const TIMEOUT_MS = 20_000;
const ATTEMPTS = 3;
const UNREACHABLE = [0, 502, 503, 504];

const send = async (method: string, path: string, body?: object | FormData, headers: Record<string, string> = {}): Promise<Response> => {
  const json = body && !(body instanceof FormData);
  // Un fichier sur un réseau lent et un test rédigé par l'IA peuvent légitimement dépasser cette limite.
  const signal = body instanceof FormData || /^\/files\/[^/]+$|\/(file|test)$/.test(path) ? undefined : AbortSignal.timeout(TIMEOUT_MS);
  const response = await fetch(`/api${path}`, { method, signal, body: json ? JSON.stringify(body) : (body as FormData | undefined), headers: json ? { ...headers, 'Content-Type': 'application/json' } : headers })
    .catch(() => { throw new ApiError('Serveur injoignable. Vérifiez votre connexion.', 0); });
  if (response.ok || response.status === 304) return response;
  const { message } = (await response.json().catch(() => ({}))) as { message?: string };
  throw new ApiError(message ?? (response.status === 429 ? 'Trop de demandes. Patientez une minute.' : 'Le serveur ne répond pas correctement. Réessayez dans un instant.'), response.status);
};

const operationKey = () => ({ 'Idempotency-Key': `op-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}` });

// Seules les demandes sans risque de doublon sont renvoyées : les lectures, et les écritures qui portent une clé.
const call: typeof send = async (method, path, body, headers = {}) => {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await send(method, path, body, headers);
    } catch (error) {
      const again = (method === 'GET' || 'Idempotency-Key' in headers) && attempt < ATTEMPTS && UNREACHABLE.includes((error as ApiError).status);
      if (!again) throw error;
      // L'attente double, avec une part de hasard pour que tous les navigateurs ne reviennent pas au même instant.
      await new Promise((resolve) => { setTimeout(resolve, 300 * 2 ** attempt * (0.5 + Math.random())); });
    }
  }
};

declare global {
  /** Demandes lancées par public/boot.js avant le chargement de React. */
  interface Window { early?: Record<string, Promise<Response> | undefined> }
}

const known = new Map<string, { etag: string; data: unknown }>();

const early = async (path: string): Promise<Response | undefined> => {
  const pending = window.early?.[path];
  if (window.early) window.early[path] = undefined;
  const response = await pending?.catch(() => undefined);
  return response?.ok ? response : undefined;
};

/** Le serveur répond 304, sans contenu, si rien n'a changé depuis la dernière lecture : le même objet est alors rendu. */
const read = async <T>(path: string): Promise<T> => {
  const last = known.get(path);
  const response = (await early(path)) ?? (await call('GET', path, undefined, last && { 'If-None-Match': last.etag }));
  if (last && response.status === 304) return last.data as T;
  const data = (await response.json()) as T;
  known.set(path, { etag: response.headers.get('ETag') ?? '', data });
  return data;
};

export const login = (email: string, password: string) => call('POST', '/auth/login', { email, password });
export const logout = async () => {
  await call('POST', '/auth/logout', {});
  known.clear();
};

let merged: { personal: Personal; catalog: Catalog; state: AppState } | undefined;

export const fetchState = async (): Promise<AppState> => {
  const [personal, catalog] = await Promise.all([read<Personal>('/state'), read<Catalog>('/catalog')]);
  if (merged?.personal !== personal || merged.catalog !== catalog) merged = { personal, catalog, state: mergeState(personal, catalog) };
  return merged.state;
};

export const fetchPage = async <T>(path: string): Promise<Page<T>> => (await (await call('GET', path)).json()) as Page<T>;

export const fetchMessagesBefore = async (conversation: string, before: string): Promise<ChatMessage[]> =>
  (await (await call('GET', `/conversations/${conversation}/messages?before=${before}`)).json()) as ChatMessage[];

export const uploadFile = async (purpose: 'video' | 'lesson' | 'document' | 'attachment', file: File): Promise<{ id: string; url: string; pages?: number; status?: 'approved' | 'pending' }> => {
  const form = new FormData();
  form.append('file', file);
  return (await (await call('POST', `/files/${purpose}`, form)).json()) as { id: string; url: string; pages?: number; status?: 'approved' | 'pending' };
};

export const uploadPhoto = async (photo: File) => uploadFile('attachment', await toAvatar(photo));

export const uploadCover = async (image: File) => (await uploadFile('attachment', await toCover(image))).url;

export const sendComment = (lessonId: string, id: string, text: string) => call('POST', `/lessons/${lessonId}/comments`, { id, text }, operationKey());

export const deleteComment = (id: string) => call('DELETE', `/comments/${id}`, undefined, operationKey());

export const changePassword = (current: string, password: string) => call('PUT', '/auth/password', { current, password });

export const startTest = async (skillId: string): Promise<OpenTest> => (await (await call('POST', `/skills/${skillId}/test`, {})).json()) as OpenTest;

export const submitTest = async (skillId: string, answers: number[]): Promise<TestResult> =>
  (await (await call('POST', `/skills/${skillId}/test/answers`, { answers }, operationKey())).json()) as TestResult;

export const sendSignal = (sessionId: string, signal: { round: number; sdp: RTCSessionDescriptionInit }) => call('POST', `/sessions/${sessionId}/visio`, signal);

export const register = async (account: AccountForm, profile: ProfileForm, photo?: File) => {
  await call('POST', '/auth/register', { account, profile });
  if (!photo) return;
  // Le compte existe déjà à ce stade : une photo refusée ne doit pas faire croire à un échec de l'inscription.
  await uploadPhoto(photo).then(({ id }) => call('PATCH', '/profile', { photoId: id })).catch(() => undefined);
};

export const downloadResource = async (id: string): Promise<{ blob: Blob; name: string }> => {
  const response = await call('GET', `/resources/${id}/file`);
  const name = /filename\*=UTF-8''([^;]+)/.exec(response.headers.get('Content-Disposition') ?? '')?.[1];
  return { blob: await response.blob(), name: decodeURIComponent(name ?? 'ressource') };
};

export const saveResource = async (id: string): Promise<void> => {
  const { blob, name } = await downloadResource(id);
  const url = URL.createObjectURL(blob);
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  URL.revokeObjectURL(url);
};

export const resourceText = async (id: string): Promise<string> =>
  ((await (await call('GET', `/admin/resources/${id}/text`)).json()) as { text: string }).text;

const apiPath = (url: string) => url.replace('/api', '');

export const fetchFile = async (url: string): Promise<Blob> => (await call('GET', apiPath(url))).blob();

export const fileText = async (url: string): Promise<string> =>
  ((await (await call('GET', `${apiPath(url)}/text`)).json()) as { text: string }).text;

/** Traduit une action de l'interface en appel REST ; null si elle ne concerne que l'affichage. */
const request = (a: Action): [string, string, object?] | null => {
  switch (a.type) {
    case 'session/add': return ['POST', '/sessions', { ...a.session, role: a.session.tutorId === ME ? 'tutor' : 'learner' }];
    case 'session/status': return ['PATCH', `/sessions/${a.id}`, { status: a.status }];
    case 'session/validate': return ['POST', `/sessions/${a.id}/validation`, {}];
    case 'session/rate': return ['POST', `/sessions/${a.id}/rating`, { criteria: a.criteria }];
    case 'session/resolve': return ['POST', `/admin/sessions/${a.id}/resolution`, { outcome: a.outcome }];
    case 'skill/add': return ['POST', '/skills', { ...a.skill, list: a.list }];
    case 'skill/update': return ['PUT', `/skills/${a.skill.id}`, a.skill];
    case 'skill/remove': return ['DELETE', `/skills/${a.id}`];
    case 'listing/add': return ['POST', '/listings', a.listing];
    case 'conversation/open': return ['POST', '/conversations', { id: a.conversation.id, partnerId: a.conversation.partnerId }];
    case 'conversation/read': return ['POST', `/conversations/${a.id}/read`, {}];
    case 'message/send': return ['POST', `/conversations/${a.conversationId}/messages`, { id: a.message.id, text: a.message.text, fileId: a.message.attachment?.url?.split('/').pop() }];
    case 'notification/read': return ['POST', '/notifications/read', { id: a.id }];
    case 'report/add': return ['POST', '/reports', a.report];
    case 'report/resolve': return ['DELETE', `/admin/reports/${a.id}`];
    case 'profile/update': return ['PATCH', '/profile', a.profile];
    case 'goals/set': return ['PUT', '/goals', a.goals];
    case 'weights/set': return ['PUT', '/admin/weights', { weights: a.weights }];
    case 'topic/add': return ['POST', '/admin/topics', a.topic];
    case 'institution/set': return ['PATCH', `/admin/institutions/${a.id}`, { status: a.status }];
    case 'user/status': return ['PATCH', `/admin/users/${a.id}`, { status: a.status }];
    case 'badge/toggle': return ['PUT', `/admin/badges/${a.id}`, { enabled: a.enabled }];
    case 'resource/add': return ['POST', '/resources', a.resource];
    case 'resource/review': return ['POST', `/admin/resources/${a.id}/review`, { approve: a.approve }];
    case 'resource/withdraw': return ['POST', `/admin/resources/${a.id}/withdraw`, {}];
    case 'resource/buy': return ['POST', `/resources/${a.id}/purchase`, {}];
    case 'course/buy': return ['POST', `/courses/${a.id}/purchase`, {}];
    case 'course/publish': return ['POST', '/courses', a.course];
    case 'course/update': return ['PUT', `/courses/${a.course.id}`, a.course];
    case 'course/remove': return ['DELETE', `/courses/${a.id}`];
    case 'lesson/vote': return ['PUT', `/lessons/${a.lessonId}/vote`, { vote: a.liked === null ? 'none' : a.liked ? 'like' : 'dislike' }];
    case 'lesson/complete': return ['POST', `/lessons/${a.lessonId}/completion`, {}];
    case 'lesson/position': return ['PUT', `/lessons/${a.lessonId}/position`, { seconds: a.seconds }];
    case 'lesson/viewed': return ['POST', `/lessons/${a.lessonId}/view`, { played: a.played }];
    case 'resource/download':
    case 'state/replace': return null;
  }
};

export const sendAction = async (action: Action): Promise<void> => {
  const r = request(action);
  if (r) await call(r[0], r[1], r[2], operationKey());
};
