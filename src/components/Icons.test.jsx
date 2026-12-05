import { render } from '@testing-library/react';
import { Spinner, GitHubIcon, ClockIcon, PackageIcon, NpmLogo } from './Icons';

describe('🏖️ Icons', () => {
    it('Renders the spinner SVG inside the loader wrapper', () => {
        const { container } = render(<Spinner />);
        const svg = container.querySelector('.loader > svg.spinner');

        expect(svg).toBeInTheDocument();
        expect(svg).toHaveAttribute('viewBox', '0 0 24 24');
        expect(svg.querySelector('path')).toHaveAttribute('fill', '#e10600');
        expect(svg.querySelector('circle')).toHaveAttribute('r', '4.5');
    });

    it('Renders the GitHub icon at 14px using the current text colour', () => {
        const { container } = render(<GitHubIcon />);
        const svg = container.querySelector('svg');

        expect(svg).toHaveAttribute('width', '14');
        expect(svg).toHaveAttribute('height', '14');
        expect(svg).toHaveAttribute('fill', 'currentColor');
        expect(svg.querySelector('path')).toBeInTheDocument();
    });

    it('Renders a decorative clock icon using the current text colour', () => {
        const { container } = render(<ClockIcon />);
        const svg = container.querySelector('svg.clock-icon');

        expect(svg).toHaveAttribute('stroke', 'currentColor');
        expect(svg).toHaveAttribute('aria-hidden', 'true');
        expect(svg.querySelector('circle')).toBeInTheDocument();
        expect(svg.querySelector('path')).toHaveAttribute('d', 'M12 6.5V12l3.5 2.5');
    });

    it('Renders a decorative package icon using the current text colour', () => {
        const { container } = render(<PackageIcon />);
        const svg = container.querySelector('svg.package-icon');

        expect(svg).toHaveAttribute('stroke', 'currentColor');
        expect(svg).toHaveAttribute('aria-hidden', 'true');
        expect(svg.querySelectorAll('path')).toHaveLength(2);
    });

    it('Renders the npm logo with the wordmark and a default height of 14', () => {
        const { container, getByText } = render(<NpmLogo />);
        const svg = container.querySelector('svg');

        expect(svg).toHaveAttribute('height', '14');
        expect(svg.querySelector('rect')).toHaveAttribute('fill', '#CB3837');
        expect(getByText('npm')).toBeInTheDocument();
    });

    it('Applies a custom height to the npm logo', () => {
        const { container } = render(<NpmLogo height={8} />);

        expect(container.querySelector('svg')).toHaveAttribute('height', '8');
    });
});
