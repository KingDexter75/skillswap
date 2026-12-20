export type SkillLevel = 'Débutant' | 'Intermédiaire' | 'Avancé';
export type SessionMode = 'Distanciel' | 'Présentiel';
export type SessionStatus = 'upcoming' | 'ongoing' | 'completed' | 'cancelled';
export type UserRole = 'student' | 'admin';
export type ResourceFileType = 'PDF' | 'DOCX' | 'PPTX';
export type SubjectIcon = 'code' | 'math' | 'database' | 'language' | 'physics' | 'design' | 'network' | 'finance';

export interface Skill {
  id: string;
  name: string;
  level: SkillLevel;
  icon: SubjectIcon;
}

interface WeeklySlot {
  day: 'Lundi' | 'Mardi' | 'Mercredi' | 'Jeudi' | 'Vendredi' | 'Samedi' | 'Dimanche';
  slots: string[];
}

interface Review {
  id: string;
  author: string;
  authorInitials: string;
  rating: number;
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
  field: string;
  level: string;
  city: string;
  bio: string;
  verified: boolean;
  rating: number;
  reviewsCount: number;
  availability: 'Disponible' | 'Occupé' | 'Absent';
  offers: Skill[];
  wants: Skill[];
  schedule: WeeklySlot[];
  reviews: Review[];
  badges: Badge[];
  joinedAt: string;
}

export interface TimeCredit {
  balance: number;
  earned: number;
  spent: number;
}

export interface TutoringOffer {
  id: string;
  kind: 'offer' | 'request';
  student: Student;
  subject: string;
  level: SkillLevel;
  mode: SessionMode;
  institution: string;
  availabilityLabel: string;
  matchScore: number;
  description: string;
}

export interface SessionItem {
  id: string;
  subject: string;
  topic: string;
  icon: SubjectIcon;
  partnerName: string;
  partnerInitials: string;
  role: 'tutor' | 'learner';
  date: string;
  startTime: string;
  endTime: string;
  mode: SessionMode;
  location: string;
  credits: number;
  status: SessionStatus;
  notes?: string;
}

export interface ResourceItem {
  id: string;
  title: string;
  subject: string;
  author: string;
  fileType: ResourceFileType;
  pages: number;
  sizeMb: number;
  rating: number;
  downloads: number;
  uploadedAt: string;
  description: string;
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
  creditsExchanged: number;
  creditsTrend: number;
  globalRating: number;
  ratingTrend: number;
  monthly: { month: string; sessions: number; credits: number }[];
  activities: AdminActivity[];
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
  email: string;
  university: string;
  status: 'Actif' | 'Suspendu' | 'En attente';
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
  | 'dashboard' | 'matching' | 'profile' | 'sessions' | 'resources' | 'messages'
  | 'admin' | 'admin-users' | 'admin-content' | 'admin-sessions' | 'admin-reports' | 'admin-stats' | 'admin-settings';

export interface ConversationItem {
  id: string;
  name: string;
  initials: string;
  lastMessage: string;
  minutesAgo: number;
  unread: number;
  messages: { id: string; fromMe: boolean; text: string; time: string }[];
}
