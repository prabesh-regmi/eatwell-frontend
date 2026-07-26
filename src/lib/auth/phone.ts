import {
  getCountryCallingCode,
  isSupportedCountry,
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js";
import type { Country } from "react-phone-number-input";

const FALLBACK_COUNTRY: Country = "US";

/** Map a few high-traffic timezones when locale has no region. */
const TIMEZONE_COUNTRY: Record<string, Country> = {
  "America/New_York": "US",
  "America/Chicago": "US",
  "America/Denver": "US",
  "America/Los_Angeles": "US",
  "America/Toronto": "CA",
  "America/Vancouver": "CA",
  "Europe/London": "GB",
  "Europe/Paris": "FR",
  "Europe/Berlin": "DE",
  "Europe/Madrid": "ES",
  "Europe/Rome": "IT",
  "Europe/Amsterdam": "NL",
  "Asia/Kathmandu": "NP",
  "Asia/Kolkata": "IN",
  "Asia/Dubai": "AE",
  "Asia/Singapore": "SG",
  "Asia/Tokyo": "JP",
  "Australia/Sydney": "AU",
  "Pacific/Auckland": "NZ",
};

function asCountry(code: string | null | undefined): Country | undefined {
  if (!code) return undefined;
  const upper = code.toUpperCase();
  if (isSupportedCountry(upper)) return upper as Country;
  return undefined;
}

/** Country from browser language tag (e.g. en-US → US). */
export function countryFromLocale(): Country | undefined {
  if (typeof navigator === "undefined") return undefined;
  const tags = [navigator.language, ...(navigator.languages ?? [])];
  for (const tag of tags) {
    const region = tag.split("-")[1];
    const country = asCountry(region);
    if (country) return country;
  }
  return undefined;
}

/** Country from IANA timezone when locale has no region. */
export function countryFromTimezone(): Country | undefined {
  if (typeof Intl === "undefined") return undefined;
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!tz) return undefined;
    if (TIMEZONE_COUNTRY[tz]) return TIMEZONE_COUNTRY[tz];
    // Continent/City heuristics for common patterns
    if (tz.startsWith("America/")) return "US";
    if (tz.startsWith("Europe/London")) return "GB";
    if (tz.startsWith("Asia/Kathmandu")) return "NP";
  } catch {
    /* ignore */
  }
  return undefined;
}

/**
 * Detect likely country for a new phone field.
 * Order: IP geolocation → locale → timezone → US.
 */
export async function detectDefaultPhoneCountry(): Promise<Country> {
  try {
    const res = await fetch("https://get.geojs.io/v1/ip/country.json", {
      signal: AbortSignal.timeout(2500),
    });
    if (res.ok) {
      const data = (await res.json()) as { country?: string };
      const fromIp = asCountry(data.country);
      if (fromIp) return fromIp;
    }
  } catch {
    /* offline / blocked — fall through */
  }
  return countryFromLocale() ?? countryFromTimezone() ?? FALLBACK_COUNTRY;
}

/** Sync best-effort country before IP lookup resolves. */
export function syncDefaultPhoneCountry(): Country {
  return countryFromLocale() ?? countryFromTimezone() ?? FALLBACK_COUNTRY;
}

/**
 * Normalize stored phone values (legacy ##-###-#### or E.164) for the input.
 * Returns E.164 when parseable, otherwise the original string.
 */
export function normalizePhoneForInput(
  phone: string | null | undefined,
  defaultCountry: Country = FALLBACK_COUNTRY,
): string {
  if (!phone?.trim()) return "";
  const trimmed = phone.trim();
  const parsed = parsePhoneNumberFromString(trimmed, defaultCountry as CountryCode);
  if (parsed) return parsed.format("E.164");
  // Digits-only legacy values
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length >= 7) {
    const withCountry = parsePhoneNumberFromString(digits, defaultCountry as CountryCode);
    if (withCountry) return withCountry.format("E.164");
  }
  return trimmed;
}

/** Calling code label helper (e.g. +1). */
export function callingCodeLabel(country: Country): string {
  try {
    return `+${getCountryCallingCode(country as CountryCode)}`;
  } catch {
    return "";
  }
}
