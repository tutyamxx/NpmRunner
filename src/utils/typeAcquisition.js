import { logDevError } from './logDevError';

const PROJECT_NAME = 'NpmRunner';

// --| ATA logs every step by default, keep the browser console clean
const QUIET_LOGGER = { log: () => {}, error: () => {}, groupCollapsed: () => {}, groupEnd: () => {} };

// --| One type acquirer per Monaco instance, created lazily so TypeScript is only downloaded when needed
const typeAcquirers = new WeakMap();

/**
 * Returns Monaco's TypeScript and JavaScript language defaults (the namespace moved in newer Monaco versions).
 *
 * @param   {Object}   monaco - The Monaco namespace
 * @returns {Object[]}        The available language defaults
 */
export const getLanguageDefaults = (monaco) => {
    const typescript = monaco?.typescript ?? monaco?.languages?.typescript;

    return [typescript?.typescriptDefaults, typescript?.javascriptDefaults].filter(Boolean);
};

/**
 * Sets up Automatic Type Acquisition: downloads `.d.ts` files for imported packages from jsDelivr
 * and registers each one with Monaco, so the editor can autocomplete the package API.
 *
 * @param   {Object}                                   monaco - The Monaco namespace
 * @returns {Promise<function(string): Promise<void>>}        Runs type acquisition for a source file
 */
const createTypeAcquirer = async (monaco) => {
    const [{ setupTypeAcquisition }, typescriptModule] = await Promise.all([import('@typescript/ata'), import('typescript')]);
    const typescript = typescriptModule?.default ?? typescriptModule;
    const registeredUris = new Set();

    const runTypeAcquisition = setupTypeAcquisition({
        projectName: PROJECT_NAME,
        typescript,
        logger: QUIET_LOGGER,
        delegate: {
            receivedFile: (fileContent, path) => {
                const uri = `file://${path}`;

                if (registeredUris.has(uri)) {
                    return;
                }

                registeredUris.add(uri);

                for (const languageDefaults of getLanguageDefaults(monaco)) {
                    languageDefaults.addExtraLib(fileContent, uri);
                }
            },
            errorMessage: (message, error) => logDevError(message, error)
        }
    });

    // --| ATA only detects `import` statements, so list `require()` calls as imports too
    return (code) => {
        const { importedFiles } = typescript.preProcessFile(code, true, true);

        return runTypeAcquisition(importedFiles.map(({ fileName }) => `import '${fileName}';`).join('\n'));
    };
};

/**
 * Downloads and registers type definitions for every package imported in the given code.
 * Already downloaded packages are skipped by ATA.
 *
 * @param   {Object}        monaco - The Monaco namespace
 * @param   {string}        code   - The editor code
 * @returns {Promise<void>}
 */
export const acquireTypes = async (monaco, code) => {
    if (!typeAcquirers.has(monaco)) {
        typeAcquirers.set(monaco, createTypeAcquirer(monaco));
    }

    try {
        const runTypeAcquisition = await typeAcquirers.get(monaco);
        await runTypeAcquisition(code);
    } catch (error) {
        // --| Allow a retry on the next edit if loading ATA or TypeScript failed
        typeAcquirers.delete(monaco);
        throw error;
    }
};
