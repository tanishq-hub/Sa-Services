export const SERVICES_BY_CODE: Record<string, string[]>;
export const MONTH_CODES: string[];
export const MONTHS: string[];
export const WORKFLOWS: Record<string, string[]>;
export function serviceCodeFor(service: string, category?: string): string;
export function parseTrackingId(input: unknown): { id: string; tab: string; code: string; sequence: number } | null;
