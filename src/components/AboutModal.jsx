import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const FEATURES = [
    { icon: '🔎', title: 'Try before you install', text: 'Test-drive any npm package in seconds, before it touches your project.' },
    { icon: '📖', title: 'Docs next to code', text: 'The package README is rendered beside the editor, and the editor smartly picks a code sample from it to start with.' },
    { icon: '⚡', title: 'Instant experiments', text: 'Prototype a snippet, poke at an API or reproduce a bug without any setup.' },
    { icon: '🧪', title: 'Compare packages', text: 'Jump between packages quickly to see how each one behaves.' },
    { icon: '🔒', title: 'Sandboxed runs', text: 'Your code runs in an isolated iframe and its output lands in the console.' },
    { icon: '🎓', title: 'Learn by doing', text: 'Great for learning a library: edit the examples and see what changes.' }
];

const STEPS = [
    'Search for any npm package.',
    'Tweak the starter code taken from its README.',
    'Hit ▶ Run and watch the console.'
];

const LIMITATIONS = [
    {
        id: 'node-apis',
        content: (
            <>
                Native Node APIs (<code className="about-code">fs</code>, <code className="about-code">path</code>,{' '}
                <code className="about-code">process</code>) are unavailable.
            </>
        )
    },
    {
        id: 'node-runtime',
        content: 'Some packages expect a Node runtime, so they may not work in the browser.'
    }
];

/**
 * Footer "About" button that opens a modal explaining what NpmRunner is useful for.
 * Rendered in a portal and styled with the theme variables, so it follows dark and light mode.
 * Closes with Escape, a backdrop click or the close buttons, and returns focus to the trigger.
 *
 * @component
 * @returns {JSX.Element} The trigger button and, when open, the modal
 */
const AboutModal = () => {
    const [isOpen, setIsOpen] = useState(false);
    const triggerRef = useRef(null);
    const closeButtonRef = useRef(null);
    const titleId = useId();

    const closeModal = () => setIsOpen(false);

    useEffect(() => {
        if (!isOpen) {
            return;
        }

        const onKeyDown = (keyEvent) => {
            if (keyEvent?.key === 'Escape') {
                setIsOpen(false);
            }
        };

        const trigger = triggerRef.current;

        document.addEventListener('keydown', onKeyDown);
        closeButtonRef.current?.focus();

        return () => {
            document.removeEventListener('keydown', onKeyDown);
            trigger?.focus();
        };
    }, [isOpen]);

    return (
        <>
            <button
                ref={triggerRef}
                type="button"
                className="runner-footer-link runner-footer-about"
                aria-haspopup="dialog"
                onClick={() => setIsOpen(true)}
            >
                About
            </button>

            {isOpen && createPortal(
                <div
                    className="about-overlay"
                    onMouseDown={(mouseEvent) => {
                        if (mouseEvent?.target === mouseEvent?.currentTarget) {
                            closeModal();
                        }
                    }}
                >
                    <div className="about-modal" role="dialog" aria-modal="true" aria-labelledby={titleId}>
                        <button ref={closeButtonRef} type="button" className="about-close" aria-label="Close" onClick={closeModal}>
                            ✕
                        </button>

                        <h2 id={titleId} className="about-title">📦 What is NpmRunner?</h2>
                        <p className="about-lead">
                            A browser playground for{' '}
                            <a href="https://www.npmjs.com" target="_blank" rel="noreferrer" className="about-link">npm</a>{' '}
                            packages. Search one, read its docs and run code with it instantly, no project and no{' '}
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

                        <h3 className="about-subtitle">Good to know</h3>
                        <ul className="about-limits">
                            {LIMITATIONS.map(({ id, content }) => <li key={id}><span>{content}</span></li>)}
                        </ul>

                        <button type="button" className="about-confirm" onClick={closeModal}>Got it</button>
                        <p className="about-note">Not affiliated with npm, Inc.</p>
                    </div>
                </div>,
                document.body
            )}
        </>
    );
};

export default AboutModal;
