import { vi } from 'vitest';

const { initializeMock, transformMock } = vi.hoisted(() => ({
    initializeMock: vi.fn(),
    transformMock: vi.fn()
}));

vi.mock('esbuild-wasm', () => ({ initialize: initializeMock, transform: transformMock }));
vi.mock('esbuild-wasm/esbuild.wasm?url', () => ({ default: 'esbuild.wasm' }));

// --| Fresh module per test, so the shared init promise starts empty
const loadTranspileTs = async () => (await import('./transpileTs')).transpileTs;

describe('🏖️ transpileTs', () => {
    beforeEach(() => {
        vi.resetModules();
        initializeMock.mockReset().mockResolvedValue(null);
        transformMock.mockReset().mockResolvedValue({ code: 'const total = 1;\n' });
    });

    it('Strips types with the ts loader and returns the JS code', async () => {
        const transpileTs = await loadTranspileTs();

        await expect(transpileTs('const total: number = 1;')).resolves.toBe('const total = 1;\n');
        expect(transformMock).toHaveBeenCalledWith('const total: number = 1;', { loader: 'ts' });
    });

    it('Initializes esbuild once with the bundled wasm URL', async () => {
        const transpileTs = await loadTranspileTs();

        await transpileTs('let first: string;');
        await transpileTs('let second: number;');

        expect(initializeMock).toHaveBeenCalledTimes(1);
        expect(initializeMock).toHaveBeenCalledWith({ wasmURL: 'esbuild.wasm' });
        expect(transformMock).toHaveBeenCalledTimes(2);
    });

    it('Retries initialization on the next call if loading the wasm failed', async () => {
        initializeMock.mockRejectedValueOnce(new Error('wasm failed'));
        const transpileTs = await loadTranspileTs();

        await expect(transpileTs('let value: number;')).rejects.toThrow('wasm failed');
        expect(transformMock).not.toHaveBeenCalled();

        await expect(transpileTs('let value: number;')).resolves.toBe('const total = 1;\n');
        expect(initializeMock).toHaveBeenCalledTimes(2);
    });

    it('Passes esbuild syntax errors through to the caller', async () => {
        const syntaxError = { errors: [{ text: 'Expected ";" but found "value"' }] };
        transformMock.mockRejectedValueOnce(syntaxError);
        const transpileTs = await loadTranspileTs();

        await expect(transpileTs('let broken value')).rejects.toBe(syntaxError);
    });

    it('Defaults to an empty string when no code is given', async () => {
        const transpileTs = await loadTranspileTs();

        await transpileTs();
        expect(transformMock).toHaveBeenCalledWith('', { loader: 'ts' });
    });
});
