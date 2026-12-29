import type { MaterialProperty } from "./types";

const UNIT_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\bg\/cm3\b/gi, "g/cm³"],
  [/\bkg\/m3\b/gi, "kg/m³"],
  [/\bm2\b/gi, "m²"],
  [/\bm3\b/gi, "m³"],
  [/\bCO2e\b/g, "CO₂e"],
  [/\bCO2\b/g, "CO₂"],
];

export function formatUnit(unit?: string | null): string {
  if (!unit) return "";
  let out = unit.trim();
  for (const [pattern, replacement] of UNIT_REPLACEMENTS) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

export function formatPropertyValue(prop: MaterialProperty): string {
  const unit = formatUnit(prop.unit);
  const suffix = unit ? ` ${unit}` : "";
  if (prop.value_numeric !== null && prop.value_numeric !== undefined) {
    return `${prop.value_numeric}${suffix}`;
  }
  if (prop.value_min !== null || prop.value_max !== null) {
    return `${prop.value_min ?? "?"}–${prop.value_max ?? "?"}${suffix}`;
  }
  return prop.value_text || "Unavailable";
}
