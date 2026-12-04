import Editor from '@monaco-editor/react';
import PropTypes from 'prop-types';

// --| Default editor options for all instances of the Monaco Editor
const EDITOR_OPTIONS = {
    automaticLayout: true,
    contextmenu: false,
    minimap: { enabled: false },
    fontSize: 14,
    scrollBeyondLastLine: false,
    lineNumbers: 'on',
    wordWrap: 'on',
    wrappingIndent: 'indent',
    occurrencesHighlight: true,
    useShadows: true,
    quickSuggestions: { other: true, comments: false, strings: true },
    quickSuggestionsDelay: 100,
    suggestOnTriggerCharacters: true,
    acceptSuggestionOnEnter: 'smart',
    tabCompletion: 'on',
    wordBasedSuggestions: true,
    parameterHints: true,
    snippetSuggestions: 'inline'
};

// --| Monaco language ids for the runner's language switch
const MONACO_LANGUAGES = { js: 'javascript', ts: 'typescript' };

/**
 * Configures the TS checker before the editor mounts: modern targets so top-level await is allowed,
 * and npm imports are not flagged as missing modules (their types are never loaded).
 *
 * @param {Object} monaco - The Monaco namespace
 */
const configureTypeScript = (monaco) => {
    const typescript = monaco?.typescript ?? monaco?.languages?.typescript;

    typescript?.typescriptDefaults?.setCompilerOptions({
        target: typescript?.ScriptTarget?.ESNext,
        module: typescript?.ModuleKind?.ESNext,
        moduleResolution: typescript?.ModuleResolutionKind?.NodeJs,
        allowNonTsExtensions: true,
        esModuleInterop: true
    });

    // --| 2307/2792: Cannot find module
    typescript?.typescriptDefaults?.setDiagnosticsOptions({ diagnosticCodesToIgnore: [2307, 2792] });
};

// --| Dimmed light theme matching the app's light palette, instead of Monaco's pure white 'vs'
const LIGHT_THEME_NAME = 'npmrunner-light';

/**
 * Registers the dimmed light editor theme.
 *
 * @param {Object} monaco - The Monaco namespace
 */
const defineLightTheme = (monaco) => {
    monaco?.editor?.defineTheme?.(LIGHT_THEME_NAME, {
        base: 'vs',
        inherit: true,
        rules: [],
        colors: {
            'editor.background': '#d1cabb',
            'editor.lineHighlightBackground': '#c8c0ae',
            'editor.selectionBackground': '#b8ad8f',
            'editorLineNumber.foreground': '#7d7565',
            'editorGutter.background': '#d1cabb'
        }
    });
};

/**
 * Prepares Monaco before the editor mounts: registers the light theme and configures TypeScript.
 *
 * @param {Object} monaco - The Monaco namespace
 */
const handleBeforeMount = (monaco) => {
    defineLightTheme(monaco);
    configureTypeScript(monaco);
};

// --| Wrapper props for the Monaco Editor component
const WRAPPER_PROPS = { 'data-testid': 'monaco-editor' };

/**
 * Reusable Monaco Editor component for sandboxed code editing
 *
 * Props:
 * - code: string (controlled value)
 * - setCode: function (updates code)
 * - theme: 'light' | 'dark'
 * - language: 'js' | 'ts'
 * - onEditorMount: optional callback to get editor instance
 */
const CodeEditor = ({ code, setCode, theme = 'dark', language = 'js', onEditorMount }) => (
    <Editor
        wrapperProps={WRAPPER_PROPS}
        height="100%"
        language={MONACO_LANGUAGES[language] ?? MONACO_LANGUAGES.js}
        theme={theme === 'dark' ? 'vs-dark' : LIGHT_THEME_NAME}
        value={code ?? ''}
        loading={null}
        options={EDITOR_OPTIONS}
        onChange={(value) => setCode(value ?? '')}
        beforeMount={handleBeforeMount}
        onMount={onEditorMount}
    />
);

CodeEditor.propTypes = {
    code: PropTypes.string.isRequired,
    setCode: PropTypes.func.isRequired,
    theme: PropTypes.oneOf(['light', 'dark']),
    language: PropTypes.oneOf(['js', 'ts']),
    onEditorMount: PropTypes.func
};

export default CodeEditor;
