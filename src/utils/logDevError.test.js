import { vi } from 'vitest';
import { logDevError } from './logDevError';

describe('🏖️ logDevError', () => {
    let consoleErrorSpy;

    beforeEach(() => {
        consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
        vi.unstubAllEnvs();
        vi.restoreAllMocks();
    });

    it('Logs all arguments in development', () => {
        vi.stubEnv('DEV', true);

        const error = new Error('boom');
        logDevError('Something failed:', error);

        expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
        expect(consoleErrorSpy).toHaveBeenCalledWith('Something failed:', error);
    });

    it('Does not log outside development', () => {
        vi.stubEnv('DEV', false);

        logDevError('Something failed');

        expect(consoleErrorSpy).not.toHaveBeenCalled();
    });
});
