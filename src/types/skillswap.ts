import type { WebVital } from './admin';

export type SkillLevel = 'Débutant' | 'Intermédiaire' | 'Avancé';
export type SessionMode = 'Distanciel' | 'Présentiel';
export type SessionStatus = 'pending' | 'accepted' | 'declined' | 'confirmed' | 'ongoing' | 'completed' | 'cancelled' | 'disputed';
export type LearningMode = 'En ligne' | 'Présentiel' | 'Les deux';
export type UserRole = 'student' | 'admin';
export type ResourceFileType = 'PDF' | 'DOC' | 'DOCX' | 'TXT' | 'PPTX' | 'XLSX';
export type SubjectIcon = 'code' | 'math' | 'database' | 'language' | 'physics' | 'design' | 'network' | 'finance';

export type SkillValidation = 'declared' | 'certified';
export type RatingCriterion = 'teaching' | 'punctuality' | 'clarity' | 'commitment' | 'mastery';

export interface Skill {
  id: string;
  name: string;
  topic: string;
  level: SkillLevel;
  icon: SubjectIcon;
  experience: string;
  availability: string;
  mode: LearningMode;
  rate: number;
  validation: SkillValidation;
}

export interface Review {
  id: string;
  author: string;
  authorInitials: string;
  criteria: Record<RatingCriterion, number>;
  comment: string;
  date: string;
  subject: string;
}

export interface Badge {
  id: string;
  label: string;
  description: string;
  icon: 'award' | 'flame' | 'star' | 'shield' | 'book' | 'users';
  earned: boolean;
}

export interface Student {
  id: string;
  fullName: string;
  shortName: string;
  initials: string;
  email: string;
  university: string;
  faculty: string;
  field: string;
  level: string;
  city: string;
  bio: string;
  photoUrl?: string;
  verified: boolean;
  rating: number;
  reviewsCount: number;
  availability: 'Disponible' | 'Occupé' | 'Absent';
  slots: string[];
  learningMode: LearningMode;
  offers: Skill[];
  wants: Skill[];
  reviews: Review[];
  joinedAt: string;
}

export type Profile = Pick<Student, 'fullName' | 'shortName' | 'initials' | 'email' | 'university' | 'faculty' | 'field' | 'level' | 'city' | 'bio' | 'photoUrl' | 'slots' | 'joinedAt'>;

export interface TutoringOffer {
  id: string;
  kind: 'offer' | 'request';
  student: Student;
  subject: string;
  level: SkillLevel;
  mode: SessionMode;
  institution: string;
  availabilityLabel: string;
  description: string;
  hours: number;
  rate: number;
  /** Compétence certifiée proposée ; absente pour une demande d'aide. */
  skillId?: string;
}

export interface SessionItem {
  id: string;
  subject: string;
  topic: string;
  icon: SubjectIcon;
  partnerId: string;
  partnerName: string;
  partnerInitials: string;
  tutorId: string;
  learnerId: string;
  date: string;
  startTime: string;
  endTime: string;
  mode: SessionMode;
  location: string;
  hours: number;
  rate?: number;
  status: SessionStatus;
  validatedBy: { tutor: boolean; learner: boolean };
  requestedBy: string;
  myRating?: Record<RatingCriterion, number>;
  notes?: string;
}

export interface ResourceItem {
  id: string;
  title: string;
  subject: string;
  author: string;
  authorId: string;
  status: 'pending' | 'approved' | 'rejected';
  /** Pourquoi la vérification automatique a laissé la décision au modérateur. */
  note?: string;
  fileType: ResourceFileType;
  pages: number;
  sizeMb: number;
  rating: number;
  downloads: number;
  uploadedAt: string;
  description: string;
  fileId?: string;
}

export interface AdminActivity {
  id: string;
  type: 'signup' | 'session' | 'resource' | 'report' | 'review';
  message: string;
  actor: string;
  minutesAgo: number;
}

export interface AdminStats {
  studentsCount: number;
  studentsTrend: number;
  sessionsDone: number;
  sessionsTrend: number;
  coinsExchanged: number;
  coinsTrend: number;
  globalRating: number;
  ratingTrend: number;
  monthly: { month: string; sessions: number; hours: number }[];
  activities: AdminActivity[];
  /** Pourcentage de séances terminées parmi celles arrivées à leur terme. */
  successRate: number;
  disputes: number;
  vitals: WebVital[];
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  minutesAgo: number;
  read: boolean;
  kind: 'session' | 'message' | 'credit' | 'review' | 'system';
}

export interface AdminUserRow {
  id: string;
  name: string;
  initials: string;
  photoUrl: string | null;
  email: string;
  university: string;
  status: 'Actif' | 'Suspendu';
  sessions: number;
  joinedAt: string;
}

export interface ReportItem {
  id: string;
  reason: string;
  target: string;
  reporter: string;
  minutesAgo: number;
  severity: 'Faible' | 'Moyenne' | 'Élevée';
}

export type AppRoute =
  | 'landing' | 'login' | 'register'
  | 'dashboard' | 'matching' | 'profile' | 'sessions' | 'wallet' | 'leaderboard' | 'resources' | 'messages' | 'visio' | 'courses' | 'course-new' | 'my-courses'
  | 'admin' | 'admin-users' | 'admin-skills' | 'admin-content' | 'admin-sessions' | 'admin-reports' | 'admin-stats' | 'admin-settings';

export interface Attachment { name: string; kind: 'pdf' | 'image' | 'document'; size: number; url?: string }

export interface ChatMessage { id: string; fromMe: boolean; text: string; time: string; attachment?: Attachment }

export interface ConversationItem {
  id: string;
  partnerId: string;
  name: string;
  initials: string;
  lastMessage: string;
  minutesAgo: number;
  unread: number;
  messages: ChatMessage[];
}

export type AdminSessionRow = Pick<SessionItem, 'id' | 'subject' | 'topic' | 'date' | 'startTime' | 'endTime' | 'hours' | 'status'> & { participants: string; paid: boolean };

export interface Page<T> { items: T[]; total: number; pages: number }
