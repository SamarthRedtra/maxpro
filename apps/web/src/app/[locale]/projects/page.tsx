import {notFound} from 'next/navigation';
import {ProjectResults} from '@/components/public/project-pages';
import {isFrappeMode} from '@/lib/data-mode';
import {publicMetadata} from '@/lib/marketing-metadata';
import {publicProjects} from '@/lib/server/frappe';

export default async function Page() {
  if (!isFrappeMode) notFound();
  return <ProjectResults projects={await publicProjects()}/>;
}

export async function generateMetadata({params}: {params: Promise<{locale: string}>}) {
  return publicMetadata((await params).locale, '/projects', ['New projects in Qatar', 'مشاريع جديدة في قطر'], ['New buildings and compounds from developers in Qatar, with prices and the units still available.', 'مبانٍ ومجمعات جديدة من المطورين في قطر، مع الأسعار والوحدات المتاحة.'], !isFrappeMode);
}
