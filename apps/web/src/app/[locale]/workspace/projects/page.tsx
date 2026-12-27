import {notFound} from 'next/navigation';
import {ProjectsPage} from '@/components/projects/project-list';
import {isFrappeMode} from '@/lib/data-mode';
export default function Page() {
  if (!isFrappeMode) notFound();
  return <ProjectsPage/>;
}
