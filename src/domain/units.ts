import type { WeightUnit } from "./types";

/**
 * Factor in kilograms for each supported agricultural weight unit.
 * Explicit conversion ensures unlike units are never compared directly.
 */
const UNIT_TO_KG: Record<WeightUnit, number> = {
  kg: 1,
  quintal: 100,
  tonne: 1000,
};

export function isSupportedUnit(value: string): value is WeightUnit {
  return value === "kg" || value === "quintal" || value === "tonne";
}

export function convertQuantity(
  quantity: number,
  fromUnit: WeightUnit,
  toUnit: WeightUnit
): number {
  if (!Number.isFinite(quantity) || quantity < 0) {
    throw new Error("Quantity must be a non-negative finite number");
  }
  if (fromUnit === toUnit) {
    return roundQuantity(quantity);
  }
  const kg = quantity * UNIT_TO_KG[fromUnit];
  const converted = kg / UNIT_TO_KG[toUnit];
  return roundQuantity(converted);
}

/**
 * Converts a price per `fromUnit` (in paise) to price per `toUnit` (in paise).
 * Example: ₹25/kg -> ₹2,500/quintal (250000 paise/quintal).
 */
export function convertPricePerUnitPaise(
  pricePerFromUnitPaise: number,
  fromUnit: WeightUnit,
  toUnit: WeightUnit
): number {
  if (!Number.isFinite(pricePerFromUnitPaise) || pricePerFromUnitPaise < 0) {
    throw new Error("Price per unit must be a non-negative finite number");
  }
  if (fromUnit === toUnit) {
    return Math.round(pricePerFromUnitPaise);
  }
  const pricePerKg = pricePerFromFromKg(pricePerFromUnitPaise, fromUnit);
  return Math.round(pricePerKg * UNIT_TO_KG[toUnit]);
}

function pricePerFromFromKg(pricePaise: number, unit: WeightUnit): number {
  return pricePaise / UNIT_TO_KG[unit];
}

export function roundQuantity(value: number): number {
  return Math.round(value * 1000) / 1000;
}
