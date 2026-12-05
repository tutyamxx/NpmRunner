import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import PropTypes from 'prop-types';
import { GitHubIcon } from './Icons';

const FEATURES = [
    { icon: '🔎', title: 'Try before you install', text: 'Test-drive any npm package in seconds, before it touches your project.' },
    { icon: '📖', title: 'Docs next to code', text: 'The package README is rendered beside the editor, and the editor smartly picks a code sample from it to start with.' },
    { icon: '⚡', title: 'Instant experiments', text: 'Prototype a snippet, poke at an API or reproduce a bug without any setup.' },
    { icon: '🧪', title: 'Compare packages', text: 'Jump between packages quickly to see how each one behaves.' },
    {
        icon: '🔒',
        title: 'Sandboxed runs',
        text: (
            <>
                Your code runs in an isolated{' '}
                <a href="https://www.w3schools.com/tags/tag_iframe.asp" target="_blank" rel="noreferrer" className="about-link">iframe</a>{' '}
                and its output lands in the console.
            </>
        )
    },
    { icon: '🎓', title: 'Learn by doing', text: 'Great for learning a library: edit the examples and see what changes.' }
];

const STEPS = [
    'Search for any npm package.',
    'Tweak the starter code taken from its README.',
    'Hit ▶ Run and watch the console.'
];

/**
 * Round "?" help button that opens a modal explaining what NpmRunner is useful for.
 * Rendered in a portal and styled with the theme variables, so it follows dark and light mode.
 * Closes only with the ✕ or Got it buttons (not Escape or a backdrop click), and returns focus to the trigger.
 *
 * @component
 * @param   {Object}      props
 * @param   {string}      props.repoUrl - GitHub repository URL shown as a link card
 * @returns {JSX.Element}               The trigger button and, when open, the modal
 */
const AboutModal = ({ repoUrl }) => {
    const [isOpen, setIsOpen] = useState(false);
    const triggerRef = useRef(null);
    const closeButtonRef = useRef(null);
    const titleId = useId();

    const closeModal = () => setIsOpen(false);

    useEffect(() => {
        if (!isOpen) {
            return;
        }

        const trigger = triggerRef.current;

        closeButtonRef.current?.focus();

        return () => trigger?.focus();
    }, [isOpen]);

    return (
        <>
            <button
                ref={triggerRef}
                type="button"
                className="about-trigger"
                aria-haspopup="dialog"
                aria-label="What is NpmRunner?"
                title="What is NpmRunner?"
                onClick={() => setIsOpen(true)}
            >
                ?
            </button>

            {isOpen && createPortal(
                <div className="about-overlay">
                    <div className="about-modal" role="dialog" aria-modal="true" aria-labelledby={titleId}>
                        <button ref={closeButtonRef} type="button" className="about-close" aria-label="Close" onClick={closeModal}>
                            ✕
                        </button>

                        <h2 id={titleId} className="about-title">📦 What is NpmRunner?</h2>
                        <p className="about-lead">
                            A browser 🏖️ sandbox for{' '}
                            <a href="https://www.npmjs.com" target="_blank" rel="noreferrer" className="about-link">npm</a>{' '}
                            packages. Search one, read its docs and run <strong>JavaScript</strong> or <strong>TypeScript</strong> with it instantly, no{' '}
                            <code className="about-code">npm install</code> needed.
                        </p>

                        <div className="about-grid">
                            {FEATURES.map(({ icon, title, text }) => (
                                <div key={title} className="about-card">
                                    <span className="about-card-icon" aria-hidden="true">{icon}</span>
                                    <div>
                                        <h3 className="about-card-title">{title}</h3>
                                        <p className="about-card-text">{text}</p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <h3 className="about-subtitle">How it works</h3>
                        <ol className="about-steps">
                            {STEPS.map((step) => <li key={step}>{step}</li>)}
                        </ol>

                        <a href={repoUrl} target="_blank" rel="noreferrer" className="about-repo">
                            <span className="about-repo-icon" aria-hidden="true"><GitHubIcon /></span>
                            <span className="about-repo-text">
                                <span className="about-repo-name">{repoUrl?.replace('https://github.com/', '')}</span>
                                <span className="about-repo-hint">Open source on GitHub, drop a ⭐ if you like it</span>
                            </span>
                            <span className="about-repo-arrow" aria-hidden="true">↗</span>
                        </a>

                        <button type="button" className="runner-action about-confirm" onClick={closeModal}>Got it</button>
                        <p className="about-note">Not affiliated with npm, Inc.</p>
                    </div>
                </div>,
                document.body
            )}
        </>
    );
};

AboutModal.propTypes = {
    repoUrl: PropTypes.string.isRequired
};

export default AboutModal;
