import {AgencyDashboard} from '@/components/agency/workspace-pages';
import {WorkspaceOnboardingRedirect} from '@/components/auth/workspace-onboarding-redirect';

export default function Page() {
  return (
    <>
      <WorkspaceOnboardingRedirect/>
      <AgencyDashboard/>
    </>
  );
}
