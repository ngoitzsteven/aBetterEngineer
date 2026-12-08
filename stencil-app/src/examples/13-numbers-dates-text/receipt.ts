// Example for lesson 13: Numbers, dates and text
// A shop receipt, which hits all three: money, time and international text.

// 1. MONEY: FLOATING POINT CANNOT STORE MOST DECIMALS EXACTLY
// 0.1 + 0.2 === 0.30000000000000004, because 0.1 is a repeating fraction in binary.
export const floatTotal = [0.1, 0.2].reduce((a, b) => a + b, 0); // 0.30000000000000004

// Fix: keep money as whole cents (integers are exact up to Number.MAX_SAFE_INTEGER).
export interface LineItem {
  name: string;
  priceCents: number; // 199 means $1.99
  qty: number;
}

export const totalCents = (items: LineItem[]): number => items.reduce((sum, i) => sum + i.priceCents * i.qty, 0);

// Convert to a display string only at the very end. Intl handles symbols, separators and decimals.
export const formatMoney = (cents: number, currency = 'USD', locale = 'en-US'): string =>
  new Intl.NumberFormat(locale, { style: 'currency', currency }).format(cents / 100);
// formatMoney(123450) -> '$1,234.50'; formatMoney(123450, 'EUR', 'de-DE') -> '1.234,50 €'

// Converting user input like "0.29" to cents: round, because 0.29 * 100 is 28.999999999999996.
export const toCents = (amount: number): number => Math.round(amount * 100);

// Numbers bigger than 2^53 lose precision. BigInt (123n) is exact at any size, but cannot mix with numbers.

// 2. DATES: A Date IS A MOMENT, NOT A DAY
// Store moments as ISO 8601 strings in UTC, e.g. '2026-03-08T09:30:00Z' (Z = UTC).
export const paidAt = '2026-03-08T09:30:00Z';

// Display a moment in the viewer's time zone. The same moment is a different clock time per zone.
export const showMoment = (iso: string, timeZone: string): string =>
  new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone }).format(new Date(iso));
// showMoment(paidAt, 'America/New_York') -> 'Mar 8, 2026, 5:30 AM'  (DST started that night)
// showMoment(paidAt, 'Asia/Tokyo')       -> 'Mar 8, 2026, 6:30 PM'

// A birthday or due date is a CALENDAR DAY with no time zone. new Date('2026-03-08') is midnight UTC,
// which is March 7 in the Americas. Keep it as a 'YYYY-MM-DD' string, and if you must format it with
// Date, format it in UTC so the day never moves.
export const showDay = (day: string): string =>
  new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(day));
// showDay('2026-03-08') -> 'March 8, 2026' everywhere

// 3. TEXT: LENGTH IS NOT "NUMBER OF CHARACTERS"
// JavaScript strings are UTF-16. Many emoji take 2 code units, and some are several emoji joined.
export const family = '👨‍👩‍👧';
// family.length === 8, but a person sees 1 character.

// Intl.Segmenter splits into graphemes: what a person sees as one character.
export const graphemes = (text: string): string[] =>
  Array.from(new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(text), s => s.segment);
// graphemes('Hi 👨‍👩‍👧').length === 4

// The same letter can be stored two ways: 'é' (one code point) or 'e' + accent (two).
// normalize('NFC') makes them equal before comparing or counting.
export const sameText = (a: string, b: string): boolean => a.normalize('NFC') === b.normalize('NFC');

// 4. SORTING TEXT
// The default sort compares code units: uppercase before lowercase, accented letters last.
export const names = ['émile', 'Zoë', 'adam', 'Bea'];
// [...names].sort() -> ['Bea', 'Zoë', 'adam', 'émile']

// localeCompare (or Intl.Collator for big lists) sorts the way people read.
export const sortNames = (list: string[]): string[] => [...list].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }));
// sortNames(names) -> ['adam', 'Bea', 'émile', 'Zoë']

// numeric: true sorts 'Item 2' before 'Item 10'.
export const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
