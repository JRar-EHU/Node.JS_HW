import { describe, test, expect } from '@jest/globals';
import {
    isValidLevel,
    isValidUserName,
    isPositiveInteger,
    isNonNegativeInteger,
} from '../validation.ts';

describe('isValidLevel', () => {
    test.each([
        ['junior', true],
        ['middle', true],
        ['senior', true],
        ['expert', false],
        [42, false],
        [null, false],
        [undefined, false],
    ])('isValidLevel(%p) === %p', (value, expected) => {
        expect(isValidLevel(value)).toBe(expected);
    });
});

describe('isValidUserName', () => {
    test.each([
        ['2 chars "ab"', 'ab', true],
        ['50 chars', 'x'.repeat(50), true],
        ['empty string', '', false],
        ['single char "A"', 'A', false],
        ['51 chars', 'x'.repeat(51), false],
        ['number 42', 42, false],
        ['null', null, false],
    ])('%s → %p', (_label, value, expected) => {
        expect(isValidUserName(value)).toBe(expected);
    });
});

describe('isPositiveInteger', () => {
    test.each([
        [1, true],
        [42, true],
        [0, false],
        [-1, false],
        [1.5, false],
        ['1', false],
        [null, false],
    ])('isPositiveInteger(%p) === %p', (value, expected) => {
        expect(isPositiveInteger(value)).toBe(expected);
    });
});

describe('isNonNegativeInteger', () => {
    test.each([
        [0, true],
        [42, true],
        [-1, false],
        [1.5, false],
        ['0', false],
        [null, false],
    ])('isNonNegativeInteger(%p) === %p', (value, expected) => {
        expect(isNonNegativeInteger(value)).toBe(expected);
    });
});
