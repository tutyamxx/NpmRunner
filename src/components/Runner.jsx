import { useRef, useState } from 'react';
import PropTypes from 'prop-types';
import CodeEditor from './CodeEditor';
import AboutModal from './AboutModal';
import { version } from '../../package.json';
import {
    useAutoHideNotification,
    useIframeListener,
    useInitialCodeUpdate,
    defaultPkg
} from '../hooks/useRunnerEffects';
import { useTheme } from '../context/ThemeProvider';
import { buildImports } from '../utils/buildImports';
import { buildIframeSrcdoc } from '../utils/buildIframeSrcdoc';
import { transpileTs } from '../utils/transpileTs';
import { parse } from 'acorn';

const REPO_URL = 'https://github.com/tutyamxx/NpmRunner';

// --| Options for the editor language switch
const LANGUAGES = [
    { id: 'js', label: 'JS', title: 'JavaScript' },
    { id: 'ts', label: 'TS', title: 'TypeScript' }
];

// --| TS-only syntax: type aliases/interfaces, primitive annotations, `as` casts, `import type`
const TS_SYNTAX_REGEX = /\b(?:interface|type)\s+[A-Za-z_$][\w$]*\s*[<={]|:\s*(?:string|number|boolean|any|unknown|void|never)\b|\bas\s+(?:const|[A-Z][\w$]*)\b|\bimport\s+type\b/;

/**
 * Picks the starting language for the editor: TS only when the code is not valid JS and has TS-only syntax.
 *
 * @param   {string}      code - Initial editor code
 * @returns {'js' | 'ts'}      The detected language
 */
const detectLanguage = (code = '') => {
    try {
        parse(code, { ecmaVersion: 'latest', sourceType: 'module' });

        return 'js';
    } catch {
        return TS_SYNTAX_REGEX.test(code) ? 'ts' : 'js';
    }
};

// --| Get Vercel deployment commit (constant for the whole build)
const commitHash = import.meta.env.VITE_COMMIT_SHA;

const Spinner = () => (
    <div className="loader">
        <svg className="spinner" viewBox="0 0 24 24" width="24" height="24">
            <path
                fill="#e10600"
                d="M20.5 13.5c.04-.5.07-1 .07-1.5s-.03-1-.07-1.5
                l2-1.6c.2-.16.25-.44.12-.67
                l-2.2-3.8a.5.5 0 00-.6-.22
                l-2.4 1a8.6 8.6 0 00-2.1-1.2
                l-.4-2.6A.5.5 0 0014.4 1h-4.8a.5.5 0 00-.5.42
                l-.4 2.6a8.6 8.6 0 00-2.1 1.2
                l-2.4-1a.5.5 0 00-.6.22
                l-2.2 3.8c-.13.23-.08.5.12.67
                l2 1.6c-.04.5-.07 1-.07 1.5s.03 1 .07 1.5
                l-2 1.6a.5.5 0 00-.12.67
                l2.2 3.8c.13.23.4.32.6.22
                l2.4-1c.64.5 1.35.9 2.1 1.2
                l.4 2.6c.05.24.26.42.5.42h4.8c.24 0 .45-.18.5-.42
                l.4-2.6c.75-.3 1.46-.7 2.1-1.2
                l2.4 1c.2.1.47 0 .6-.22
                l2.2-3.8a.5.5 0 00-.12-.67
                l-2-1.6z"
            />
            <circle cx="12" cy="12" r="4.5" fill="#ffffff" />
        </svg>
    </div>
);

const GitHubIcon = () => (
    <svg
        width="14"
        height="14"
        viewBox="0 0 16 16"
        fill="currentColor"
        style={{ verticalAlign: 'text-bottom', marginRight: '4px' }}
    >
        <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38
        0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52
        -.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07
        -1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12
        0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27
        1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15
        0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48
        0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8
        c0-4.42-3.58-8-8-8z" />
    </svg>
);

/**
 * Runner component: executes JS or TS code in an iframe,
 * dynamically loads imports via ESM, and displays logs.
 *
 * @param {Object} props
 * @param {string} [props.pkg]         - NPM package name (defaults to defaultPkg)
 * @param {string} [props.initialCode] - Optional initial code to pre-fill editor
 * @component
 */
const Runner = ({ pkg = defaultPkg, initialCode }) => {
    const iframeRef = useRef(null);

    // --| States XD
    const [logs, setLogs] = useState([]);
    const [notification, setNotification] = useState('');
    const [code, setCode] = useState(() => initialCode ?? `import mod from '${pkg}';\nconsole.log(mod);`);
    const [loading, setLoading] = useState(false);
    const [language, setLanguage] = useState(() => detectLanguage(initialCode ?? ''));
    const isTs = language === 'ts';

    // --| Theme related (global via ThemeProvider)
    const { theme, toggleTheme } = useTheme();
    const isDark = theme === 'dark';

    useAutoHideNotification(notification, setNotification);
    useIframeListener(setLogs, setLoading);
    useInitialCodeUpdate(initialCode, code, setCode);

    const fail = (message) => {
        setNotification(`🏖️ ${message}`);
        setLoading(false);
    };

    // --| Validate plain JS and run it in the iframe, dynamically resolving ESM imports
    const execute = (jsCode) => {
        try {
            parse(jsCode, { ecmaVersion: 'latest', sourceType: 'module' });
        } catch (err) {
            fail(`Syntax Error: ${err?.message}`);

            return;
        }

        const { importLines, transformedCode } = buildImports(jsCode);
        iframeRef.current.srcdoc = buildIframeSrcdoc(importLines, transformedCode);
    };

    // --| Strip TS types first, then run the resulting JS
    const runTypeScript = async () => {
        try {
            execute(await transpileTs(code));
        } catch (err) {
            fail(`TypeScript Error: ${err?.errors?.[0]?.text ?? err?.message}`);
        }
    };

    const run = () => {
        setLogs([]);
        setNotification('');
        setLoading(true);

        if (!code.trim()) {
            fail('Nothing to run!');

            return;
        }

        if (isTs) {
            runTypeScript();

            return;
        }

        execute(code);
    };

    return (
        <div className="runner-container">
            {/* Editor */}
            <div className="runner-editor">
                <CodeEditor
                    code={code}
                    setCode={setCode}
                    theme={theme}
                    language={language}
                    // eslint-disable-next-line no-console
                    onEditorMount={() => console.log('🏖️ ✅ Editor mounted!')}
                />
            </div>

            {/* Popup notification */}
            {notification && <div className="runner-notification">{notification}</div>}

            {/* Console */}
            <div className="runner-console">
                <div className="runner-buttons">
                    <button onClick={run} disabled={loading} className="runner-button-run">
                        {loading ? <Spinner /> : '▶ Run'}
                    </button>

                    <div className="runner-language-switch" role="group" aria-label="Language">
                        {LANGUAGES.map(({ id, label, title }) => (
                            <button
                                key={id}
                                data-language={id}
                                onClick={() => setLanguage(id)}
                                aria-pressed={language === id}
                                disabled={loading}
                                title={title}
                            >
                                {label}
                            </button>
                        ))}
                    </div>

                    <button onClick={() => setCode('')}>📝 Clear Editor</button>
                    <button onClick={() => setLogs([])}>🧹 Clear Console</button>
                    <button onClick={toggleTheme}>
                        {isDark ? '🌖 Light' : '🌘 Dark'} Theme
                    </button>

                    {loading && (
                        <div className="runner-loading-fancy-container">
                            <div className="runner-loading-fancy">
                                <div className="runner-loading-spinner"></div>
                                🛠️ Building bundle… please wait
                            </div>
                        </div>
                    )}
                </div>

                {/* Logs */}
                <pre className="runner-logs">
                    {logs.map((log, i) => (
                        <div
                            key={i}
                            className={`runner-log ${log?.type === 'error' ? 'runner-log-error' : ''}`}
                        >
                            {log?.text ?? ''}
                        </div>
                    ))}
                </pre>

                {/* Footer */}
                <div className="runner-footer">
                    <div className="runner-footer-left">
                        <div>
                            📦 NpmRunner <strong>v{version}</strong> — Not affiliated with npm, Inc.
                        </div>
                        <div className="runner-footer-center">
                            ❤️ Made with love by{' '}
                            <a
                                href="https://github.com/tutyamxx"
                                target="_blank"
                                rel="noreferrer"
                                className="runner-footer-link"
                            >
                                tutyamxx
                            </a>
                        </div>
                    </div>

                    <div className="runner-footer-github">
                        <AboutModal />
                        {' '}|{' '}
                        <a
                            href={REPO_URL}
                            target="_blank"
                            rel="noreferrer"
                            className="runner-footer-link"
                            aria-label="GitHub repository"
                        >
                            <GitHubIcon />
                            GitHub
                        </a>
                        {' '}|{' '}
                        <a
                            href={commitHash ? `${REPO_URL}/commit/${commitHash}` : '#'}
                            onClick={(e) => {
                                if (!commitHash) {
                                    e.preventDefault();
                                    window.location.reload();
                                }
                            }}
                            target={commitHash ? '_blank' : null}
                            rel="noreferrer"
                            className="runner-footer-link-commit"
                        >
                            <strong>({commitHash?.slice(0, 7) || 'local'})</strong>
                        </a>
                    </div>
                </div>

                <iframe
                    ref={iframeRef}
                    id="runner-iframe"
                    title="Runner Iframe"
                    sandbox="allow-scripts"
                    style={{ display: 'none' }}
                    aria-hidden="true"
                />
            </div>
        </div>
    );
};

Runner.propTypes = {
    pkg: PropTypes.string,
    initialCode: PropTypes.string
};

export default Runner;
