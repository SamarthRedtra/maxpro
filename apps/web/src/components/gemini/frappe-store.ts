/** Server-backed wrapper for the workspace store (NEXT_PUBLIC_MAXPRO_DATA_MODE=frappe).
 *
 * The existing synchronous DemoContext API is preserved so every screen keeps working:
 * 1. commands whose local rules match production run through the local engine first, giving
 *    immediate validation errors and an optimistic update;
 * 2. the authoritative Frappe command is sent (membership/RBAC/revision/quota checks + audit);
 * 3. the workspace is re-hydrated from `aqarpro.api.workspace.bootstrap`, so server ids, statuses,
 *    approvals and quotas always win. Failures roll back by re-hydrating and show a notice.
 */
import type {CampaignCommand} from '@/lib/campaign-engine';
import type {CrmCommand} from '@/lib/lead-crm';
import type {CanonicalDraft, ConnectorId} from '@/lib/gemini-product';
import type {OrganizationCommand} from '@/lib/organization-engine';
import {activeOrganizationId} from '@/lib/organization-engine';
import type {PropertyChanges} from '@/lib/prototype-repository';
import {FrappeError, refreshCsrf} from '@/lib/frappe/client';
import {frappeApi, frappeRepository, organizationCommandToServer} from '@/lib/frappe-repository';
import type {DemoState} from './demo-provider';

type Snapshot = {state: DemoState; hydrated: boolean; storageWarning: string; saving?: boolean};
type LocalApi = {
  organizationCommand: (c: OrganizationCommand, syncPool?: boolean) => {error: string | null; id?: string};
  campaignCommand: (c: CampaignCommand) => {error: string | null; id?: string; leadId?: string};
  crmCommand: (c: CrmCommand) => {error: string | null; leadId?: string};
  update: (fn: (s: DemoState) => DemoState) => void;
  reset: () => void;
  createProperty: (initial?: Partial<CanonicalDraft>) => string;
  saveProperty: (id: string, revision: number, changes: PropertyChanges, action: string, approved?: boolean) => boolean;
  prepareConnector: (id: ConnectorId, prepared: boolean, acknowledged: boolean) => string | null;
  simulatePublishing: (id: string, revision: number, selected: ConnectorId[], approved: boolean, context: string) => string | null;
  retryJob: (id: string, revision: number, approved: boolean, context: string) => string | null;
  cancelJob: (id: string) => string | null;
};

const SERVER_ONLY_ORG = new Set<OrganizationCommand['type']>(['select', 'create', 'invite', 'branding', 'configure-plan', 'organization-status', 'operations', 'verification']);

export function messageOf(e: unknown): string {
  if (e instanceof FrappeError) {
    if (e.code === 'rate-limited') return `${e.message}${e.retryAfterSeconds ? ` Retry in ${e.retryAfterSeconds}s.` : ''}`;
    return e.message;
  }
  return e instanceof Error ? e.message : String(e);
}

function signInRedirect() {
  if (typeof window === 'undefined') return;
  const locale = window.location.pathname.split('/')[1] === 'ar' ? 'ar' : 'en';
  const next = encodeURIComponent(window.location.pathname + window.location.search);
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload resets store/session after auth change
  window.location.href = `/${locale}/sign-in?next=${next}`;
}

export function withServer<T extends LocalApi>(local: T, access: {get: () => Snapshot; set: (s: Snapshot) => void}) {
  let organizationId: string | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let generation = 0;
  const notice = (storageWarning: string) => access.set({...access.get(), storageWarning});

  const load = async (organization?: string | null) => {
    const mine = ++generation;
    try {
      await refreshCsrf();
      const state = await frappeApi.bootstrap(organization ?? organizationId);
      if (mine !== generation) return;
      organizationId = state.organization.activeOrganizationId ?? null;
      access.set({state, hydrated: true, storageWarning: access.get().storageWarning});
    } catch (e) {
      if (e instanceof FrappeError && e.code === 'unauthenticated') return signInRedirect();
      access.set({...access.get(), hydrated: true, storageWarning: messageOf(e)});
    }
  };
  const refresh = (organization?: string | null) => {
    clearTimeout(timer);
    // Remembered, because the refresh after the last write would otherwise load the previous organization again.
    if (organization) organizationId = organization;
    timer = setTimeout(() => void load(), 120);
  };
  // One write at a time: an edit must not reach the server before the property it belongs to. The workspace is read
  // again after the last one, so an older answer never replaces what was just typed.
  let writes: Promise<unknown> = Promise.resolve();
  let waiting = 0;
  const run = (work: () => Promise<unknown>, after?: (result: unknown) => void) => {
    if (!waiting++) access.set({...access.get(), saving: true});
    clearTimeout(timer);
    generation++;
    writes = writes
      .then(work)
      .then(result => {
        if (access.get().storageWarning) notice('');
        after?.(result);
      })
      .catch(e => {
        if (e instanceof FrappeError && e.code === 'unauthenticated') return signInRedirect();
        notice(messageOf(e));
      })
      .then(() => {
        if (--waiting) return;
        access.set({...access.get(), saving: false});
        refresh();
      });
  };
  const org = () => organizationId ?? activeOrganizationId(access.get().state.organization);

  const api = {
    ...local,
    load,
    organizationCommand: (c: OrganizationCommand) => {
      if (c.type === 'persona') return {error: 'Roles come from your membership. Ask an organization owner to change your role.'};
      if (!SERVER_ONLY_ORG.has(c.type)) {
        const r = local.organizationCommand(c);
        if (r.error) return r;
      }
      const {organizations, members} = access.get().state.organization;
      run(() => organizationCommandToServer(c, organizations, members), result => {
        const id = (result as {id?: string} | undefined)?.id;
        if (c.type === 'select') refresh(c.organizationId);
        else if (c.type === 'create' && id) {void frappeApi.selectOrganization(id).then(() => refresh(id));}
        else if (c.type === 'invite') {
          const url = (result as {inviteUrl?: string} | undefined)?.inviteUrl;
          if (url) notice(`Invitation sent to ${c.alias}. You can also give them this link yourself: ${url}`);
        }
      });
      return {error: null, id: c.type === 'select' ? c.organizationId : undefined};
    },
    crmCommand: (c: CrmCommand) => {
      if (c.type !== 'intake') {
        const r = local.crmCommand(c);
        if (r.error) return r;
      } else if (!c.acknowledged) return {error: 'Confirm consent and source before recording the enquiry.'};
      run(() => frappeApi.crm(org(), c));
      return {error: null, leadId: 'leadId' in c ? c.leadId : undefined};
    },
    campaignCommand: (c: CampaignCommand) => {
      const r = local.campaignCommand(c);
      if (r.error) return r;
      const creates = c.type === 'create' || (c.type === 'transition' && c.action === 'duplicate');
      run(() => frappeApi.campaign(org(), creates && r.id ? {...c, clientId: r.id} : c));
      return r;
    },
    createProperty: (initial?: Partial<CanonicalDraft>) => {
      const id = local.createProperty(initial);
      const facts = access.get().state.properties[id]?.facts;
      if (id) run(() => frappeApi.createProperty(org(), id, facts));
      return id;
    },
    saveProperty: (id: string, revision: number, changes: PropertyChanges, action: string, approved = false) => {
      const ok = local.saveProperty(id, revision, changes, action, approved);
      if (ok) run(() => frappeApi.reviseProperty(id, revision, changes, action, approved));
      return ok;
    },
    prepareConnector: (id: ConnectorId, prepared: boolean, acknowledged: boolean) => {
      const error = local.prepareConnector(id, prepared, acknowledged);
      if (!error) run(() => frappeApi.prepareConnector(org(), id, prepared, acknowledged));
      return error;
    },
    simulatePublishing: (id: string, revision: number, selected: ConnectorId[], approved: boolean, context: string) => {
      const error = local.simulatePublishing(id, revision, selected, approved, context);
      if (!error) run(() => frappeApi.approveAndQueue(id, revision, selected, approved));
      return error;
    },
    retryJob: (id: string, revision: number, approved: boolean, context: string) => {
      const error = local.retryJob(id, revision, approved, context);
      if (!error) run(() => frappeApi.retryJob(id, revision, approved));
      return error;
    },
    cancelJob: (id: string) => {
      const error = local.cancelJob(id);
      if (!error) run(() => frappeApi.cancelJob(id));
      return error;
    },
    update: (fn: (s: DemoState) => DemoState) => {
      const before = access.get().state;
      const next = fn(before);
      if (next.plan !== before.plan) {
        run(() => frappeApi.applyPlan(org(), next.plan));
        return;
      }
      if (next.assignMethod !== before.assignMethod || next.fallbackAgent !== before.fallbackAgent || next.activeAgents !== before.activeAgents) {
        local.update(() => next);
        run(() => frappeApi.updateRouting(org(), next.assignMethod, next.fallbackAgent, next.activeAgents));
      }
    },
    dismissNotice: () => notice(''),
    reset: () => notice('Reset is not available for live organization data.'),
  };
  return {...api, repository: frappeRepository(org(), () => access.get().state)};
}
