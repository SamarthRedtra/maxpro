/** Agency verification (KYC) gate, mirrored from the server (utils/verification.py): portals and ads wait for
 * AqarPro's approval of the CR, Computer Card and trade license. The local prototype has no review, so it never gates. */
import {isFrappeMode} from './data-mode';
import type {OrganizationProfile} from './organization-engine';

export const agencyVerified=(org:Pick<OrganizationProfile,'verification'>|undefined)=>!isFrappeMode||org?.verification==='verified';
export const verificationHref='/workspace/verification';
