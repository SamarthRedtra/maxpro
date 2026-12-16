/** Frappe adapter (NEXT_PUBLIC_MAXPRO_DATA_MODE=frappe). Every call is authorized server-side by
 * aqarpro.utils.command.org_command (membership, role matrix, revision, quotas, audit). */
import type {DemoState} from '@/components/gemini/demo-provider';
import type {CampaignCommand} from './campaign-engine';
import type {CrmCommand} from './lead-crm';
import type {ConnectorId, PlanId} from './gemini-product';
import type {OrganizationCommand, OrganizationProfile, PlanTerms} from './organization-engine';
import type {CommandEnvelope, DataError, DataResult, MaxProRepository, PropertyChanges, PropertyCommand, PublishingCommand} from './prototype-repository';
import {FRAPPE_BASE, FrappeError, newIdempotencyKey, rpc, uploadToMethod} from './frappe/client';

const M = 'aqarpro.api';
const post = <T,>(method: string, args: Record<string, unknown> = {}, idempotencyKey?: string) => rpc<T>(`${M}.${method}`, args, {idempotencyKey: idempotencyKey ?? newIdempotencyKey()});
const get = <T,>(method: string, args: Record<string, unknown> = {}) => rpc<T>(`${M}.${method}`, args, {method: 'GET'});

export type OrgCapabilities = {
  canPublishPortals: boolean;
  canStartTrial: boolean;
  canInviteTeam: boolean;
  verificationStatus: string;
  organizationType: string;
};

export type OnboardingChecklist = {
  steps: {id: string; label: string; done: boolean; href: string}[];
  completed: number;
  total: number;
  complete: boolean;
  dismissed: boolean;
  emailVerified: boolean;
  capabilities: OrgCapabilities;
};

export type SessionInfo = {
  authenticated: boolean;
  user: {id: string; fullName: string; email: string; platformAdmin: boolean} | null;
  memberships: {id: string; organizationId: string; organizationName: string; role: string}[];
  defaultOrganizationId?: string | null;
  organization?: {id: string; status: string; verification: string; type: string; country: string; capabilities: OrgCapabilities} | null;
  checklistSummary?: {completed: number; total: number; complete: boolean; dismissed: boolean} | null;
  csrfToken: string | null;
};
export type FeedInfo = {destination: ConnectorId; formats: string[]; urls: Record<string, string> | null; tokenHint: string; rotatedAt: string | null; lastFetchAt: string | null; fetchCount: number; items: number; recentFetches: {at: string; format: string; status: number; items: number; userAgent: string}[]};
export type Entitlements = {plan: PlanId; terms: PlanTerms; usage: {listings: number; portals: number; seats: number; credits: number; campaigns: number}; subscription: {status: string | null; periodStart: string | null; periodEnd: string | null; gateway: string | null}; invoices: unknown[]};
export type ListingCopyProposal = {propertyId: string; propertyRevision: number; provider: string; model: string; proposal: {titleEn: string; titleAr: string; descriptionEn: string; descriptionAr: string}; references: string[]; credits: {used: number; limit: number | null}};
export type InviteInfo = {organizationName: string; email: string; role: string; fullName: string; userExists: boolean; signedInAs: string | null};
export type PublicProperty = {id: string; organizationId: string; reference: string; title_en: string; title_ar: string; description_en: string; description_ar: string; purpose: string; property_type: string; price_qar: number | null; rental_frequency: string | null; area_sqm: number | null; bedrooms: number; bathrooms: number; city: string; district: string; images: string[]; advertiser: {name: string}};

export type KycKind = 'cr' | 'computer_card' | 'trade_license';
export type KycSubmissionArgs = {organization: string; revision: number; business_name: string; cr_number: string; computer_card_number: string; trade_license_number: string; cr_document: string; computer_card_document: string; trade_license_document: string; notes?: string};

export const frappeApi = {
  uploadVerificationDocument: (organization: string, kind: KycKind, file: File) => uploadToMethod<{file_url: string; name: string}>(`${M}.organizations.upload_verification_document`, file, {organization, kind}),
  submitVerification: (args: KycSubmissionArgs) => post<{id: string; organization: OrganizationProfile}>('organizations.submit_verification', args),
  decideVerification: (organization: string, status: 'verified' | 'rejected', note: string) => post<{id: string; organization: OrganizationProfile}>('admin.decide_verification', {organization, status, note}),
  verificationDocumentUrl: (organization: string, kind: KycKind) => `${FRAPPE_BASE}/api/method/${M}.admin.verification_document?${new URLSearchParams({organization, kind})}`,
  session: () => get<SessionInfo>('session.get_session'),
  logout: () => post<{ok: boolean}>('session.logout'),
  selectOrganization: (organization: string) => post('session.select_organization', {organization}),
  bootstrap: (organization?: string | null) => get<DemoState>('workspace.bootstrap', organization ? {organization} : {}),

  launchConfig: () => get<{launchCountry: string | null; policyVersion: string}>('onboarding.get_launch_config'),
  signup: (args: {
    email: string;
    full_name: string;
    password: string;
    organization_name: string;
    organization_type: string;
    country: string;
    organization_name_ar?: string;
    plan_code?: string;
    consents?: Record<string, boolean>;
  }) => post<{ok: boolean; organizationId: string; onboarding?: {nextStep: string}}>('organizations.signup', args),
  onboardingChecklist: (organization: string) => get<OnboardingChecklist>('onboarding.get_checklist', {organization}),
  dismissOnboardingChecklist: () => post<{ok: boolean}>('onboarding.dismiss_checklist'),
  provisionConnectors: (organization: string) => post<{created: string[]}>('connectors.provision_connectors', {organization}),
  testConnector: (organization: string, connector_id: string) => post('connectors.test_connector_for_org', {organization, connector_id}),
  createOrganization: (args: {name: string; organization_type: string; country: string; name_ar?: string}) => post<{id: string}>('organizations.create_organization', args),
  getInvite: (token: string) => get<InviteInfo>('organizations.get_invite', {token}),
  acceptInvite: (token: string, full_name: string, password: string) => post<{ok: boolean; organizationId: string}>('organizations.accept_invite', {token, full_name, password}),
  inviteMember: (organization: string, email: string, role: string, full_name = '') => post<{id: string; inviteUrl: string}>('organizations.invite_member', {organization, email, role, full_name}),
  assistantContact: () => get<{whatsapp: string | null}>('public.get_assistant_contact'),

  createProperty: (organization: string, client_id: string) => post<{id: string}>('property.create', {organization, client_id}),
  reviseProperty: (name: string, expected_revision: number, changes: PropertyChanges, action: string, approved = false) => post<{id: string}>('property.revise', {name, expected_revision, changes, action, approved}),
  attachMedia: (name: string, expected_revision: number, file_url: string, room: string, kind: string, label: string) => post<{id: string}>('property.attach_media', {name, expected_revision, file_url, room, kind, label}),
  generateListingCopy: (property_name: string, expected_revision: number, tone = 'professional') => post<ListingCopyProposal>('ai.generate_listing_copy', {property_name, expected_revision, tone}),

  getPreflight: (name: string, destinations?: ConnectorId[]) =>
    get<Record<string, string[]>>('publishing.get_preflight', destinations?.length ? {name, destinations} : {name}),
  approveAndQueue: (name: string, expected_revision: number, destinations: ConnectorId[], approved: boolean) => post('publishing.approve_and_queue', {name, expected_revision, destinations, approved}),
  retryJob: (job_id: string, expected_revision: number, approved: boolean) => post('publishing.retry', {job_id, expected_revision, approved}),
  cancelJob: (job_id: string) => post('publishing.cancel', {job_id}),
  acknowledgeJob: (job_id: string, accepted: boolean, external_reference: string, note: string) => post('publishing.acknowledge', {job_id, accepted, external_reference, note}),
  prepareConnector: (organization: string, connector_id: ConnectorId, prepared: boolean, acknowledged: boolean) => post('connectors.prepare_connector', {organization, connector_id, prepared, acknowledged}),
  feeds: (organization: string) => get<FeedInfo[]>('feeds.get_feeds', {organization}),
  rotateFeed: (organization: string, destination: ConnectorId) => post<FeedInfo>('feeds.rotate_feed_token', {organization, destination}),

  crm: (organization: string, command: CrmCommand) => post<{leadId?: string}>('crm.command', {organization, command}),
  updateRouting: (organization: string, method: string, fallback_agent: string, active_agents: string[]) => post('crm.update_routing', {organization, method, fallback_agent, active_agents}),
  campaign: (organization: string, command: CampaignCommand & {clientId?: string}) => post<{id: string; leadId?: string}>('campaigns.command', {organization, command}),

  entitlements: (organization: string) => get<Entitlements>('billing.get_entitlements', {organization}),
  applyPlan: (organization: string, plan: PlanId) => post('billing.apply_plan_change', {organization, plan}),

  publicProperties: (organization?: string) => get<PublicProperty[]>('public.list_properties', organization ? {organization} : {}),
  publicProperty: (name: string) => get<PublicProperty>('public.get_property', {name}),
};

/** Map an OrganizationCommand from the existing UI onto the server endpoints. */
export async function organizationCommandToServer(c: OrganizationCommand, orgs: OrganizationProfile[], members: {id: string; revision: number}[]): Promise<{id?: string}> {
  const org = (id: string) => orgs.find(o => o.id === id);
  switch (c.type) {
    case 'select': await frappeApi.selectOrganization(c.organizationId); return {id: c.organizationId};
    case 'persona': throw new FrappeError('forbidden', 'Roles come from your membership. Ask an owner to change your role.', 403);
    case 'create': return frappeApi.createOrganization({name: c.name, organization_type: c.organizationType, country: c.country, name_ar: c.nameAr});
    case 'profile': return post('organizations.update_profile', {organization: c.id, revision: c.revision, name: c.name, name_ar: c.nameAr, organization_type: c.organizationType, country: c.country, business_name: c.businessName, license: c.license});
    case 'branding': return post('organizations.update_branding', {organization: c.id, revision: c.revision, brand: c.brand, domain: c.domain, preview: c.preview});
    case 'settings': return post('organizations.update_settings', {organization: c.id, revision: c.revision, settings: c.settings});
    case 'verification': return post('organizations.submit_verification', {organization: c.id, revision: c.revision});
    case 'invite': {
      const email = c.alias.trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new FrappeError('validation', 'Enter the member’s email address. An invitation link is emailed to them.', 422);
      return frappeApi.inviteMember(c.organizationId, email, c.role);
    }
    case 'member': {
      const m = members.find(x => x.id === c.id);
      return post('organizations.change_member', {member_id: c.id, revision: m?.revision ?? c.revision, role: c.role, status: c.status, available: c.available});
    }
    case 'plan': return post('billing.apply_plan_change', {organization: c.organizationId, plan: c.plan});
    case 'configure-plan': return post('admin.configure_plan', {plan: c.plan, terms: c.terms, reason: 'Updated in MaxPro admin console'});
    case 'organization-status': return post('admin.set_organization_status', {organization: c.id, revision: org(c.id)?.revision ?? c.revision, status: c.status, reason: 'Updated in MaxPro admin console'});
    case 'review': return post('admin.review_property', {property_name: c.propertyId, revision: c.revision, status: c.status, note: c.note});
    case 'operations': return post('admin.set_operations', {maintenance: c.maintenance, review_note_required: c.reviewNoteRequired});
  }
}

const asResult = async <T,>(work: () => Promise<T>): Promise<DataResult<T>> => {
  try {return {data: await work(), error: null};} catch (e) {
    const err = e instanceof FrappeError ? e : new FrappeError('unavailable', String(e), 0);
    const code: DataError['code'] = err.code === 'forbidden' || err.code === 'conflict' || err.code === 'validation' || err.code === 'capacity' ? err.code : err.code === 'unauthenticated' ? 'forbidden' : 'unavailable';
    return {data: null, error: {code, message: err.message}};
  }
};

/** MaxProRepository over Frappe (async, server-authoritative). */
export function frappeRepository(organizationId: string, read: () => DemoState): MaxProRepository {
  return {
    mode: 'frappe',
    snapshot: () => asResult(() => frappeApi.bootstrap(organizationId)),
    organization: (e: CommandEnvelope<OrganizationCommand>) => asResult(() => organizationCommandToServer(e.command, read().organization.organizations, read().organization.members)),
    property: (e: CommandEnvelope<PropertyCommand>) => asResult(async () => {
      const c = e.command;
      if (c.type === 'create') return frappeApi.createProperty(organizationId, `PRP-${crypto.randomUUID()}`);
      return frappeApi.reviseProperty(c.id, e.expectedRevision ?? c.revision, c.changes, c.action, c.approved);
    }),
    publishing: (e: CommandEnvelope<PublishingCommand>) => asResult(async () => {
      const c = e.command;
      if (c.type === 'prepare') {await frappeApi.prepareConnector(organizationId, c.id, c.prepared, c.acknowledged); return {id: c.id};}
      if (c.type === 'simulate') {await frappeApi.approveAndQueue(c.id, c.revision, c.destinations, c.approved); return {id: c.id};}
      if (c.type === 'retry') {await frappeApi.retryJob(c.id, c.revision, c.approved); return {id: c.id};}
      await frappeApi.cancelJob(c.id); return {id: c.id};
    }),
    crm: (e: CommandEnvelope<CrmCommand>) => asResult(() => frappeApi.crm(organizationId, e.command)),
    campaign: (e: CommandEnvelope<CampaignCommand>) => asResult(() => frappeApi.campaign(organizationId, e.command)),
  };
}
