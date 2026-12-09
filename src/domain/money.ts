/**
 * Deterministic integer-paise monetary utilities.
 * Never use binary floating point as canonical persisted or calculated money.
 */

export function toPaise(rupees: number): number {
  if (!Number.isFinite(rupees)) {
    throw new Error("Invalid monetary amount: must be finite");
  }
  return Math.round(rupees * 100);
}

export function fromPaise(paise: number): number {
  if (!Number.isSafeInteger(paise)) {
    throw new Error("Paise value must be a safe integer");
  }
  return paise / 100;
}

export function formatINR(paise: number, locale = "en-IN"): string {
  const safePaise = Math.round(paise);
  const rupees = safePaise / 100;
  const hasFractional = safePaise % 100 !== 0;
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: hasFractional ? 2 : 0,
    maximumFractionDigits: hasFractional ? 2 : 0,
  }).format(rupees);
}

/**
 * Multiplies a rate in paise per unit by a decimal quantity (up to 4 decimal places)
 * using integer arithmetic before rounding to the nearest paise.
 */
export function multiplyPaiseByQuantity(
  ratePaise: number,
  quantity: number
): number {
  if (!Number.isFinite(ratePaise) || !Number.isFinite(quantity)) {
    throw new Error("Rate and quantity must be finite numbers");
  }
  if (quantity < 0) {
    throw new Error("Quantity cannot be negative");
  }
  const scaledQty = Math.round(quantity * 10_000);
  const scaledTotal = Math.round((ratePaise * scaledQty) / 10_000);
  return scaledTotal;
}

/**
 * Calculates percentage of an integer paise base using basis points (100 bps = 1%).
 */
export function applyBasisPoints(basePaise: number, basisPoints: number): number {
  if (!Number.isFinite(basePaise) || !Number.isFinite(basisPoints)) {
    throw new Error("Base paise and basis points must be finite");
  }
  if (basisPoints < 0) {
    throw new Error("Basis points cannot be negative");
  }
  return Math.round((basePaise * basisPoints) / 10_000);
}

/**
 * Allocates a total paise amount proportionally across weights using the
 * Hamilton (largest-remainder) method so that the sum of allocated parts
 * equals `totalPaise` exactly down to the last paise.
 */
export function allocateProportionalPaise(
  totalPaise: number,
  weights: number[]
): number[] {
  if (!Number.isSafeInteger(totalPaise)) {
    throw new Error("totalPaise must be a safe integer");
  }
  if (weights.length === 0) {
    return [];
  }
  const safeWeights = weights.map((w) => {
    if (!Number.isFinite(w) || w < 0) {
      throw new Error("All allocation weights must be non-negative finite numbers");
    }
    return w;
  });

  const weightSum = safeWeights.reduce((acc, w) => acc + w, 0);
  if (weightSum <= 0) {
    return safeWeights.map(() => 0);
  }

  const exactShares = safeWeights.map((w) => (totalPaise * w) / weightSum);
  const floored = exactShares.map((s) => Math.floor(s));
  const allocatedSum = floored.reduce((acc, v) => acc + v, 0);
  let remainder = totalPaise - allocatedSum;

  const remainders = exactShares
    .map((s, index) => ({ index, rem: s - (floored[index] ?? 0) }))
    .sort((a, b) => {
      if (b.rem !== a.rem) return b.rem - a.rem;
      return a.index - b.index;
    });

  const result = [...floored];
  for (let i = 0; i < remainders.length && remainder > 0; i++) {
    const entry = remainders[i];
    if (entry !== undefined) {
      result[entry.index] = (result[entry.index] ?? 0) + 1;
      remainder -= 1;
    }
  }

  return result;
}
