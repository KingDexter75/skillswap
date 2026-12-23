import type { Course, CourseProgress, Lesson } from '@/types/courses';

export const MAX_LESSON_SECONDS = 1800;
export const MAX_VIDEO_BYTES = 500 * 1024 * 1024;
export const VIDEO_EXTENSIONS = ['mp4', 'webm'] as const;

export const checkVideoFile = (name: string, size: number): string | null => {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  if (!(VIDEO_EXTENSIONS as readonly string[]).includes(ext)) return 'Format non pris en charge : utilisez une vidéo MP4 ou WebM.';
  if (size > MAX_VIDEO_BYTES) return 'La vidéo dépasse 500 Mo.';
  return null;
};

// duration vaut NaN sans métadonnées et Infinity pour une durée inconnue (MDN, HTMLMediaElement.duration).
export const checkDuration = (seconds: number): string | null => {
  if (!Number.isFinite(seconds) || seconds <= 0) return 'Durée de la vidéo illisible.';
  if (seconds > MAX_LESSON_SECONDS) return 'Chaque vidéo doit durer 30 minutes au maximum : découpez-la en plusieurs leçons.';
  return null;
};

export const MAX_LESSON_FILES = 10;
export const MAX_LESSON_FILE_BYTES = 50 * 1024 * 1024;
export const LESSON_FILE_EXTENSIONS = ['pdf', 'doc', 'docx', 'zip', 'rar', '7z'];

export const checkLessonFile = (name: string, size: number): string | null => {
  if (!LESSON_FILE_EXTENSIONS.includes(name.split('.').pop()?.toLowerCase() ?? '')) return 'Format non pris en charge : PDF, DOC, DOCX, ZIP, RAR ou 7Z.';
  if (size > MAX_LESSON_FILE_BYTES) return 'Le fichier dépasse 50 Mo.';
  return null;
};

export const MAX_STARS = 6;

/** Part de votes positifs, ramenée sur 6 étoiles ; null tant que personne n'a voté. */
export const starsOf = (lessons: Pick<Lesson, 'likes' | 'dislikes'>[]): number | null => {
  const likes = lessons.reduce((sum, l) => sum + l.likes, 0);
  const votes = lessons.reduce((sum, l) => sum + l.likes + l.dislikes, 0);
  return votes ? (MAX_STARS * likes) / votes : null;
};

export const lessonsOf = (course: Course): Lesson[] => course.sections.flatMap((s) => s.lessons);

export const courseSeconds = (course: Course): number => lessonsOf(course).reduce((sum, l) => sum + l.seconds, 0);

export const nextLesson = (course: Course, lessonId: string): Lesson | undefined => {
  const all = lessonsOf(course);
  return all[all.findIndex((l) => l.id === lessonId) + 1];
};

export const progressPercent = (course: Course, progress?: CourseProgress): number => {
  const total = lessonsOf(course).length;
  return total && progress ? Math.round((100 * progress.completed.length) / total) : 0;
};

export const resumeLesson = (course: Course, progress?: CourseProgress): Lesson | undefined => {
  const all = lessonsOf(course);
  return all.find((l) => l.id === progress?.lastLessonId) ?? all.find((l) => !progress?.completed.includes(l.id)) ?? all[0];
};

export const validateCourseInfo = (c: Pick<Course, 'title' | 'description'>): string | null => {
  if (c.title.trim().length < 5) return 'Le titre doit contenir au moins 5 caractères.';
  if (c.description.trim().length < 20) return 'La description doit contenir au moins 20 caractères.';
  return null;
};

export const validateCourse = (c: Pick<Course, 'title' | 'description' | 'sections'>): string | null => {
  const info = validateCourseInfo(c);
  if (info) return info;
  if (c.sections.length === 0) return 'Ajoutez au moins une section.';
  for (const s of c.sections) {
    if (!s.title.trim()) return 'Chaque section doit avoir un titre.';
    if (s.lessons.length === 0) return `La section « ${s.title} » ne contient aucune vidéo.`;
    for (const l of s.lessons) {
      if (!l.title.trim()) return 'Chaque vidéo doit avoir un titre.';
      const problem = checkDuration(l.seconds);
      if (problem) return `« ${l.title} » : ${problem}`;
    }
  }
  return null;
};
