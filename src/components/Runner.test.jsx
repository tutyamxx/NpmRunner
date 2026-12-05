import { render, screen as rtlScreen, fireEvent, waitFor, act } from '@testing-library/react';
import { vi } from 'vitest';
import Runner from './Runner';
import { ThemeProvider } from '../context/ThemeProvider';

const { transpileTsMock } = vi.hoisted(() => ({ transpileTsMock: vi.fn() }));

vi.mock('../utils/transpileTs', () => ({ transpileTs: transpileTsMock }));

vi.mock('@monaco-editor/react', () => ({
    default: ({ value, onChange }) => (
        <textarea
            data-testid="monaco-editor"
            value={value}
            onChange={(e) => onChange(e.target.value)}
        />
    )
}));

// --| Wrapper helper
const renderWithTheme = (ui) => render(<ThemeProvider>{ui}</ThemeProvider>);

// --| Simulate a message posted by the sandbox iframe (or a custom source)
const postFromIframe = (data, source = document.getElementById('runner-iframe')?.contentWindow) => fireEvent(window, new MessageEvent('message', { data, source }));

describe('🏖️ Runner Component', () => {
    beforeEach(() => {
        vi.restoreAllMocks();
        transpileTsMock.mockReset();
    });

    it('Renders editor with initial code', () => {
        renderWithTheme(<Runner pkg="test-package" initialCode="console.log('hi')" />);
        expect(rtlScreen.getByTestId('monaco-editor')).toHaveValue('console.log(\'hi\')');
    });

    it('Shows error notification if code is empty and Run is pressed', () => {
        renderWithTheme(<Runner pkg="test-package" initialCode="" />);

        const runButton = rtlScreen.getByRole('button', { name: /run/i });
        fireEvent.click(runButton);

        expect(rtlScreen.getByText(/nothing to run/i)).toBeInTheDocument();
        expect(runButton).not.toBeDisabled();
    });

    it('Disables Run button while code is running', () => {
        renderWithTheme(<Runner pkg="test-package" initialCode="console.log('hi')" />);
        const runButton = rtlScreen.getByRole('button', { name: /run/i });

        fireEvent.click(runButton);
        expect(runButton).toBeDisabled();

        const spinner = runButton.querySelector('svg');
        expect(spinner).toBeInTheDocument();

        // --| Simulate iframe sending 'done' message
        postFromIframe({ type: 'done' });
        expect(runButton).not.toBeDisabled();
        expect(runButton).toHaveTextContent(/run/i);
    });

    it('Clears editor when Clear Editor is clicked', () => {
        renderWithTheme(<Runner pkg="test-package" initialCode="console.log('hi')" />);
        fireEvent.click(rtlScreen.getByText(/clear editor/i));
        expect(rtlScreen.getByTestId('monaco-editor')).toHaveValue('');
    });

    it('Clears console when Clear Console is clicked', () => {
        renderWithTheme(<Runner pkg="test-package" initialCode="console.log('hi')" />);

        const runButton = rtlScreen.getByRole('button', { name: /run/i });
        fireEvent.click(runButton);

        postFromIframe({ type: 'log', args: ['hi'] });
        expect(document.querySelector('.runner-logs')).toHaveTextContent(/hi/i);

        fireEvent.click(rtlScreen.getByRole('button', { name: /clear console/i }));
        expect(document.querySelector('.runner-logs')).toBeEmptyDOMElement();
    });

    it('Stops a run that never finishes and resets the sandbox iframe', () => {
        vi.useFakeTimers();

        try {
            renderWithTheme(<Runner pkg="test-package" initialCode="while (true) {}" />);
            const runButton = rtlScreen.getByRole('button', { name: /run/i });
            const originalIframe = document.getElementById('runner-iframe');

            fireEvent.click(runButton);
            expect(runButton).toBeDisabled();

            act(() => vi.advanceTimersByTime(14999));
            expect(runButton).toBeDisabled();

            act(() => vi.advanceTimersByTime(1));
            expect(runButton).not.toBeDisabled();
            expect(document.querySelector('.runner-logs')).toHaveTextContent(/timed out after 15s/i);
            expect(document.querySelector('.runner-console')).toHaveClass('runner-console-error');
            expect(document.getElementById('runner-iframe')).not.toBe(originalIframe);
        } finally {
            vi.useRealTimers();
        }
    });

    it('Does not time out a run that finished in time', () => {
        vi.useFakeTimers();

        try {
            renderWithTheme(<Runner pkg="test-package" initialCode="console.log('hi')" />);
            fireEvent.click(rtlScreen.getByRole('button', { name: /run/i }));
            postFromIframe({ type: 'done' });

            act(() => vi.advanceTimersByTime(20000));
            expect(document.querySelector('.runner-logs')).not.toHaveTextContent(/timed out/i);
        } finally {
            vi.useRealTimers();
        }
    });

    it.each([
        [{ buildMs: 1240, durationMs: 182.4 }, ['Built in 1.24s', 'Ran in 182ms']],
        [{ buildMs: null, durationMs: 0.4 }, ['Ran in 400µs']],
        [{ buildMs: null, durationMs: 0.0005 }, ['Ran in 500ns']],
        [{ buildMs: null, durationMs: 0 }, ['Ran in <0.1ms']],
        [{ buildMs: 300, durationMs: null }, ['Built in 300ms']]
    ])('Shows the build and run time badge for %o', (timings, labels) => {
        renderWithTheme(<Runner pkg="test-package" initialCode="console.log('hi')" />);
        fireEvent.click(rtlScreen.getByRole('button', { name: /run/i }));

        expect(rtlScreen.queryByRole('status')).not.toBeInTheDocument();

        postFromIframe({ type: 'done', ...timings });

        const badge = rtlScreen.getByRole('status');
        const parts = [...badge.querySelectorAll('.runner-run-time-part')].map((part) => part.textContent.trim());

        expect(parts).toEqual(labels);
        expect(badge).toHaveClass('runner-run-time-success');
        expect(badge.querySelectorAll('svg')).toHaveLength(labels.length);
    });

    it('Flags the build as cached when the same packages already loaded in this tab', () => {
        renderWithTheme(<Runner pkg="cache-test-package" initialCode={'import lib from \'cache-test-package\';\nconsole.log(lib);'} />);
        const runButton = rtlScreen.getByRole('button', { name: /run/i });

        fireEvent.click(runButton);
        postFromIframe({ type: 'done', buildMs: 400, durationMs: 1 });
        expect(rtlScreen.getByRole('status')).not.toHaveTextContent(/cached/i);

        fireEvent.click(runButton);
        postFromIframe({ type: 'done', buildMs: 3, durationMs: 1 });
        const badge = rtlScreen.getByRole('status');
        expect(badge).toHaveTextContent(/Built in 3ms/i);
        expect(badge.querySelector('.runner-run-time-cached')).toHaveTextContent('cached');
    });

    it('Does not flag a build as cached when the package failed to load', () => {
        renderWithTheme(<Runner pkg="broken-test-package" initialCode={'import lib from \'broken-test-package\';\nconsole.log(lib);'} />);
        const runButton = rtlScreen.getByRole('button', { name: /run/i });

        fireEvent.click(runButton);
        postFromIframe({ type: 'error', args: ['[Package Error]', 'broken-test-package'] });
        postFromIframe({ type: 'done', buildMs: 400, durationMs: 1 });

        fireEvent.click(runButton);
        postFromIframe({ type: 'done', buildMs: 380, durationMs: 1 });
        expect(rtlScreen.getByRole('status')).not.toHaveTextContent(/cached/i);
    });

    it('Shows no timing badge when the sandbox reports no timings', () => {
        renderWithTheme(<Runner pkg="test-package" initialCode="console.log('hi')" />);
        fireEvent.click(rtlScreen.getByRole('button', { name: /run/i }));

        postFromIframe({ type: 'done' });
        expect(rtlScreen.queryByRole('status')).not.toBeInTheDocument();
    });

    it('Colours the run time badge red when the run logged an error and hides it on Clear Console', () => {
        renderWithTheme(<Runner pkg="test-package" initialCode="console.log('hi')" />);
        fireEvent.click(rtlScreen.getByRole('button', { name: /run/i }));

        postFromIframe({ type: 'error', args: ['boom'] });
        postFromIframe({ type: 'done', durationMs: 50 });
        expect(rtlScreen.getByRole('status')).toHaveClass('runner-run-time-error');

        fireEvent.click(rtlScreen.getByRole('button', { name: /clear console/i }));
        expect(rtlScreen.queryByRole('status')).not.toBeInTheDocument();
    });

    it('Hides the previous run time while a new run is in progress', () => {
        renderWithTheme(<Runner pkg="test-package" initialCode="console.log('hi')" />);
        const runButton = rtlScreen.getByRole('button', { name: /run/i });

        fireEvent.click(runButton);
        postFromIframe({ type: 'done', durationMs: 10 });
        expect(rtlScreen.getByRole('status')).toBeInTheDocument();

        fireEvent.click(runButton);
        expect(rtlScreen.queryByRole('status')).not.toBeInTheDocument();
    });

    it('Ignores console messages that do not come from the sandbox iframe', () => {
        renderWithTheme(<Runner pkg="test-package" initialCode="console.log('hi')" />);
        const runButton = rtlScreen.getByRole('button', { name: /run/i });
        fireEvent.click(runButton);

        postFromIframe({ type: 'log', args: ['spoofed'] }, window);
        postFromIframe({ type: 'done' }, null);

        expect(document.querySelector('.runner-logs')).toBeEmptyDOMElement();
        expect(runButton).toBeDisabled();
    });

    it.each([
        ['test-package', '/sandbox/test-package'],
        ['@scope/pkg', '/sandbox/%40scope%2Fpkg']
    ])('Copies the share URL for %s and shows a notification', async (pkg, path) => {
        const writeText = vi.fn().mockResolvedValue();
        Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
        renderWithTheme(<Runner pkg={pkg} initialCode="console.log('hi')" />);

        fireEvent.click(rtlScreen.getByRole('button', { name: /share/i }));

        expect(writeText).toHaveBeenCalledWith(`${window.location.origin}${path}`);
        expect(await rtlScreen.findByText(/package link copied/i)).toBeInTheDocument();
    });

    it('Shows the share URL in a notification if copying fails', async () => {
        const writeText = vi.fn().mockRejectedValue(new Error('denied'));
        Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
        renderWithTheme(<Runner pkg="test-package" initialCode="console.log('hi')" />);

        fireEvent.click(rtlScreen.getByRole('button', { name: /share/i }));

        expect(await rtlScreen.findByText(/could not copy link: .*\/sandbox\/test-package/i)).toBeInTheDocument();
    });

    it('Toggles theme when Light Theme button is clicked', () => {
        renderWithTheme(<Runner pkg="test-package" initialCode="console.log('hi')" />);

        const themeButton = rtlScreen.getByRole('button', { name: /light theme/i });
        fireEvent.click(themeButton);
        expect(document.body.className).toMatch(/light/i);
    });

    it('Does not crash if Run is pressed with valid code', async () => {
        renderWithTheme(<Runner pkg="test-package" initialCode="console.log('hi')" />);

        const runButton = rtlScreen.getByRole('button', { name: /run/i });
        fireEvent.click(runButton);

        const logsContainer = document.querySelector('.runner-logs');
        expect(logsContainer).toBeInTheDocument();

        postFromIframe({ type: 'log', args: ['hi'] });
        await waitFor(() => expect(logsContainer).toHaveTextContent(/hi/i));
    });

    it('Shows spinner while code is running', async () => {
        renderWithTheme(<Runner pkg="test-package" initialCode="console.log('hi')" />);
        const runButton = rtlScreen.getByRole('button', { name: /run/i });

        fireEvent.click(runButton);
        expect(runButton).toBeDisabled();

        const spinner = runButton.querySelector('svg');
        expect(spinner).toBeInTheDocument();

        postFromIframe({ type: 'done' });

        await waitFor(() => {
            const spinnerCheck = runButton.querySelector('svg');
            expect(spinnerCheck).toBeNull();
        });

        expect(runButton).not.toBeDisabled();
        expect(runButton).toHaveTextContent('▶ Run');
    });

    it('Pulses the console while running and flashes success when done without errors', () => {
        renderWithTheme(<Runner pkg="test-package" initialCode="console.log('hi')" />);
        const consolePanel = document.querySelector('.runner-console');

        expect(consolePanel).toHaveClass('runner-console-idle');

        fireEvent.click(rtlScreen.getByRole('button', { name: /run/i }));
        expect(consolePanel).toHaveClass('runner-console-running');

        postFromIframe({ type: 'log', args: ['hi'] });
        postFromIframe({ type: 'done' });
        expect(consolePanel).toHaveClass('runner-console-success');
    });

    it('Flashes error when the run logged an error', () => {
        renderWithTheme(<Runner pkg="test-package" initialCode="console.log('hi')" />);

        fireEvent.click(rtlScreen.getByRole('button', { name: /run/i }));
        postFromIframe({ type: 'error', args: ['boom'] });
        postFromIframe({ type: 'done' });

        expect(document.querySelector('.runner-console')).toHaveClass('runner-console-error');
    });

    it('Flashes error when the code fails before running', () => {
        renderWithTheme(<Runner pkg="test-package" initialCode="!!invalid code!!" />);

        fireEvent.click(rtlScreen.getByRole('button', { name: /run/i }));

        expect(document.querySelector('.runner-console')).toHaveClass('runner-console-error');
    });

    it('Replays the console animation when the same failure happens twice in a row', () => {
        renderWithTheme(<Runner pkg="test-package" initialCode="!!invalid code!!" />);
        const consolePanel = document.querySelector('.runner-console');
        const animationValues = [];
        const animationSetter = vi.fn((value) => animationValues.push(value));

        Object.defineProperty(consolePanel.style, 'animation', { set: animationSetter, get: () => '', configurable: true });

        const runButton = rtlScreen.getByRole('button', { name: /run/i });
        fireEvent.click(runButton);
        fireEvent.click(runButton);

        expect(consolePanel).toHaveClass('runner-console-error');
        expect(animationValues).toEqual(['none', '', 'none', '']);
    });

    it('Flashes error when transpiling fails after the run started', async () => {
        transpileTsMock.mockRejectedValue(new Error('wasm failed'));
        renderWithTheme(<Runner pkg="test-package" initialCode="let broken value" />);

        fireEvent.click(rtlScreen.getByRole('button', { name: 'TS' }));
        fireEvent.click(rtlScreen.getByRole('button', { name: /run/i }));

        await waitFor(() => expect(document.querySelector('.runner-console')).toHaveClass('runner-console-error'));
    });

    it('Uses defaultPkg when pkg prop is not provided', () => {
        renderWithTheme(<Runner initialCode="console.log('hi')" />);
        expect(rtlScreen.getByTestId('monaco-editor')).toHaveValue('console.log(\'hi\')');

        const runButton = rtlScreen.getByRole('button', { name: /run/i });
        fireEvent.click(runButton);
        expect(document.querySelector('.runner-logs')).toBeInTheDocument();
    });

    it('Uses default initial code when initialCode is not provided', () => {
        renderWithTheme(<Runner pkg="my-pkg" />);

        const editor = rtlScreen.getByTestId('monaco-editor');
        expect(editor).toHaveValue('import mod from \'my-pkg\';\nconsole.log(mod);');
    });

    it('Shows a notification and stops loading if user code has a syntax error', () => {
        renderWithTheme(<Runner pkg="test-package" initialCode="!!invalid code!!" />);

        const runButton = rtlScreen.getByRole('button', { name: /run/i });
        fireEvent.click(runButton);

        expect(document.querySelector('.runner-notification')).toHaveTextContent(/Syntax Error:/i);
        expect(runButton).not.toBeDisabled();
    });

    it('Logs the syntax error, the marked line and a hint to the console', () => {
        renderWithTheme(<Runner pkg="test-package" initialCode={'const first = 1;\nconst total = ;'} />);

        fireEvent.click(rtlScreen.getByRole('button', { name: /run/i }));

        const logs = document.querySelector('.runner-logs');
        expect(logs).toHaveTextContent(/❌ Syntax Error: Unexpected token \(2:14\)/);
        expect(logs).toHaveTextContent('2 | const total = ;');
        expect(logs).toHaveTextContent(/Check the marked line/);
        expect(logs.querySelectorAll('.runner-log-error')).toHaveLength(3);
    });

    it('Hints to switch to TS when TS code fails to parse in JS mode', () => {
        renderWithTheme(<Runner pkg="test-package" initialCode="const total: number = 1;" />);

        fireEvent.click(rtlScreen.getByRole('button', { name: 'JS' }));
        fireEvent.click(rtlScreen.getByRole('button', { name: /run/i }));

        expect(document.querySelector('.runner-logs')).toHaveTextContent(/This looks like TypeScript/);
    });

    it('Shows fancy "Building bundle" message while code is running', async () => {
        renderWithTheme(<Runner pkg="test-package" initialCode="console.log('hi');" />);

        const runButton = rtlScreen.getByRole('button', { name: /run/i });
        fireEvent.click(runButton);

        const fancyMessage = document.querySelector('.runner-loading-fancy-container');
        expect(fancyMessage).toBeInTheDocument();
        expect(fancyMessage).toHaveTextContent(/building bundle/i);
    });

    it('Defaults the language switch to JS', () => {
        renderWithTheme(<Runner pkg="test-package" initialCode="console.log('hi')" />);

        expect(rtlScreen.getByRole('button', { name: 'JS' })).toHaveAttribute('aria-pressed', 'true');
        expect(rtlScreen.getByRole('button', { name: 'TS' })).toHaveAttribute('aria-pressed', 'false');
    });

    it.each([
        ['TS', 'const total: number = 1;\nconsole.log(total);'],
        ['TS', 'interface User {\n  id: number;\n}'],
        ['JS', 'const total = 1;\nconsole.log(total);'],
        ['JS', '!!invalid code!!']
    ])('Selects %s on load for %j', (expectedLanguage, initialCode) => {
        renderWithTheme(<Runner pkg="test-package" initialCode={initialCode} />);

        expect(rtlScreen.getByRole('button', { name: expectedLanguage })).toHaveAttribute('aria-pressed', 'true');
    });

    it('Switches the language when TS is clicked', () => {
        renderWithTheme(<Runner pkg="test-package" initialCode="console.log('hi')" />);

        fireEvent.click(rtlScreen.getByRole('button', { name: 'TS' }));

        expect(rtlScreen.getByRole('button', { name: 'TS' })).toHaveAttribute('aria-pressed', 'true');
        expect(rtlScreen.getByRole('button', { name: 'JS' })).toHaveAttribute('aria-pressed', 'false');
    });

    it('Disables the language switch while code is running', () => {
        renderWithTheme(<Runner pkg="test-package" initialCode="console.log('hi')" />);

        fireEvent.click(rtlScreen.getByRole('button', { name: /run/i }));

        expect(rtlScreen.getByRole('button', { name: 'JS' })).toBeDisabled();
        expect(rtlScreen.getByRole('button', { name: 'TS' })).toBeDisabled();
    });

    it('Does not transpile code in JS mode', () => {
        renderWithTheme(<Runner pkg="test-package" initialCode="console.log('hi')" />);

        fireEvent.click(rtlScreen.getByRole('button', { name: /run/i }));

        expect(transpileTsMock).not.toHaveBeenCalled();
    });

    it('Transpiles TS code before running it in the iframe', async () => {
        const tsCode = 'const total: number = 1;\nconsole.log(total);';
        transpileTsMock.mockResolvedValue('const total = 1;\nconsole.log(total);\n');
        renderWithTheme(<Runner pkg="test-package" initialCode={tsCode} />);

        fireEvent.click(rtlScreen.getByRole('button', { name: 'TS' }));
        fireEvent.click(rtlScreen.getByRole('button', { name: /run/i }));

        expect(transpileTsMock).toHaveBeenCalledWith(tsCode);
        await waitFor(() => expect(document.getElementById('runner-iframe').srcdoc).toContain('const total = 1;'));
    });

    it.each([
        ['an esbuild error', { errors: [{ text: 'Expected ";"' }] }, /TypeScript Error: Expected ";"/],
        ['a generic error', new Error('wasm failed'), /TypeScript Error: wasm failed/]
    ])('Shows a notification and stops loading if transpiling fails with %s', async (_, error, message) => {
        transpileTsMock.mockRejectedValue(error);
        renderWithTheme(<Runner pkg="test-package" initialCode="let broken value" />);

        fireEvent.click(rtlScreen.getByRole('button', { name: 'TS' }));

        const runButton = rtlScreen.getByRole('button', { name: /run/i });
        fireEvent.click(runButton);

        expect(await rtlScreen.findByText(message)).toBeInTheDocument();
        expect(runButton).not.toBeDisabled();
    });
});
