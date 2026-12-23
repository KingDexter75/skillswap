import type { SkillLevel } from './skillswap';

export interface LessonFile {
  id: string;
  name: string;
  size: number;
}

export interface LessonComment {
  id: string;
  authorId: string;
  author: string;
  authorInitials: string;
  text: string;
  date: string;
}

export interface Lesson {
  id: string;
  title: string;
  seconds: number;
  src: string;
  preview: boolean;
  likes: number;
  dislikes: number;
  files: LessonFile[];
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
  learners: number;
  createdAt: string;
  sections: CourseSection[];
}

export interface CourseProgress {
  completed: string[];
  positions: Record<string, number>;
  lastLessonId?: string;
}
