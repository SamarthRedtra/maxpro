/** 0025 agency feedback: Arabic optional, readiness, WhatsApp share text, ad blockers and verification. Pure functions. */
import {test,expect} from './fixtures';
import {demoOrganizationId,seedProperties,type CanonicalProperty} from '../../src/lib/canonical-property';
import {readinessItems,canMarkReady} from '../../src/lib/readiness';
import {hasPublicPage,shareMessage,whatsappShareUrl} from '../../src/lib/share-message';
import {blankCampaignInput,blockerFix,campaignBlockers,VERIFICATION_BLOCKER} from '../../src/lib/campaign-engine';
import {agencyVerified} from '../../src/lib/verification';
import {workspaceOrganization} from '../../src/lib/organization-engine';
import {createDemoStore} from '../../src/components/gemini/demo-provider';

const englishOnly=():CanonicalProperty=>{const p=seedProperties()['AQ-10233'];return {...p,facts:{...p.facts,titleAr:'',descriptionAr:''}};};

test('readiness: English copy is enough, Arabic is only recommended, verification links to KYC',()=>{
 const p=englishOnly();const items=readinessItems(p,false);
 const required=items.filter(i=>i.level==='required');
 expect(required.find(i=>i.key==='titleEn')?.done).toBe(true);
 expect(required.some(i=>i.key==='arabic')).toBe(false);
 expect(items.find(i=>i.key==='arabic')?.level).toBe('recommended');
 expect(items.find(i=>i.key==='verification')).toMatchObject({done:false,fix:{href:'/workspace/verification'}});
 expect(readinessItems(p,true).find(i=>i.key==='verification')?.done).toBe(true);
 expect(canMarkReady(p)).toBe(true);
 expect(canMarkReady({...p,facts:{...p.facts,descriptionEn:' '}})).toBe(false);
});

test('share message: English fallback, optional link, WhatsApp URL encoding',()=>{
 const p=englishOnly();
 const en=shareMessage(p,'en');
 expect(en.startsWith(`*${p.facts.titleEn}*`)).toBe(true);
 expect(en).toContain(p.facts.descriptionEn.slice(0,20));
 expect(shareMessage(p,'ar')).toContain(p.facts.titleEn);  // no Arabic copy: the English is sent
 expect(shareMessage(p,'en','https://example.test/en/properties/AQ-10233').endsWith('https://example.test/en/properties/AQ-10233')).toBe(true);
 const long=shareMessage({...p,facts:{...p.facts,descriptionEn:'word '.repeat(400)}},'en');
 expect(long.length).toBeLessThan(1200);expect(long).toContain('…');
 expect(whatsappShareUrl('A & B\nC')).toBe('https://wa.me/?text=A%20%26%20B%0AC');
 expect(hasPublicPage({...p,publications:[]})).toBe(false);
 expect(hasPublicPage({...p,publications:[{jobId:'J',destination:'property-finder',propertyRevision:1,externalReference:null,serverStatus:'in-feed'}]})).toBe(true);
 expect(hasPublicPage({...p,publications:[{jobId:'J',destination:'property-finder',propertyRevision:1,externalReference:null,serverStatus:'blocked'}]})).toBe(false);
});

test('ad blockers: English-only copy passes, each blocker has a fix, unverified agencies are told to verify',()=>{
 const store=createDemoStore();
 const input={...blankCampaignInput('AQ-10233'),headlineEn:'Marina home',copyEn:'Bright family home.',headlineAr:'',copyAr:''};
 const created=store.campaignCommand({type:'create',input,organizationId:demoOrganizationId,role:'editor'});expect(created.error).toBeFalsy();
 const state=store.getSnapshot().state;const c=state.campaigns.find(x=>x.id===created.id)!;
 expect(campaignBlockers(state,c)).not.toContain('Write the ad headline and text (English; Arabic is optional).');
 expect(campaignBlockers(state,{...c,input:{...c.input,headlineEn:''}})).toContain('Write the ad headline and text (English; Arabic is optional).');
 expect(blockerFix(VERIFICATION_BLOCKER,'AQ-1')).toBe('/workspace/verification');
 expect(blockerFix('Mark the property ready to publish first.','AQ-1')).toBe('/workspace/inventory/AQ-1/edit?step=3');
 expect(blockerFix('Meta ads need the Pro or Agency plan.','AQ-1')).toBe('/workspace/billing');
 expect(blockerFix('Media budget must be greater than zero.','AQ-1')).toBeNull();
 const org=workspaceOrganization(state.organization);
 expect(agencyVerified({...org,verification:'submitted-demo'})).toBe(true);  // local demo mode never gates
});
