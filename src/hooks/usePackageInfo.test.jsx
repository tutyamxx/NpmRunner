import { vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { usePackageInfo, extractPackageInfo } from './usePackageInfo';

vi.mock('../utils/logDevError', () => ({ logDevError: vi.fn() }));

const METADATA = {
    'dist-tags': { latest: '1.3.6' },
    license: 'ISC',
    time: { '1.3.6': '2026-09-22T16:40:41.971Z' },
    versions: { '1.3.6': { license: 'MIT', dist: { unpackedSize: 12794 } } }
};

const jsonResponse = (body, ok = true) => ({ ok, status: ok ? 200 : 404, statusText: ok ? 'OK' : 'Not Found', json: async () => body });

/**
 * Mocks fetch to answer registry and downloads URLs separately.
 *
 * @param {Object} responses           - Responses by endpoint
 * @param {Object} responses.registry  - Registry response
 * @param {Object} responses.downloads - Downloads API response, or an Error to reject with
 */
const mockFetch = ({ registry, downloads }) => {
    globalThis.fetch = vi.fn(async (url) => {
        if (url.includes('api.npmjs.org')) {
            if (downloads instanceof Error) {
                throw downloads;
            }

            return downloads;
        }

        return registry;
    });
};

describe('🏖️ usePackageInfo', () => {
    afterEach(() => vi.restoreAllMocks());

    it('extractPackageInfo prefers the latest version fields', () => {
        expect(extractPackageInfo(METADATA)).toEqual({
            version: '1.3.6',
            license: 'MIT',
            publishedAt: '2026-09-22T16:40:41.971Z',
            unpackedSize: 12794
        });
    });

    it('extractPackageInfo handles legacy license objects and missing data', () => {
        expect(extractPackageInfo({ license: { type: 'BSD' } })).toEqual({
            version: null,
            license: 'BSD',
            publishedAt: null,
            unpackedSize: null
        });
    });

    it('Returns package info with weekly downloads', async () => {
        mockFetch({ registry: jsonResponse(METADATA), downloads: jsonResponse({ downloads: 4200 }) });

        const { result } = renderHook(() => usePackageInfo('@scope/pkg'));

        await waitFor(() => expect(result.current).not.toBeNull());
        expect(result.current).toEqual({ ...extractPackageInfo(METADATA), weeklyDownloads: 4200 });
        expect(globalThis.fetch).toHaveBeenCalledWith('https://registry.npmjs.org/%40scope%2Fpkg', expect.any(Object));
        expect(globalThis.fetch).toHaveBeenCalledWith('https://api.npmjs.org/downloads/point/last-week/@scope/pkg', expect.any(Object));
    });

    it.each([
        ['fails', new Error('network')],
        ['is not ok', jsonResponse({}, false)]
    ])('Still returns registry info when the downloads API %s', async (_, downloads) => {
        mockFetch({ registry: jsonResponse(METADATA), downloads });

        const { result } = renderHook(() => usePackageInfo('pkg'));

        await waitFor(() => expect(result.current).not.toBeNull());
        expect(result.current.weeklyDownloads).toBeNull();
        expect(result.current.version).toBe('1.3.6');
    });

    it('Stays null when the registry lookup fails', async () => {
        mockFetch({ registry: jsonResponse({}, false), downloads: jsonResponse({ downloads: 1 }) });

        const { result } = renderHook(() => usePackageInfo('missing-pkg'));

        await waitFor(() => expect(globalThis.fetch).toHaveBeenCalledTimes(2));
        expect(result.current).toBeNull();
    });

    it('Does not fetch without a package name', () => {
        globalThis.fetch = vi.fn();

        const { result } = renderHook(() => usePackageInfo(''));

        expect(globalThis.fetch).not.toHaveBeenCalled();
        expect(result.current).toBeNull();
    });
});
