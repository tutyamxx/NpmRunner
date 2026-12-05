import { vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';

const { acquireTypesMock, logDevErrorMock } = vi.hoisted(() => ({
    acquireTypesMock: vi.fn(),
    logDevErrorMock: vi.fn()
}));

vi.mock('../utils/typeAcquisition', () => ({ acquireTypes: acquireTypesMock }));
vi.mock('../utils/logDevError', () => ({ logDevError: logDevErrorMock }));

import { useTypeAcquisition } from './useTypeAcquisition';

const MONACO = { name: 'monaco' };

describe('🏖️ useTypeAcquisition', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        acquireTypesMock.mockReset();
        logDevErrorMock.mockReset();
    });

    afterEach(() => vi.useRealTimers());

    it('Acquires types once typing pauses for the delay', async () => {
        const { rerender } = renderHook(({ code }) => useTypeAcquisition(MONACO, code, 500), {
            initialProps: { code: 'import a' }
        });

        rerender({ code: 'import a from "a";' });
        await act(async () => vi.advanceTimersByTime(499));
        expect(acquireTypesMock).not.toHaveBeenCalled();

        await act(async () => vi.advanceTimersByTime(1));
        expect(acquireTypesMock).toHaveBeenCalledTimes(1);
        expect(acquireTypesMock).toHaveBeenCalledWith(MONACO, 'import a from "a";');
    });

    it.each([
        ['Monaco has not mounted', null, 'import a from "a";'],
        ['the code is blank', MONACO, '   ']
    ])('Does nothing when %s', async (_, monaco, code) => {
        renderHook(() => useTypeAcquisition(monaco, code, 500));

        await act(async () => vi.advanceTimersByTime(1000));
        expect(acquireTypesMock).not.toHaveBeenCalled();
    });

    it('Logs failures instead of throwing', async () => {
        const error = new Error('offline');
        acquireTypesMock.mockRejectedValue(error);

        renderHook(() => useTypeAcquisition(MONACO, 'import a from "a";', 500));
        await act(async () => vi.advanceTimersByTime(500));

        expect(logDevErrorMock).toHaveBeenCalledWith('Type acquisition failed:', error);
    });
});
