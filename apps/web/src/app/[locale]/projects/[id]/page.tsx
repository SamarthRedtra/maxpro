import {notFound} from 'next/navigation';
import {MarketingLayout} from '@/components/marketing/marketing-layout';
import {HomesUnavailable} from '@/components/public/homes-unavailable';
import {ProjectPage} from '@/components/public/project-pages';
import {isFrappeMode} from '@/lib/data-mode';
import {mediaSrc} from '@/lib/frappe/client';
import {publicMetadata} from '@/lib/marketing-metadata';
import {projectId, projectPath} from '@/lib/projects';
import {publicProject} from '@/lib/server/frappe';

type Props = {params: Promise<{locale: string; id: string}>};

export default async function Page({params}: Props) {
  if (!isFrappeMode) notFound();
  const p = await publicProject(projectId((await params).id));
  if (!p) return <MarketingLayout><div className="hd container"><HomesUnavailable/></div></MarketingLayout>;
  if (p === 'missing') notFound();
  return <ProjectPage p={p}/>;
}

export async function generateMetadata({params}: Props) {
  const {locale, id} = await params, p = isFrappeMode ? await publicProject(projectId(id)) : null;
  if (!p || p === 'missing') return publicMetadata(locale, '/projects', ['Project', 'مشروع'], ['A new project on AqarPro.', 'مشروع جديد على عقار برو.'], true);
  const short = (text: string) => text.replace(/\s+/g, ' ').slice(0, 160);
  return publicMetadata(locale, projectPath(p), [p.nameEn, p.nameAr || p.nameEn], [short(p.descriptionEn), short(p.descriptionAr || p.descriptionEn)], false, mediaSrc(p.photos[0]) || undefined);
}
