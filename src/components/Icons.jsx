import PropTypes from 'prop-types';

/**
 * Gear-shaped loading spinner shown inside the Run button while code is running.
 *
 * @component
 * @returns {JSX.Element} The spinner SVG
 */
export const Spinner = () => (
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

/**
 * GitHub mark icon, sized to sit inline with footer text.
 *
 * @component
 * @returns {JSX.Element} The GitHub SVG
 */
export const GitHubIcon = () => (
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
 * Clock icon for the console run-time badge, drawn with the current text colour.
 *
 * @component
 * @returns {JSX.Element} The clock SVG
 */
export const ClockIcon = () => (
    <svg
        className="clock-icon"
        width="13"
        height="13"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
    >
        <circle cx="12" cy="12" r="9.5" />
        <path d="M12 6.5V12l3.5 2.5" />
    </svg>
);

/**
 * Package (box) icon for the console build-time badge, drawn with the current text colour.
 *
 * @component
 * @returns {JSX.Element} The package SVG
 */
export const PackageIcon = () => (
    <svg
        className="package-icon"
        width="13"
        height="13"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
    >
        <path d="M21 8 12 3 3 8v8l9 5 9-5V8Z" />
        <path d="M3 8l9 5 9-5M12 13v8M7.5 5.5l9 5" />
    </svg>
);

/**
 * NpmLogo React component
 *
 * Renders a compact SVG badge for the official npm logo.
 * The badge is a red rectangle with the "npm" wordmark centered in white.
 * Height is adjustable via props while maintaining the aspect ratio.
 *
 * @param   {Object}      props             - Component props
 * @param   {number}      [props.height=14] - Height of the SVG in pixels. Width scales automatically to maintain aspect ratio.
 * @returns {JSX.Element}                   The SVG element representing the npm logo
 */
export const NpmLogo = ({ height = 14 }) => (
    <svg
        height={height}
        viewBox="0 0 72 20"
        xmlns="http://www.w3.org/2000/svg"
        style={{ display: 'block' }}
    >
        <rect width="72" height="20" rx="2" fill="#CB3837" />
        <text
            x="36"
            y="15"
            textAnchor="middle"
            fontSize="14"
            fontWeight="700"
            fill="#ffffff"
            fontFamily="Arial, Helvetica, sans-serif"
        >
            npm
        </text>
    </svg>
);

NpmLogo.propTypes = {
    height: PropTypes.number
};
