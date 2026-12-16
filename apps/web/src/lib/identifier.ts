/** The sign-in field takes a mobile number or an email address. Numbers without a country code are Qatari. */
import {AsYouType, parsePhoneNumberFromString} from 'libphonenumber-js/min';

const ARABIC_DIGITS = /[٠-٩۰-۹]/g;
export const westernDigits = (value: string) => value.replace(ARABIC_DIGITS, d => String('٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹'.indexOf(d) % 10));

export const looksLikeMobile = (value: string) => /^[+\d\s()-]*\d[+\d\s()-]*$/.test(value.trim());

export function formatIdentifier(value: string): string {
  const text = westernDigits(value);
  return looksLikeMobile(text) ? new AsYouType('QA').input(text) : text;
}

/** The value to send, or null while it can't be right yet. */
export function readIdentifier(value: string): string | null {
  const text = westernDigits(value).trim();
  if (looksLikeMobile(text)) {
    const phone = parsePhoneNumberFromString(text, 'QA');
    return phone?.isValid() ? phone.number : null;
  }
  return /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(text) ? text.toLowerCase() : null;
}

export const displayMobile = (value: string) => parsePhoneNumberFromString(value)?.formatInternational() ?? value;
