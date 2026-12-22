import type { Course } from '@/types/courses';
import { useAppData } from '@/context/AppData';
import { SubjectIcon } from '@/components/ui/SubjectIcon';
import { cx } from '@/lib/format';

const GRADIENTS = ['from-brand-600 to-ink-950', 'from-sky-600 to-indigo-900', 'from-emerald-600 to-teal-900', 'from-amber-500 to-rose-700', 'from-fuchsia-600 to-brand-800'];

export const CourseCover = ({ course, className }: { course: Pick<Course, 'id' | 'topic' | 'title' | 'coverUrl'>; className?: string }) => {
  const { topics } = useAppData();
  const icon = topics.find((t) => t.id === course.topic)?.icon ?? 'code';
  const gradient = GRADIENTS[course.id.split('').reduce((s, c) => s + c.charCodeAt(0), 0) % GRADIENTS.length];
  if (course.coverUrl) return <img src={course.coverUrl} alt="" className={cx('aspect-video w-full object-cover', className)} />;
  return (
    <div className={cx('relative flex aspect-video w-full items-end overflow-hidden bg-gradient-to-br p-4', gradient, className)} aria-hidden="true">
      <span className="absolute -right-6 -top-6 size-32 rounded-full bg-white/10" />
      <span className="absolute right-4 top-4 scale-150 opacity-90"><SubjectIcon icon={icon} /></span>
      <span className="line-clamp-2 max-w-[80%] text-lg font-extrabold leading-tight text-white">{course.title}</span>
    </div>
  );
};
