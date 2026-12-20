import { describe, test, expect } from '@jest/globals';
import { shuffle } from '../questions/questions.repository.ts';

describe('shuffle', () => {
    test('returns an array of the same length', () => {
        const input = [1, 2, 3, 4, 5];
        const output = shuffle(input);
        expect(Array.isArray(output)).toBe(true);
        expect(output).toHaveLength(input.length);
    });

    test('contains the same elements', () => {
        const input = [3, 1, 4, 1, 5, 9, 2, 6];
        const output = shuffle(input);
        expect([...output].sort((a, b) => a - b)).toEqual([...input].sort((a, b) => a - b));
    });

    test('does not mutate the input array', () => {
        const input = [1, 2, 3, 4];
        const snapshot = [...input];
        shuffle(input);
        expect(input).toEqual(snapshot);
    });

    test('empty array → empty array', () => {
        expect(shuffle([])).toEqual([]);
    });

    test('single-element array → same single-element array', () => {
        expect(shuffle([1])).toEqual([1]);
    });
});
