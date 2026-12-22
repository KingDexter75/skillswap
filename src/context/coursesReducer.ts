import type { Course, CourseProgress } from '@/types/courses';
import { lessonsOf, validateCourse } from '@/domain/courses';

export interface CoursesState {
  courses: Course[];
  progress: Record<string, CourseProgress>;
}

export type CoursesAction =
  | { type: 'course/publish'; course: Course }
  | { type: 'lesson/complete'; courseId: string; lessonId: string }
  | { type: 'lesson/position'; courseId: string; lessonId: string; seconds: number };

const hasLesson = (state: CoursesState, courseId: string, lessonId: string) => {
  const course = state.courses.find((c) => c.id === courseId);
  return Boolean(course && lessonsOf(course).some((l) => l.id === lessonId));
};

const progressOf = (state: CoursesState, courseId: string): CourseProgress => state.progress[courseId] ?? { completed: [], positions: {} };

export const coursesReducer = <S extends CoursesState>(state: S, action: CoursesAction): S => {
  switch (action.type) {
    case 'course/publish':
      return validateCourse(action.course) || state.courses.some((c) => c.id === action.course.id) ? state : { ...state, courses: [action.course, ...state.courses] };
    case 'lesson/complete': {
      if (!hasLesson(state, action.courseId, action.lessonId)) return state;
      const p = progressOf(state, action.courseId);
      const completed = p.completed.includes(action.lessonId) ? p.completed : [...p.completed, action.lessonId];
      return { ...state, progress: { ...state.progress, [action.courseId]: { ...p, completed, lastLessonId: action.lessonId } } };
    }
    case 'lesson/position': {
      if (!hasLesson(state, action.courseId, action.lessonId) || !Number.isFinite(action.seconds) || action.seconds < 0) return state;
      const p = progressOf(state, action.courseId);
      return { ...state, progress: { ...state.progress, [action.courseId]: { ...p, positions: { ...p.positions, [action.lessonId]: action.seconds }, lastLessonId: action.lessonId } } };
    }
  }
};
