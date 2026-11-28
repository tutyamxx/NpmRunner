/**
 * Logs to the console in development only.
 *
 * @param {...unknown} args - Values to log
 */
export const logDevError = (...args) => {
    if (import.meta.env.DEV) {
        // eslint-disable-next-line no-console
        console.error(...args);
    }
};
