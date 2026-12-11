/** Coercions for values arriving from Firebot event metadata or effect inputs (often strings). */

export function toUsername(value: unknown): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function toAmount(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

/** Round a money amount to the cent (also cleans up float sums like 0.1 + 0.2). */
export function toCents(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Turn a formatted amount such as `$5.00`, `R$5`, `10,00 kr` into a money format (`$#`, `R$#`,
 * `# kr`) by swapping the number for `#`. Returns `undefined` when there is no usable symbol: a bare
 * number, or StreamElements' `undefined5` for a currency missing from its symbol table.
 */
export function toMoneyFormat(formatted: unknown): string | undefined {
  if (typeof formatted !== "string") {
    return undefined;
  }
  const match = formatted.trim().match(/^(\D*?)\s*\d[\d.,\s]*?\s*(\D*)$/);
  if (!match) {
    return undefined;
  }
  const [, before, after] = match;
  const symbol = before || after;
  if (!symbol || (before && after) || /undefined|null|NaN/.test(symbol)) {
    return undefined;
  }
  return before ? `${before}#` : `# ${after}`;
}
