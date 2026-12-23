import type { Course, CourseProgress, Lesson } from '@/types/courses';
import { lessonsOf, validateCourse } from '@/domain/courses';

export interface CoursesState {
  courses: Course[];
  progress: Record<string, CourseProgress>;
  /** Mes votes, par vidéo : true pour « J'aime ». */
  votes: Record<string, boolean>;
}

export type CoursesAction =
  | { type: 'course/publish'; course: Course }
  | { type: 'course/update'; course: Course }
  | { type: 'course/remove'; id: string }
  | { type: 'lesson/vote'; lessonId: string; liked: boolean | null }
  | { type: 'lesson/complete'; courseId: string; lessonId: string }
  | { type: 'lesson/position'; courseId: string; lessonId: string; seconds: number };

const hasLesson = (state: CoursesState, courseId: string, lessonId: string) => {
  const course = state.courses.find((c) => c.id === courseId);
  return Boolean(course && lessonsOf(course).some((l) => l.id === lessonId));
};

const progressOf = (state: CoursesState, courseId: string): CourseProgress => state.progress[courseId] ?? { completed: [], positions: {} };

const vote = <S extends CoursesState>(state: S, lessonId: string, liked: boolean | null): S => {
  const { [lessonId]: before, ...votes } = state.votes;
  const count = (l: Lesson): Lesson => ({ ...l, likes: l.likes + Number(liked === true) - Number(before === true), dislikes: l.dislikes + Number(liked === false) - Number(before === false) });
  return {
    ...state,
    votes: liked === null ? votes : { ...votes, [lessonId]: liked },
    courses: state.courses.map((c) => (lessonsOf(c).some((l) => l.id === lessonId) ? { ...c, sections: c.sections.map((s) => ({ ...s, lessons: s.lessons.map((l) => (l.id === lessonId ? count(l) : l)) })) } : c)),
  };
};

export const coursesReducer = <S extends CoursesState>(state: S, action: CoursesAction): S => {
  switch (action.type) {
    case 'course/publish':
      return validateCourse(action.course) || state.courses.some((c) => c.id === action.course.id) ? state : { ...state, courses: [action.course, ...state.courses] };
    case 'course/update':
      return { ...state, courses: state.courses.map((c) => (c.id === action.course.id ? action.course : c)) };
    case 'course/remove':
      return { ...state, courses: state.courses.filter((c) => c.id !== action.id) };
    case 'lesson/vote':
      return vote(state, action.lessonId, action.liked);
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
