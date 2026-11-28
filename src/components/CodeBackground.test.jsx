import { render } from '@testing-library/react';
import CodeBackground from './CodeBackground';

describe('🏖️ CodeBackground', () => {
    it('Renders a decorative backdrop hidden from assistive tech', () => {
        const { container } = render(<CodeBackground />);

        expect(container.firstChild).toHaveClass('code-bg');
        expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
    });

    it('Renders three layers with five columns each', () => {
        const { container } = render(<CodeBackground />);

        expect(container.querySelectorAll('.code-bg-layer')).toHaveLength(3);
        expect(container.querySelectorAll('.code-bg-column')).toHaveLength(15);
    });

    it('Duplicates the column text so the loop is seamless', () => {
        const { container } = render(<CodeBackground />);
        const text = container.querySelector('.code-bg-column').textContent;
        const half = text.length / 2;

        expect(text.slice(0, half)).toBe(text.slice(half));
    });

    it('Shuffles the snippet order between columns', () => {
        const { container } = render(<CodeBackground />);
        const columnTexts = [...container.querySelectorAll('.code-bg-column')].map((column) => column.textContent);

        expect(new Set(columnTexts).size).toBeGreaterThan(1);
    });
});
