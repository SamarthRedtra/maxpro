import {FrappeSetupPage} from '@/components/auth/frappe-setup-page';
import {OrganizationNavigation} from '@/components/gemini/organization-workspace';

export default function Page() {
  return (
    <>
      <OrganizationNavigation/>
      <FrappeSetupPage/>
    </>
  );
}