import type { SkillLevel } from './skillswap';

export interface Lesson {
  id: string;
  title: string;
  seconds: number;
  src: string;
  preview: boolean;
}

export interface CourseSection {
  id: string;
  title: string;
  lessons: Lesson[];
}

export interface Course {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  objectives: string[];
  topic: string;
  level: SkillLevel;
  authorId: string;
  authorName: string;
  authorInitials: string;
  coverUrl?: string;
  rating: number;
  learners: number;
  createdAt: string;
  sections: CourseSection[];
}

export interface CourseProgress {
  completed: string[];
  positions: Record<string, number>;
  lastLessonId?: string;
}
