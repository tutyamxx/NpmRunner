import { useState, useEffect } from 'react';
import { npmRegistry } from './useRunnerEffects';
import { logDevError } from '../utils/logDevError';

/**
 * Npm downloads API endpoint for last week's download count.
 */
const npmWeeklyDownloadsApi = 'api.npmjs.org/downloads/point/last-week';

/**
 * Picks the latest version's display fields out of npm registry metadata.
 *
 * @param   {Object}                                                                                              metadata - The registry package document
 * @returns {{ version: string|null, license: string|null, publishedAt: string|null, unpackedSize: number|null }}
 */
export const extractPackageInfo = (metadata) => {
    const version = metadata?.['dist-tags']?.latest ?? null;
    const latestVersion = metadata?.versions?.[version];
    const license = latestVersion?.license ?? metadata?.license;

    return {
        version,
        license: (license?.type ?? license) || null,
        publishedAt: metadata?.time?.[version] ?? null,
        unpackedSize: latestVersion?.dist?.unpackedSize ?? null
    };
};

/**
 * Fetches a JSON document, resolving to null on a failed or aborted request.
 *
 * @param   {string}               url    - The URL to fetch
 * @param   {AbortSignal}          signal - Signal to cancel the request
 * @returns {Promise<Object|null>}        The parsed JSON, or null
 */
const fetchJsonOrNull = async (url, signal) => {
    try {
        const response = await fetch(url, { signal });

        if (!response?.ok) {
            logDevError(`Failed to fetch ${url}: ${response?.status} ${response?.statusText}`);

            return null;
        }

        return await response.json();
    } catch (error) {
        if (error?.name !== 'AbortError') {
            logDevError(error);
        }

        return null;
    }
};

/**
 * Fetches display info for an npm package: latest version, license, publish date, unpacked size and weekly downloads.
 * Mount it with a `key` per package so the previous package's info is cleared on change.
 *
 * @param   {string}      pkg - Name of the npm package
 * @returns {Object|null}     The package info, or null while loading or when the package is not found
 */
export const usePackageInfo = (pkg) => {
    const [packageInfo, setPackageInfo] = useState(null);

    useEffect(() => {
        if (!pkg) {
            return;
        }

        const controller = new AbortController();

        const loadPackageInfo = async () => {
            const [metadata, downloads] = await Promise.all([
                fetchJsonOrNull(`https://${npmRegistry}/${encodeURIComponent(pkg)}`, controller.signal),
                fetchJsonOrNull(`https://${npmWeeklyDownloadsApi}/${pkg}`, controller.signal)
            ]);

            if (controller.signal.aborted || !metadata) {
                return;
            }

            setPackageInfo({ ...extractPackageInfo(metadata), weeklyDownloads: downloads?.downloads ?? null });
        };

        loadPackageInfo();

        return () => controller.abort();
    }, [pkg]);

    return packageInfo;
};
