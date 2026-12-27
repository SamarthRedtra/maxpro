import {notFound} from 'next/navigation';
import {ProjectEditor} from '@/components/projects/project-editor';
import {isFrappeMode} from '@/lib/data-mode';
export default async function Page({params}: {params: Promise<{id: string}>}) {
  const {id} = await params;
  if (!isFrappeMode) notFound();
  return <ProjectEditor key={id} id={id}/>;
}
