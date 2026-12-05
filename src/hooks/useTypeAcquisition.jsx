import { useEffect } from 'react';
import { acquireTypes } from '../utils/typeAcquisition';
import { logDevError } from '../utils/logDevError';
import { typeAcquisitionDelayMs } from '../utils/constants';

/**
 * Custom React hook that fetches type definitions for the packages imported in the editor code,
 * debounced so typing does not trigger a download on every keystroke.
 *
 * @param {Object|null} monaco                           - The Monaco namespace, null until the editor has mounted
 * @param {string}      code                             - The current editor code
 * @param {number}      [delayMs=typeAcquisitionDelayMs] - Debounce delay in milliseconds
 *
 * @example
 * useTypeAcquisition(monaco, code);
 */
export const useTypeAcquisition = (monaco, code, delayMs = typeAcquisitionDelayMs) => {
    useEffect(() => {
        if (!monaco || !code?.trim()) {
            return;
        }

        const timer = setTimeout(async () => {
            try {
                await acquireTypes(monaco, code);
            } catch (error) {
                logDevError('Type acquisition failed:', error);
            }
        }, delayMs);

        return () => clearTimeout(timer);
    }, [monaco, code, delayMs]);
};
