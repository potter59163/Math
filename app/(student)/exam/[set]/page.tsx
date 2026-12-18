import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ExamSetScreen } from '@/components/app/ExamScreen';
import { th } from '@/lib/content/th';
import { fillTokens } from '@/lib/core/tokens';
import { examTopics, packOf } from '@/lib/topics';

type Props = { params: Promise<{ set: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { set } = await params;
  return { title: `${th.exam.title} ${fillTokens(th.exam.set, { set })}` };
}

export default async function ExamSetPage({ params }: Props) {
  const { set } = await params;
  const [topic] = examTopics();
  if (!topic || !packOf(topic).exam?.sets.includes(set)) notFound();
  return <ExamSetScreen topic={topic} set={set} />;
}
