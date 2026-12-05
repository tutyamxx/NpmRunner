import { render, fireEvent } from '@testing-library/react';
import { vi } from 'vitest';
import CodeEditor from './CodeEditor';

const { typescriptDefaults, javascriptDefaults, defineTheme, fakeMonaco, useTypeAcquisitionMock } = vi.hoisted(() => {
    const tsDefaults = { setCompilerOptions: vi.fn(), setDiagnosticsOptions: vi.fn() };
    const jsDefaults = { setCompilerOptions: vi.fn(), setDiagnosticsOptions: vi.fn() };
    const defineThemeSpy = vi.fn();

    return {
        typescriptDefaults: tsDefaults,
        javascriptDefaults: jsDefaults,
        defineTheme: defineThemeSpy,
        useTypeAcquisitionMock: vi.fn(),
        fakeMonaco: {
            Uri: { parse: (path) => path },
            editor: { setTheme: vi.fn(), defineTheme: defineThemeSpy, getModel: vi.fn() },
            languages: {
                typescript: {
                    typescriptDefaults: tsDefaults,
                    javascriptDefaults: jsDefaults,
                    ScriptTarget: { ESNext: 99 },
                    ModuleKind: { ESNext: 99 },
                    ModuleResolutionKind: { NodeJs: 2 }
                }
            }
        }
    };
});

vi.mock('../hooks/useTypeAcquisition', () => ({ useTypeAcquisition: useTypeAcquisitionMock }));

// --| Mock monaco-editor-react to avoid loading real editor
vi.mock('@monaco-editor/react', async () => {
    const { useEffect } = await import('react');

    /**
     * Minimal stand-in for the Monaco editor component.
     *
     * @param   {Object}      props - Editor props
     * @returns {JSX.Element}       A textarea exposing the received props
     */
    const MockEditor = ({ beforeMount, onMount, value, onChange, theme, language, path, options }) => {
        const fakeEditor = { layout: vi.fn(), focus: vi.fn(), updateOptions: vi.fn() };

        if (beforeMount) beforeMount(fakeMonaco);

        // --| Mount once, like the real editor
        // eslint-disable-next-line react-hooks/exhaustive-deps
        useEffect(() => onMount?.(fakeEditor, fakeMonaco), []);

        return (
            <textarea
                defaultValue={value}
                readOnly
                data-testid="monaco-editor-mock"
                data-theme={theme}
                data-language={language}
                data-path={path}
                data-options={JSON.stringify(options)}
                onChange={(e) => onChange?.(e.target.value)}
            />
        );
    };

    return { __esModule: true, default: MockEditor };
});

const setup = (props = {}) => {
    const setCode = vi.fn();
    const utils = render(<CodeEditor code="" setCode={setCode} {...props} />);

    return { setCode, textarea: utils.getByTestId('monaco-editor-mock'), ...utils };
};

describe('🏖️ Code Editor', () => {
    it('Renders correctly with given code', () => {
        const { textarea } = setup({ code: 'console.log("hello")', theme: 'dark' });

        expect(textarea.defaultValue).toBe('console.log("hello")');
    });

    it('Calls onEditorMount when mounted', () => {
        const onEditorMount = vi.fn();
        setup({ theme: 'light', onEditorMount });

        expect(onEditorMount).toHaveBeenCalled();
        const [editor, monaco] = onEditorMount.mock.calls[0];
        expect(editor.layout).toBeInstanceOf(Function);
        expect(monaco.editor.setTheme).toBeInstanceOf(Function);
    });

    it.each([
        ['light', 'npmrunner-light'],
        ['dark', 'vs-dark']
    ])('Resolves correct Monaco theme for %s', (theme, monacoTheme) => {
        const { textarea } = setup({ theme });

        expect(textarea.dataset.theme).toBe(monacoTheme);
    });

    it('Defaults to dark theme if no theme provided', () => {
        const { textarea } = setup();

        expect(textarea.dataset.theme).toBe('vs-dark');
    });

    it('Disables editor context menu and enables automatic layout via options', () => {
        const { textarea } = setup();
        const options = JSON.parse(textarea.dataset.options);

        expect(options.contextmenu).toBe(false);
        expect(options.automaticLayout).toBe(true);
    });

    // eslint-disable-next-line no-undefined
    it.each([null, undefined])('Renders empty string if code prop is %s', (code) => {
        const { textarea } = setup({ code });
        expect(textarea.defaultValue).toBe('');
    });

    it('Does not crash if onEditorMount is not provided', () => {
        expect(() => setup({ code: 'test', theme: 'dark' })).not.toThrow();
    });

    it('Updates Monaco theme when theme prop changes', () => {
        const { rerender, getByTestId, setCode } = setup({ theme: 'light' });
        expect(getByTestId('monaco-editor-mock').dataset.theme).toBe('npmrunner-light');

        rerender(<CodeEditor code="" setCode={setCode} theme="dark" />);
        expect(getByTestId('monaco-editor-mock').dataset.theme).toBe('vs-dark');
    });

    it('Calls onChange and updates code correctly', () => {
        const { setCode, textarea } = setup();

        fireEvent.change(textarea, { target: { value: 'new code' } });
        expect(setCode).toHaveBeenCalledWith('new code');

        fireEvent.change(textarea, { target: { value: null } });
        expect(setCode).toHaveBeenCalledWith('');
    });

    it.each([
        ['js', 'javascript'],
        ['ts', 'typescript']
    ])('Resolves correct Monaco language for %s', (language, monacoLanguage) => {
        const { textarea } = setup({ language });

        expect(textarea.dataset.language).toBe(monacoLanguage);
    });

    it('Defaults to javascript if no language provided', () => {
        const { textarea } = setup();

        expect(textarea.dataset.language).toBe('javascript');
    });

    it.each([
        ['TypeScript', typescriptDefaults],
        ['JavaScript', javascriptDefaults]
    ])('Configures %s for modern syntax and ignores missing npm module errors', (_, languageDefaults) => {
        setup({ language: 'ts' });

        expect(languageDefaults.setCompilerOptions).toHaveBeenCalledWith(expect.objectContaining({
            target: 99,
            module: 99,
            moduleResolution: 2,
            allowNonTsExtensions: true,
            allowJs: true
        }));
        expect(languageDefaults.setDiagnosticsOptions).toHaveBeenCalledWith({ diagnosticCodesToIgnore: [2307, 2792] });
    });

    it.each([
        ['js', 'file:///main.js'],
        ['ts', 'file:///main.ts']
    ])('Uses a file model path for %s so package types resolve', (language, path) => {
        const { textarea } = setup({ language });

        expect(textarea.dataset.path).toBe(path);
    });

    it('Acquires package types with the mounted Monaco and the current code', () => {
        useTypeAcquisitionMock.mockClear();
        setup({ code: 'import a from "a";' });

        expect(useTypeAcquisitionMock).toHaveBeenNthCalledWith(1, null, 'import a from "a";');
        expect(useTypeAcquisitionMock).toHaveBeenLastCalledWith(fakeMonaco, 'import a from "a";');
    });

    it('Replaces stale content in a reused Monaco model with the current code', () => {
        const staleModel = { getValue: () => 'const old: string = "previous package";', setValue: vi.fn() };
        fakeMonaco.editor.getModel.mockImplementation((path) => (path === 'file:///main.ts' ? staleModel : null));

        setup({ code: 'import mod from "new-package";', language: 'ts' });

        expect(staleModel.setValue).toHaveBeenCalledWith('import mod from "new-package";');
        fakeMonaco.editor.getModel.mockReset();
    });

    it('Leaves a model alone when it already has the current code', () => {
        const currentModel = { getValue: () => 'same code', setValue: vi.fn() };
        fakeMonaco.editor.getModel.mockReturnValue(currentModel);

        setup({ code: 'same code' });

        expect(currentModel.setValue).not.toHaveBeenCalled();
        fakeMonaco.editor.getModel.mockReset();
    });

    it('Registers a dimmed light theme based on vs', () => {
        setup({ theme: 'light' });

        expect(defineTheme).toHaveBeenCalledWith('npmrunner-light', expect.objectContaining({
            base: 'vs',
            inherit: true,
            colors: expect.objectContaining({ 'editor.background': '#d1cabb' })
        }));
    });
});
