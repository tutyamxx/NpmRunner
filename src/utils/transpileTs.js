import { initialize, transform } from 'esbuild-wasm';
import esbuildWasmUrl from 'esbuild-wasm/esbuild.wasm?url';

// --| esbuild-wasm can only be initialized once per page, so share the pending promise
let initPromise = null;

/**
 * Strips TypeScript types from user code with esbuild-wasm, leaving plain JS (imports untouched).
 * Loads the wasm binary lazily on first use.
 *
 * @param   {string}          code - TypeScript source.
 * @returns {Promise<string>}      The transpiled JavaScript.
 */
export const transpileTs = async (code = '') => {
    initPromise ??= initialize({ wasmURL: esbuildWasmUrl });

    try {
        await initPromise;
    } catch (err) {
        // --| Allow a retry on the next run if the wasm failed to load
        initPromise = null;
        throw err;
    }

    const { code: jsCode } = await transform(code, { loader: 'ts' });

    return jsCode;
};
