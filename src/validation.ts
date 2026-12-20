import { LEVELS, type Level } from './trainer-types.ts';

export function isValidLevel(value: unknown): value is Level {
    return typeof value === 'string' && (LEVELS as readonly string[]).includes(value);
}

export function isValidUserName(value: unknown): value is string {
    return typeof value === 'string' && value.length >= 2 && value.length <= 50;
}

export function isPositiveInteger(value: unknown): value is number {
    return typeof value === 'number' && Number.isInteger(value) && value > 0;
}

export function isNonNegativeInteger(value: unknown): value is number {
    return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}
