import { vi } from 'vitest';

const { setupTypeAcquisitionMock, logDevErrorMock } = vi.hoisted(() => ({
    setupTypeAcquisitionMock: vi.fn(),
    logDevErrorMock: vi.fn()
}));

vi.mock('@typescript/ata', () => ({ setupTypeAcquisition: setupTypeAcquisitionMock }));
vi.mock('./logDevError', () => ({ logDevError: logDevErrorMock }));

import { acquireTypes, getLanguageDefaults } from './typeAcquisition';

/**
 * Builds a fake Monaco namespace with spy-able TS and JS defaults.
 *
 * @returns {Object} The fake Monaco namespace
 */
const createMonaco = () => ({
    languages: {
        typescript: {
            typescriptDefaults: { addExtraLib: vi.fn() },
            javascriptDefaults: { addExtraLib: vi.fn() }
        }
    }
});

describe('🏖️ typeAcquisition', () => {
    beforeEach(() => {
        setupTypeAcquisitionMock.mockReset();
        logDevErrorMock.mockReset();
    });

    it('getLanguageDefaults supports both Monaco namespaces and missing defaults', () => {
        const typescriptDefaults = {};

        expect(getLanguageDefaults({ typescript: { typescriptDefaults } })).toEqual([typescriptDefaults]);
        expect(getLanguageDefaults(createMonaco())).toHaveLength(2);
        expect(getLanguageDefaults(null)).toEqual([]);
    });

    it('Runs ATA with the code and reuses one acquirer per Monaco instance', async () => {
        const runTypeAcquisition = vi.fn();
        setupTypeAcquisitionMock.mockReturnValue(runTypeAcquisition);
        const monaco = createMonaco();

        await acquireTypes(monaco, 'import a from "a";');
        await acquireTypes(monaco, 'import b from "b";');

        expect(setupTypeAcquisitionMock).toHaveBeenCalledTimes(1);
        expect(setupTypeAcquisitionMock.mock.calls[0][0]).toEqual(expect.objectContaining({
            projectName: 'NpmRunner',
            typescript: expect.objectContaining({ preProcessFile: expect.any(Function) })
        }));
        expect(runTypeAcquisition).toHaveBeenNthCalledWith(1, 'import \'a\';');
        expect(runTypeAcquisition).toHaveBeenNthCalledWith(2, 'import \'b\';');
    });

    it('Passes require() calls to ATA as imports, since ATA only detects import statements', async () => {
        const runTypeAcquisition = vi.fn();
        setupTypeAcquisitionMock.mockReturnValue(runTypeAcquisition);

        await acquireTypes(createMonaco(), 'var _ = require(\'lodash\');\nvar fp = require(\'lodash/fp\');\nimport v from \'valibot\';');

        expect(runTypeAcquisition).toHaveBeenCalledWith('import \'lodash\';\nimport \'lodash/fp\';\nimport \'valibot\';');
    });

    it('Registers each received file once with both TS and JS defaults', async () => {
        setupTypeAcquisitionMock.mockReturnValue(vi.fn());
        const monaco = createMonaco();

        await acquireTypes(monaco, 'import a from "a";');

        const { receivedFile } = setupTypeAcquisitionMock.mock.calls[0][0].delegate;
        receivedFile('export declare const a: number;', '/node_modules/a/index.d.ts');
        receivedFile('export declare const a: number;', '/node_modules/a/index.d.ts');

        const { typescriptDefaults, javascriptDefaults } = monaco.languages.typescript;

        expect(typescriptDefaults.addExtraLib).toHaveBeenCalledTimes(1);
        expect(typescriptDefaults.addExtraLib).toHaveBeenCalledWith('export declare const a: number;', 'file:///node_modules/a/index.d.ts');
        expect(javascriptDefaults.addExtraLib).toHaveBeenCalledTimes(1);
    });

    it('Reports ATA errors through logDevError', async () => {
        setupTypeAcquisitionMock.mockReturnValue(vi.fn());

        await acquireTypes(createMonaco(), 'import a from "a";');

        const error = new Error('not found');
        setupTypeAcquisitionMock.mock.calls[0][0].delegate.errorMessage('Could not fetch types', error);

        expect(logDevErrorMock).toHaveBeenCalledWith('Could not fetch types', error);
    });

    it('Creates a new acquirer after a failed run', async () => {
        setupTypeAcquisitionMock
            .mockReturnValueOnce(vi.fn().mockRejectedValue(new Error('offline')))
            .mockReturnValueOnce(vi.fn());
        const monaco = createMonaco();

        await expect(acquireTypes(monaco, 'import a from "a";')).rejects.toThrow('offline');
        await acquireTypes(monaco, 'import a from "a";');

        expect(setupTypeAcquisitionMock).toHaveBeenCalledTimes(2);
    });
});
