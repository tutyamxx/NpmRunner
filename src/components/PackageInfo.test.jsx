import { render, screen as rtlScreen } from '@testing-library/react';
import { vi } from 'vitest';
import PackageInfo from './PackageInfo';

const { usePackageInfoMock } = vi.hoisted(() => ({ usePackageInfoMock: vi.fn() }));

vi.mock('../hooks/usePackageInfo', () => ({ usePackageInfo: usePackageInfoMock }));

describe('🏖️ PackageInfo Component', () => {
    beforeEach(() => usePackageInfoMock.mockReset());

    it('Renders nothing while the info is loading', () => {
        usePackageInfoMock.mockReturnValue(null);

        const { container } = render(<PackageInfo pkg="test-package" />);

        expect(container).toBeEmptyDOMElement();
        expect(usePackageInfoMock).toHaveBeenCalledWith('test-package');
    });

    it('Renders every available fact', () => {
        usePackageInfoMock.mockReturnValue({
            version: '1.3.6',
            weeklyDownloads: 12345,
            license: 'MIT',
            publishedAt: '2026-09-22T16:40:41.971Z',
            unpackedSize: 12794
        });

        render(<PackageInfo pkg="test-package" />);

        expect(rtlScreen.getByTitle('Latest version')).toHaveTextContent('v1.3.6');
        expect(rtlScreen.getByTitle('Weekly downloads')).toHaveTextContent('12.3K/week');
        expect(rtlScreen.getByTitle('License')).toHaveTextContent('MIT');
        expect(rtlScreen.getByTitle('Last published')).toHaveTextContent('Sep 22, 2026');
        expect(rtlScreen.getByTitle('Unpacked size')).toHaveTextContent('12.8 kB');
    });

    it('Skips missing facts and keeps zero downloads', () => {
        usePackageInfoMock.mockReturnValue({
            version: '0.0.1',
            weeklyDownloads: 0,
            license: null,
            publishedAt: null,
            unpackedSize: null
        });

        render(<PackageInfo pkg="test-package" />);

        expect(rtlScreen.getAllByRole('listitem')).toHaveLength(2);
        expect(rtlScreen.getByTitle('Weekly downloads')).toHaveTextContent('0/week');
        expect(rtlScreen.queryByTitle('License')).not.toBeInTheDocument();
    });

    it('Renders nothing when no facts are available', () => {
        usePackageInfoMock.mockReturnValue({ version: null, weeklyDownloads: null, license: null, publishedAt: null, unpackedSize: null });

        const { container } = render(<PackageInfo pkg="test-package" />);

        expect(container).toBeEmptyDOMElement();
    });
});
