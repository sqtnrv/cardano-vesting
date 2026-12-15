import data from "./blueprint.generated.js";
export type Blueprint = {validators: {title: string; compiledCode: string}[]};
export const bundledBlueprint: Blueprint | null = data;
export const LANGUAGE_VERSION = "V3" as const;
export function findValidator(bp: Blueprint, name: string) {
  const matches = bp.validators.filter((v) => v.title.endsWith("." + name));
  if (matches.length !== 1)
    throw new Error("Expected exactly one validator for " + name);
  return matches[0].compiledCode;
}
