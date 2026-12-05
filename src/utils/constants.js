/**
 * Default npm registry host.
 * Used for resolving and downloading packages from the public npm registry.
 *
 * @type {string}
 */
export const npmRegistry = 'registry.npmjs.org';

/**
 * Npm downloads API endpoint for last week's download count.
 *
 * @type {string}
 */
export const npmWeeklyDownloadsApi = 'api.npmjs.org/downloads/point/last-week';

/**
 * The default package name used in the app.
 *
 * @type {string}
 */
export const defaultPkg = 'contains-emoji';

/**
 * Project name, used to label type acquisition requests.
 *
 * @type {string}
 */
export const projectName = 'NpmRunner';

/**
 * GitHub profile of the author.
 *
 * @type {string}
 */
export const authorUrl = 'https://github.com/tutyamxx';

/**
 * GitHub repository of this project.
 *
 * @type {string}
 */
export const repoUrl = `${authorUrl}/${projectName}`;

/**
 * CDN used to load packages as ES modules (primary).
 *
 * @type {string}
 */
export const esmCdnUrl = 'https://esm.sh';

/**
 * CDN raced against esm.sh when loading packages (fallback).
 *
 * @type {string}
 */
export const skypackCdnUrl = 'https://cdn.skypack.dev';

/**
 * Max number of results returned by the npm search.
 *
 * @type {number}
 */
export const npmSearchLimit = 50;

/**
 * Debounce delay for the npm search box, in milliseconds.
 *
 * @type {number}
 */
export const npmSearchDebounceMs = 300;

/**
 * Debounce delay before downloading types for the editor code, in milliseconds.
 *
 * @type {number}
 */
export const typeAcquisitionDelayMs = 800;

/**
 * How long a notification stays visible, in milliseconds.
 *
 * @type {number}
 */
export const notificationDurationMs = 3000;

/**
 * Max time a run may take before the sandbox iframe is torn down (covers infinite loops / hung imports), in milliseconds.
 *
 * @type {number}
 */
export const runTimeoutMs = 15000;
