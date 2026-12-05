import { useState, useEffect } from 'react';
import { npmRegistry, npmSearchLimit, npmSearchDebounceMs } from '../utils/constants';
import { logDevError } from '../utils/logDevError';

/**
 * Performs debounced search on the npm registry for a given query.
 *
 * @param   {string} query - The search query string
 * @returns {Object}       { results, loading, clearResults }
 */
export const useNpmSearch = (query) => {
    // --| Search results state
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const trimmedQuery = query?.trim();

        if (!trimmedQuery || trimmedQuery.length < 2) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setResults([]);
            setLoading(false);

            return;
        }

        let isCurrentQuery = true;
        const controller = new AbortController();

        // --| Debounce search
        const timer = setTimeout(async () => {
            setLoading(true);

            try {
                const response = await fetch(`https://${npmRegistry}/-/v1/search?text=${encodeURIComponent(trimmedQuery)}&size=${npmSearchLimit}`, { signal: controller.signal });

                if (!response.ok) {
                    logDevError(`Failed NPM search for "${trimmedQuery}": ${response.status} ${response.statusText}`);

                    return;
                }

                const data = await response.json();

                if (isCurrentQuery) {
                    setResults(data?.objects ?? []);
                }
            } catch (error) {
                if (error.name !== 'AbortError' && isCurrentQuery) {
                    logDevError(error);
                }
            } finally {
                if (isCurrentQuery) setLoading(false);
            }
        }, npmSearchDebounceMs);

        return () => {
            isCurrentQuery = false;
            clearTimeout(timer);
            controller.abort();
        };
    }, [query]);

    // --| Expose a way to manually clear results
    const clearResults = () => setResults([]);

    return { results, loading, clearResults };
};
