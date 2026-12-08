// Example for lesson 21: Error handling and defensive code
// Taking a payment: user input, a third-party API, and a config file. Each fails differently.

// 1. CUSTOM ERROR CLASSES carry the details callers need to react.
export class PaymentError extends Error {
  constructor(
    message: string,
    public readonly code: 'card_declined' | 'insufficient_funds' | 'provider_down',
    options?: { cause?: unknown }, // standard since ES2022: keeps the underlying error
  ) {
    super(message, options);
    this.name = 'PaymentError'; // shows in logs and stack traces instead of plain "Error"
  }
}

export interface Provider {
  charge(cents: number, token: string): Promise<{ id: string }>;
}

// 2. WRAP WITH CONTEXT: say what YOU were doing, keep the original as `cause`.
export async function chargeOrder(provider: Provider, orderId: string, cents: number, token: string) {
  try {
    return await provider.charge(cents, token);
  } catch (err) {
    if (err instanceof PaymentError) throw err; // already meaningful: let it through
    throw new PaymentError(`Charging order ${orderId} failed`, 'provider_down', { cause: err });
  }
}

// 3. NEVER SWALLOW. This is the bug to avoid:
//    try { await chargeOrder(...) } catch {}       // the order looks paid, the money never arrived
// At the top level, catch to SHOW or LOG the error, and choose what the user sees:
export async function onPayClicked(provider: Provider, showMessage: (text: string) => void) {
  try {
    await chargeOrder(provider, 'A-1001', 2599, 'tok_123');
    showMessage('Payment received.');
  } catch (err) {
    console.error(err); // full detail, including err.cause, for developers
    // GRACEFUL DEGRADATION: the page keeps working, the user gets a useful message.
    const declined = err instanceof PaymentError && err.code === 'card_declined';
    showMessage(declined ? 'Your card was declined. Try another card.' : 'Payment failed. You have not been charged.');
  }
}

// 4. THROW ERRORS, NOT STRINGS.
//    throw 'declined'          // no stack trace, `instanceof Error` is false, err.message is undefined
//    throw new Error('declined') // correct

// 5. RESULT TYPE for EXPECTED failures. A typo in an amount is normal, not exceptional.
export type Result<T, E = string> = { ok: true; value: T } | { ok: false; error: E };

export function parseAmount(input: string): Result<number> {
  const match = /^\$?(\d+)(?:\.(\d{2}))?$/.exec(input.trim());
  if (!match) return { ok: false, error: `"${input}" is not an amount like 25 or 25.99` };
  return { ok: true, value: Number(match[1]) * 100 + Number(match[2] ?? 0) };
}
// const r = parseAmount(field.value);
// if (!r.ok) showError(r.error);       // TypeScript will not let you read r.value before checking r.ok
// else submit(r.value);

// 6. VALIDATE AT THE BOUNDARY, then trust the data inside.
export interface PaymentConfig {
  currency: string;
  maxCents: number;
}

export function readConfig(text: string): Result<PaymentConfig> {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (err) {
    return { ok: false, error: `config.json is not valid JSON: ${(err as Error).message}` };
  }
  const c = raw as Partial<PaymentConfig> | null;
  if (typeof c?.currency !== 'string' || !/^[A-Z]{3}$/.test(c.currency)) return { ok: false, error: 'config.currency must be a 3-letter code like "USD"' };
  if (typeof c.maxCents !== 'number' || c.maxCents <= 0) return { ok: false, error: 'config.maxCents must be a positive number' };
  return { ok: true, value: { currency: c.currency, maxCents: c.maxCents } };
}

// 7. FAIL FAST on programmer mistakes: crash early and loudly, close to the cause.
export function assertPositive(cents: number): void {
  if (!Number.isInteger(cents) || cents <= 0) throw new RangeError(`cents must be a positive integer, got ${cents}`);
}
