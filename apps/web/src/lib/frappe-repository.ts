/** Frappe adapter (NEXT_PUBLIC_MAXPRO_DATA_MODE=frappe). Every call is authorized server-side by
 * aqarpro.utils.command.org_command (membership, role matrix, revision, quotas, audit). */
import type {DemoState} from '@/components/gemini/demo-provider';
import type {CampaignCommand} from './campaign-engine';
import type {CrmCommand} from './lead-crm';
import type {CanonicalDraft, ConnectorId, PlanId} from './gemini-product';
import type {OrganizationCommand, OrganizationProfile, PlanTerms} from './organization-engine';
import type {CommandEnvelope, DataError, DataResult, MaxProRepository, PropertyChanges, PropertyCommand, PublishingCommand} from './prototype-repository';
import type {Project, ProjectFacts, ProjectRow, UnitFacts, UnitStatus} from './projects';
import {propertyReference} from './property-storage';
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
  user: {id: string; fullName: string; email: string | null; mobile: string | null; emailVerified: boolean; mobileNeeded: boolean; twoFactor: boolean; platformAdmin: boolean} | null;
  memberships: {id: string; organizationId: string; organizationName: string; role: string}[];
  defaultOrganizationId?: string | null;
  organization?: {id: string; status: string; verification: string; type: string; country: string; capabilities: OrgCapabilities} | null;
  checklistSummary?: {completed: number; total: number; complete: boolean; dismissed: boolean} | null;
  csrfToken: string | null;
};
export type FeedInfo = {destination: ConnectorId; formats: string[]; urls: Record<string, string> | null; tokenHint: string; rotatedAt: string | null; lastFetchAt: string | null; fetchCount: number; items: number; recentFetches: {at: string; format: string; status: number; items: number; userAgent: string}[]};
/** The company's shared AI credit pool for this week (renews on Sunday); members only for owners. */
export type AiUsage = {used: number; limit: number | null; left: number | null; warning: 0 | 75 | 90 | 100; weekStart: string; renewsOn: string; members?: {name: string; credits: number}[]};
export type BillingCycle = 'Monthly' | 'Annual';
export type Entitlements = {plan: PlanId; planName: string; terms: PlanTerms; usage: {listings: number; portals: number; seats: number; credits: number; campaigns: number}; ai: AiUsage; assistant: {used: number; limit: number | null}; subscription: {status: string | null; periodStart: string | null; periodEnd: string | null; gateway: string | null; billingCycle: BillingCycle}; invoices: unknown[]};
export type ListingCopyProposal = {propertyId: string; propertyRevision: number; provider: string; model: string; proposal: {titleEn: string; titleAr: string; descriptionEn: string; descriptionAr: string}; references: string[]; credits: AiUsage};
export type InviteInfo = {organizationName: string; email: string; role: string; fullName: string; userExists: boolean; signedInAs: string | null};
export type PublicProperty = {id: string; organizationId: string; reference: string; title_en: string; title_ar: string; description_en: string; description_ar: string; purpose: string; property_type: string; price_qar: number | null; rental_frequency: string | null; area_sqm: number | null; bedrooms: number; bathrooms: number; city: string; district: string; images: string[]; furnishing?: string | null; amenities?: string[] | null; latitude?: string | null; longitude?: string | null; permit?: string | null; floor_plans?: string[] | null; /** When the home first went out on AqarPro (ISO). */ listed_at?: string | null; /** Portals that have the home; `live` when the portal confirmed it. An older server does not send this. */ portals?: {id: string; live: boolean}[] | null; advertiser: {name: string; license?: string; verified?: boolean; whatsapp?: string | null}};
export type ReportReason = 'details' | 'unavailable' | 'photos' | 'fraud' | 'other';

export type AccountType = 'seeker' | 'landlord' | 'agency' | 'broker' | 'developer' | 'property-manager';
export type AuthOptions = {mobile: boolean; providers: ('google' | 'apple')[]; whatsapp: string | null; support: string | null; testCode: string | null};
export type CodeSent = {channel: 'email' | 'mobile'; identifier: string; masked: string; expiresIn: number; resendIn: number};
export type TwoFactorSetup = {secret: string; uri: string; qr: string};
export type AuthStep =
  | {status: 'signed-in'; home: string; isNew?: boolean; organizationId?: string | null; recoveryCodes?: string[]}
  | {status: 'second-step'; ticket: string}
  | ({status: 'enrol-second-step'; ticket: string} & TwoFactorSetup)
  | {status: 'new'; ticket: string; email: string | null; mobile: string | null; fullName: string; invites: {organizationName: string; role: string}[]};
export type SavedItem = {id: string; kind: 'favourite' | 'search'; reference: string; title: string; details: unknown; alert: boolean};
export type Account = {
  fullName: string; locale: 'en' | 'ar'; email: string | null; emailVerified: boolean; mobile: string | null; hasPassword: boolean; canSetPassword: boolean; twoFactor: boolean;
  providers: ('google' | 'apple')[]; choices: {marketing: boolean; whatsapp_contact: boolean}; advertiser: boolean; organization: string | null; canBecomeDeveloper?: boolean;
  enquiries: {id: string; at: string; agency: string; propertyId: string | null; title: string | null; source: string | null}[]; saved: SavedItem[];
};

export type KycKind = 'cr' | 'computer_card' | 'trade_license' | 'id' | 'ownership';
export type KycSubmissionArgs = {organization: string; revision: number; business_name?: string; name_ar?: string; cr_number?: string; computer_card_number?: string; trade_license_number?: string; id_number?: string; signatory_name?: string; cr_document?: string; computer_card_document?: string; trade_license_document?: string; id_document?: string; ownership_document?: string; notes?: string};

export type AssistantPage = {property?: string; enquiry?: string; home?: string};
export type ListingTexts = {titleEn?: string; titleAr?: string; descriptionEn?: string; descriptionAr?: string};
type CardTitle = {id: string; title: string; titleAr: string};
type CardFacts = {propertyType: string; purpose: string; price: number; frequency: 'month' | 'year'; beds: number; place: {en: string; ar: string}; image: string | null};
export type AssistantCard =
  | ({kind: 'property'; state: 'draft' | 'reviewed' | 'archived' | 'published'; missing: number} & CardTitle & CardFacts)
  | ({kind: 'home'; reference?: string} & CardTitle & CardFacts)
  | ({kind: 'enquiry'; name: string; source: string; stage: string; waiting: boolean; assigned: boolean; at: string} & CardTitle);
export type AssistantAnswer = {
  text: string; ai: boolean; cards: AssistantCard[]; pages: string[]; changed: boolean;
  proposal: {propertyId: string; revision: number; texts: ListingTexts} | null;
  reply: {enquiryId: string; name: string; text: string} | null;
};

export const frappeApi = {
  uploadVerificationDocument: (organization: string, kind: KycKind, file: File) => uploadToMethod<{file_url: string; name: string}>(`${M}.organizations.upload_verification_document`, file, {organization, kind}),
  submitVerification: (args: KycSubmissionArgs) => post<{id: string; organization: OrganizationProfile}>('organizations.submit_verification', args),
  decideVerification: (organization: string, status: 'verified' | 'rejected' | 'info-requested', note: string) => post<{id: string; organization: OrganizationProfile}>('admin.decide_verification', {organization, status, note}),
  verificationDocumentUrl: (organization: string, kind: KycKind) => `${FRAPPE_BASE}/api/method/${M}.admin.verification_document?${new URLSearchParams({organization, kind})}`,
  session: () => get<SessionInfo>('session.get_session'),
  logout: () => post<{ok: boolean}>('session.logout'),
  selectOrganization: (organization: string) => post('session.select_organization', {organization}),
  bootstrap: (organization?: string | null) => get<DemoState>('workspace.bootstrap', organization ? {organization} : {}),

  authOptions: () => get<AuthOptions>('auth.options'),
  authStart: (identifier: string) => post<CodeSent>('auth.start', {identifier}),
  authVerify: (identifier: string, code: string) => post<AuthStep>('auth.verify', {identifier, code}),
  authPassword: (identifier: string, password: string) => post<AuthStep>('auth.password_login', {identifier, password}),
  authSecondStep: (ticket: string, code: string) => post<AuthStep>('auth.second_step', {ticket, code}),
  authResume: (ticket: string) => post<AuthStep>('auth.resume', {ticket}),
  authComplete: (args: {ticket: string; full_name: string; account_type: AccountType; organization_name?: string; consents: Record<string, boolean>; locale: string; source_page: string}) => post<AuthStep>('auth.complete', args),
  becomeAdvertiser: (args: {account_type: AccountType; organization_name?: string; source_page: string}) => post<{organizationId: string; home: string}>('auth.become_advertiser', args),
  socialUrl: (provider: string, next: string, locale: string, joiningAs = '') => `${FRAPPE_BASE}/api/method/${M}.social.begin?${new URLSearchParams({provider, next, locale, joining_as: joiningAs})}`,

  account: () => get<Account>('account.get_account'),
  updateAccount: (full_name: string, locale: string) => post<{ok: boolean}>('account.update_account', {full_name, locale}),
  setChoice: (purpose: 'marketing' | 'whatsapp_contact', granted: boolean, source_page: string) => post<{granted: boolean}>('account.set_choice', {purpose, granted, source_page}),
  addContact: (identifier: string) => post<CodeSent>('account.add_contact', {identifier}),
  confirmContact: (identifier: string, code: string) => post<{ok: boolean}>('account.confirm_contact', {identifier, code}),
  setPassword: (password: string, current_password: string) => post<{ok: boolean}>('account.set_password', {password, current_password}),
  signOutOtherDevices: () => post<{ok: boolean}>('account.sign_out_other_devices'),
  beginTwoFactor: () => post<TwoFactorSetup>('account.begin_two_factor'),
  confirmTwoFactor: (code: string) => post<{recoveryCodes: string[]}>('account.confirm_two_factor', {code}),
  turnOffTwoFactor: (code: string) => post<{ok: boolean}>('account.turn_off_two_factor', {code}),
  savedItems: () => get<SavedItem[]>('account.list_saved'),
  saveItem: (kind: SavedItem['kind'], reference: string, title: string) => post<{id: string}>('account.save_item', {kind, reference, title}),
  removeItem: (kind: SavedItem['kind'], reference: string) => post<{ok: boolean}>('account.remove_item', {kind, reference}),

  onboardingChecklist: (organization: string) => get<OnboardingChecklist>('onboarding.get_checklist', {organization}),
  acceptTerms: (organization: string, source_page: string) => post<OnboardingChecklist>('onboarding.accept_terms', {organization, source_page}),
  reportListing: (name: string, reason: ReportReason, details: string) => post<{ok: boolean}>('public.report_property', {name, reason, details}),
  dismissOnboardingChecklist: () => post<{ok: boolean}>('onboarding.dismiss_checklist'),
  provisionConnectors: (organization: string) => post<{created: string[]}>('connectors.provision_connectors', {organization}),
  testConnector: (organization: string, connector_id: string) => post('connectors.test_connector_for_org', {organization, connector_id}),
  becomeDeveloper: (organization: string, revision: number) => post<{id: string}>('organizations.become_developer', {organization, revision}),
  createOrganization: (args: {name: string; organization_type: string; country: string; name_ar?: string}) => post<{id: string}>('organizations.create_organization', args),
  getInvite: (token: string) => get<InviteInfo>('organizations.get_invite', {token}),
  acceptInvite: (args: {token: string; full_name: string; password: string; consents?: Record<string, boolean>; locale: string}) => post<{ok: boolean; organizationId: string}>('organizations.accept_invite', args),
  inviteMember: (organization: string, email: string, role: string, full_name = '') => post<{id: string; inviteUrl: string}>('organizations.invite_member', {organization, email, role, full_name}),
  assistantStatus: () => get<{connected: boolean}>('assistant.status'),
  // No idempotency key: one question may save several things, each with its own checks.
  askAssistant: (organization: string, messages: {role: string; content: string}[], page: AssistantPage, task: string | undefined, locale: string, signal?: AbortSignal) =>
    rpc<AssistantAnswer>(`${M}.assistant.ask`, {organization, messages, page, task, locale}, {signal}),
  askPublicAssistant: (messages: {role: string; content: string}[], page: AssistantPage, task: string | undefined, locale: string, signal?: AbortSignal) =>
    rpc<AssistantAnswer>(`${M}.assistant.ask_public`, {messages, page, task, locale}, {signal}),
  assistantContact: () => get<{whatsapp: string | null}>('public.get_assistant_contact'),

  createProperty: (organization: string, client_id: string, facts?: CanonicalDraft) => post<{id: string}>('property.create', {organization, client_id, facts}),
  reviseProperty: (name: string, expected_revision: number, changes: PropertyChanges, action: string, approved = false) => post<{id: string}>('property.revise', {name, expected_revision, changes, action, approved}),
  attachMedia: (name: string, expected_revision: number, file_url: string, room: string, kind: string, label: string) => post<{id: string}>('property.attach_media', {name, expected_revision, file_url, room, kind, label}),
  // Only the texts are sent; the server keeps every other fact.
  acceptTexts: (name: string, expected_revision: number, texts: ListingTexts) => post<{id: string}>('property.revise', {name, expected_revision, changes: {facts: texts}, action: 'AqarPro AI text accepted'}),
  generateListingCopy: (property_name: string, expected_revision: number, tone = 'professional') => post<ListingCopyProposal>('ai.generate_listing_copy', {property_name, expected_revision, tone}),

  projects: (organization: string) => get<ProjectRow[]>('project.list_projects', {organization}),
  project: (name: string) => get<Project>('project.get_project', {name}),
  createProject: (organization: string, facts: Partial<ProjectFacts>) => post<Project>('project.create', {organization, facts}),
  updateProject: (name: string, expected_revision: number, facts: Partial<ProjectFacts>) => post<Project>('project.update', {name, expected_revision, facts}),
  publishProject: (name: string, expected_revision: number) => post<Project>('project.publish', {name, expected_revision}),
  unpublishProject: (name: string) => post<Project>('project.unpublish', {name}),
  uploadProjectFile: (name: string, kind: 'photo' | 'brochure', file: File) => uploadToMethod<Project>(`${M}.project.upload_file`, file, {name, kind}),
  arrangeProjectPhotos: (name: string, expected_revision: number, photos: string[]) => post<Project>('project.arrange_photos', {name, expected_revision, photos}),
  removeProjectBrochure: (name: string, expected_revision: number) => post<Project>('project.remove_brochure', {name, expected_revision}),
  // Numbers go as typed: the server reads "1,950,000" and Arabic digits.
  saveUnit: (name: string, unit: Record<keyof UnitFacts, string>, unit_id?: string) => post<Project>('project.save_unit', {name, unit, unit_id}),
  setUnitStatus: (unit: string, status: UnitStatus) => post<Project>('project.set_unit_status', {unit, status}),
  removeUnit: (unit: string) => post<Project>('project.remove_unit', {unit}),
  importUnits: (name: string, file: File) => uploadToMethod<{added: number; updated: number; project: Project}>(`${M}.project.import_units`, file, {name}),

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
  applyPlan: (organization: string, plan: PlanId, billing_cycle: BillingCycle = 'Monthly') => post('billing.apply_plan_change', {organization, plan, billing_cycle}),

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
    case 'plan': return post('billing.apply_plan_change', {organization: c.organizationId, plan: c.plan, billing_cycle: c.billingCycle ?? 'Monthly'});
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
      if (c.type === 'create') return frappeApi.createProperty(organizationId, propertyReference());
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
