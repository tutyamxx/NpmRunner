import { useEffect, useEffectEvent, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import CodeEditor from './CodeEditor';
import { Spinner, GitHubIcon, ClockIcon, PackageIcon } from './Icons';
import { version } from '../../package.json';
import {
    useAutoHideNotification,
    useIframeListener,
    useInitialCodeUpdate
} from '../hooks/useRunnerEffects';
import { defaultPkg, repoUrl, authorUrl, runTimeoutMs } from '../utils/constants';
import { useTheme } from '../context/ThemeProvider';
import { buildImports } from '../utils/buildImports';
import { buildIframeSrcdoc } from '../utils/buildIframeSrcdoc';
import { transpileTs } from '../utils/transpileTs';
import { parse } from 'acorn';
import prettyMilliseconds from 'pretty-ms';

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

// --| Import sets that already finished building in this tab, so the browser serves them from its cache on the next run
const builtImportSets = new Set();

/**
 * Formats a build or run time for the console badge with pretty-ms: down to ns/µs under a second, `1.24s` style above.
 * A zero reading means the time was below the sandbox timer's ~0.1ms resolution, so it is shown as `<0.1ms`.
 *
 * @param   {number} durationMs - Run time in milliseconds
 * @returns {string}            E.g. `<0.1ms`, `400µs`, `182ms` or `1.24s`
 */
const formatDuration = (durationMs) => {
    if (durationMs === 0) {
        return '<0.1ms';
    }

    return prettyMilliseconds(durationMs, durationMs < 1000 ? { formatSubMilliseconds: true, unitCount: 1 } : { secondsDecimalDigits: 2 });
};

/**
 * Builds console lines for an acorn syntax error: the message, the offending line with a caret under the column, and a hint.
 *
 * @param   {Object}                           err    - The acorn error (has `message` and `loc: { line, column }`)
 * @param   {string}                           jsCode - The code that failed to parse
 * @param   {boolean}                          isTs   - Whether the editor is in TS mode
 * @returns {{ type: string, text: string }[]}        Log entries for the console
 */
const buildSyntaxErrorLogs = (err, jsCode, isTs) => {
    const { line, column } = err?.loc ?? {};
    const sourceLine = line ? jsCode?.split('\n')?.[line - 1] : null;
    const logs = [{ type: 'error', text: `❌ Syntax Error: ${err?.message}` }];

    if (sourceLine) {
        const prefix = `${line} | `;
        logs.push({ type: 'error', text: `${prefix}${sourceLine}\n${' '.repeat(prefix.length + (column ?? 0))}^` });
    }

    const looksLikeTs = !isTs && TS_SYNTAX_REGEX.test(jsCode ?? '');

    logs.push({
        type: 'error',
        text: looksLikeTs ? '💡 This looks like TypeScript. Switch the language to TS and run again.' : '💡 Check the marked line for a typo, a missing bracket or quote, or unsupported syntax.'
    });

    return logs;
};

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
    const consoleRef = useRef(null);

    // --| States XD
    const [logs, setLogs] = useState([]);
    const [notification, setNotification] = useState('');
    const [code, setCode] = useState(() => initialCode ?? `import mod from '${pkg}';\nconsole.log(mod);`);
    const [loading, setLoading] = useState(false);
    const [language, setLanguage] = useState(() => detectLanguage(initialCode ?? ''));
    const isTs = language === 'ts';

    // --| Drives the console glow: 'idle' | 'running' | 'success' | 'error'
    const [runOutcome, setRunOutcome] = useState('idle');
    const [wasLoading, setWasLoading] = useState(loading);
    const [runCount, setRunCount] = useState(0);
    const [runTimings, setRunTimings] = useState(null);
    const [isBuildCached, setIsBuildCached] = useState(false);
    const pendingImportLinesRef = useRef('');

    // --| Changing the key remounts the iframe, killing whatever is still running inside it
    const [iframeKey, setIframeKey] = useState(0);

    // --| When a run finishes via the iframe, pick success or error from the logged output
    if (loading !== wasLoading) {
        setWasLoading(loading);

        if (!loading && runOutcome === 'running') {
            setRunOutcome(logs.some((log) => log?.type === 'error') ? 'error' : 'success');
        }
    }

    // --| Theme related (global via ThemeProvider)
    const { theme, toggleTheme } = useTheme();
    const isDark = theme === 'dark';

    useAutoHideNotification(notification, setNotification);

    // --| Replay the console animation on every run, even when the class did not change (e.g. two syntax errors in a row).
    // --| Finished CSS animations are gone from getAnimations(), so restart by clearing the animation and forcing a reflow.
    useEffect(() => {
        const consoleElement = consoleRef.current;

        if (!runCount || !consoleElement) {
            return;
        }

        consoleElement.style.animation = 'none';
        void consoleElement.offsetWidth;
        consoleElement.style.animation = '';
    }, [runCount]);

    useIframeListener(setLogs, setLoading, iframeRef, setRunTimings);

    // --| Remember packages that loaded fine, so the next run with the same imports is flagged as cached
    useEffect(() => {
        const importLines = pendingImportLinesRef.current;
        const failedToLoad = logs.some((log) => log?.text === '[Package Error]');

        if (importLines && typeof runTimings?.buildMs === 'number' && !failedToLoad) {
            builtImportSets.add(importLines);
        }
    }, [runTimings, logs]);

    const stopStuckRun = useEffectEvent(() => {
        setIframeKey((key) => key + 1);
        setLogs((current) => [...current, { type: 'error', text: `Execution timed out after ${runTimeoutMs / 1000}s, the sandbox was stopped.` }]);
        setNotification('🏖️ Execution timed out');
        setLoading(false);
    });

    useEffect(() => {
        if (!loading) {
            return;
        }

        const timeoutId = setTimeout(() => stopStuckRun(), runTimeoutMs);

        return () => clearTimeout(timeoutId);
    }, [loading]);
    useInitialCodeUpdate(initialCode, code, setCode);

    /**
     * Copies a shareable sandbox URL for the current package to the clipboard.
     *
     * @returns {Promise<void>}
     */
    const sharePackageUrl = async () => {
        const shareUrl = `${window.location.origin}/sandbox/${encodeURIComponent(pkg)}`;

        try {
            await navigator.clipboard.writeText(shareUrl);
            setNotification('🔗 Package link copied!');
        } catch {
            setNotification(`🏖️ Could not copy link: ${shareUrl}`);
        }
    };

    const fail = (message) => {
        setNotification(`🏖️ ${message}`);
        setLoading(false);
        setRunOutcome('error');
    };

    // --| Validate plain JS and run it in the iframe, dynamically resolving ESM imports
    const execute = (jsCode) => {
        try {
            parse(jsCode, { ecmaVersion: 'latest', sourceType: 'module' });
        } catch (err) {
            setLogs(buildSyntaxErrorLogs(err, jsCode, isTs));
            fail(`Syntax Error: ${err?.message}`);

            return;
        }

        const { importLines, transformedCode } = buildImports(jsCode);
        pendingImportLinesRef.current = importLines?.trim() ?? '';
        setIsBuildCached(builtImportSets.has(pendingImportLinesRef.current));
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

    const clearConsole = () => {
        setLogs([]);
        setRunTimings(null);
    };

    const run = () => {
        clearConsole();
        setNotification('');
        setLoading(true);
        setRunOutcome('running');
        setRunCount((count) => count + 1);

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
            <div ref={consoleRef} className={`runner-console runner-console-${runOutcome}`}>
                <div className="runner-buttons">
                    <button onClick={run} disabled={loading} className="runner-action runner-button-run">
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

                    <button onClick={() => setCode('')} className="runner-action">📝 Clear Editor</button>
                    <button onClick={clearConsole} className="runner-action">🧹 Clear Console</button>
                    <button onClick={toggleTheme} className="runner-action">
                        {isDark ? '🌖 Light' : '🌘 Dark'} Theme
                    </button>
                    <button onClick={sharePackageUrl} className="runner-action" title={`Copy link to ${pkg}`}>🔗 Share</button>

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

                {!loading && (runTimings?.buildMs ?? runTimings?.runMs ?? null) !== null && (
                    <div className={`runner-run-time runner-run-time-${runOutcome}`} role="status">
                        {runTimings?.buildMs !== null && (
                            <span className="runner-run-time-part">
                                <PackageIcon /> Built in <strong>{formatDuration(runTimings.buildMs)}</strong>
                                {isBuildCached && <span className="runner-run-time-cached" title="Packages were already loaded in this tab">cached</span>}
                            </span>
                        )}
                        {runTimings?.runMs !== null && (
                            <span className="runner-run-time-part">
                                <ClockIcon /> Ran in <strong>{formatDuration(runTimings.runMs)}</strong>
                            </span>
                        )}
                    </div>
                )}

                {/* Footer */}
                <div className="runner-footer">
                    <div className="runner-footer-left">
                        <div>
                            📦 NpmRunner <strong>v{version}</strong> — Not affiliated with npm, Inc.
                        </div>
                        <div className="runner-footer-center">
                            ❤️ Made with love by{' '}
                            <a
                                href={authorUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="runner-footer-link"
                            >
                                tutyamxx
                            </a>
                        </div>
                    </div>

                    <div className="runner-footer-github">
                        <a
                            href={repoUrl}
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
                            href={commitHash ? `${repoUrl}/commit/${commitHash}` : '#'}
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
                    key={iframeKey}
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
