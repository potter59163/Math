import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ExamHome } from '@/components/app/ExamScreen';
import { th } from '@/lib/content/th';
import { examTopics } from '@/lib/topics';

export const metadata: Metadata = { title: th.exam.title };

/** The sets of the first topic on offer that has a mock exam: only vectors have one so far. */
export default function ExamPage() {
  const [topic] = examTopics();
  if (!topic) notFound();
  return <ExamHome topic={topic} />;
}
