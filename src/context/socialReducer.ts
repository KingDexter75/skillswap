import type { ChatMessage, ConversationItem, NotificationItem, ReportItem, TutoringOffer } from '@/types/skillswap';

export interface SocialState {
  listings: TutoringOffer[];
  conversations: ConversationItem[];
  notifications: NotificationItem[];
  reports: ReportItem[];
}

export type SocialAction =
  | { type: 'listing/add'; listing: TutoringOffer }
  | { type: 'message/send'; conversationId: string; message: ChatMessage }
  | { type: 'message/receive'; conversationId: string; message: ChatMessage }
  | { type: 'conversation/read'; id: string }
  | { type: 'conversation/open'; conversation: ConversationItem }
  | { type: 'notification/add'; notification: NotificationItem }
  | { type: 'notification/read'; id?: string }
  | { type: 'report/add'; report: ReportItem }
  | { type: 'report/resolve'; id: string };

const addMessage = (state: SocialState, id: string, message: ChatMessage, unread: number): SocialState => ({
  ...state,
  conversations: state.conversations.map((c) =>
    c.id === id ? { ...c, messages: [...c.messages, message], lastMessage: message.text || message.attachment?.name || '', minutesAgo: 0, unread: c.unread + unread } : c,
  ),
});

export const socialReducer = <S extends SocialState>(state: S, action: SocialAction): S => {
  switch (action.type) {
    case 'listing/add':
      return { ...state, listings: [action.listing, ...state.listings] };
    case 'message/send':
      return addMessage(state, action.conversationId, { ...action.message, fromMe: true }, 0) as S;
    case 'message/receive':
      return addMessage(state, action.conversationId, { ...action.message, fromMe: false }, 1) as S;
    case 'conversation/read':
      return { ...state, conversations: state.conversations.map((c) => (c.id === action.id ? { ...c, unread: 0 } : c)) };
    case 'conversation/open':
      return state.conversations.some((c) => c.partnerId === action.conversation.partnerId)
        ? state
        : { ...state, conversations: [action.conversation, ...state.conversations] };
    case 'notification/add':
      return { ...state, notifications: [action.notification, ...state.notifications] };
    case 'notification/read':
      return { ...state, notifications: state.notifications.map((n) => (!action.id || n.id === action.id ? { ...n, read: true } : n)) };
    case 'report/add':
      return action.report.reason.trim() ? { ...state, reports: [action.report, ...state.reports] } : state;
    case 'report/resolve':
      return { ...state, reports: state.reports.filter((r) => r.id !== action.id) };
  }
};
