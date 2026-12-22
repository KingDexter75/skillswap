import type { Action, AppState } from '@/context/reducer';
import type { AccountForm, ProfileForm } from '@/domain/registration';
import { ME } from './me';

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

const call = async (method: string, path: string, body?: object | FormData): Promise<Response> => {
  const json = body && !(body instanceof FormData);
  const response = await fetch(`/api${path}`, { method, body: json ? JSON.stringify(body) : (body as FormData | undefined), headers: json ? { 'Content-Type': 'application/json' } : undefined })
    .catch(() => { throw new ApiError('Serveur injoignable. Vérifiez votre connexion.', 0); });
  if (response.ok) return response;
  const { message } = (await response.json().catch(() => ({}))) as { message?: string };
  throw new ApiError(message ?? 'Le serveur ne répond pas correctement. Réessayez dans un instant.', response.status);
};

export const login = (email: string, password: string) => call('POST', '/auth/login', { email, password });
export const logout = () => call('POST', '/auth/logout', {});

export const fetchState = async (): Promise<AppState> => (await (await call('GET', '/state')).json()) as AppState;

export const uploadFile = async (purpose: 'video' | 'document' | 'attachment', file: File): Promise<{ id: string; url: string }> => {
  const form = new FormData();
  form.append('file', file);
  return (await (await call('POST', `/files/${purpose}`, form)).json()) as { id: string; url: string };
};

export const register = async (account: AccountForm, profile: ProfileForm, photo?: File) => {
  await call('POST', '/auth/register', { account, profile });
  if (!photo) return;
  // Le compte existe déjà à ce stade : une photo refusée ne doit pas faire croire à un échec de l'inscription.
  await uploadFile('attachment', photo).then(({ id }) => call('PATCH', '/profile', { photoId: id })).catch(() => undefined);
};

export const downloadResource = async (id: string): Promise<{ blob: Blob; name: string }> => {
  const response = await call('GET', `/resources/${id}/file`);
  const name = /filename\*=UTF-8''([^;]+)/.exec(response.headers.get('Content-Disposition') ?? '')?.[1];
  return { blob: await response.blob(), name: decodeURIComponent(name ?? 'ressource') };
};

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
    case 'skill/evaluate': return ['POST', `/skills/${a.id}/test`, { answers: a.answers }];
    case 'skill/request-certification': return ['POST', `/skills/${a.id}/certification-request`, {}];
    case 'validation/resolve': return ['POST', `/admin/skills/${a.id}/certification`, { approve: a.approve }];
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
    case 'resource/buy': return ['POST', `/resources/${a.id}/purchase`, {}];
    case 'course/publish': return ['POST', '/courses', a.course];
    case 'lesson/complete': return ['POST', `/lessons/${a.lessonId}/completion`, {}];
    case 'lesson/position': return ['PUT', `/lessons/${a.lessonId}/position`, { seconds: a.seconds }];
    case 'lesson/viewed': return ['POST', `/lessons/${a.lessonId}/view`, { played: a.played }];
    case 'resource/download':
    case 'state/replace': return null;
  }
};

export const sendAction = async (action: Action): Promise<void> => {
  const r = request(action);
  if (r) await call(...r);
};
