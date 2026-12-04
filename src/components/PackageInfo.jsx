import PropTypes from 'prop-types';
import prettyBytes from 'pretty-bytes';
import { usePackageInfo } from '../hooks/usePackageInfo';
import { formatCompactNumber, formatShortDate } from '../utils/formatPackageInfo';

/**
 * Turns package info into the list of strip items, skipping missing values.
 *
 * @param   {Object}                                           packageInfo - Info from usePackageInfo
 * @returns {{ icon: string, label: string, value: string }[]}             Items to render
 */
const buildInfoItems = ({ version, weeklyDownloads, license, publishedAt, unpackedSize }) => [
    { icon: '🏷️', label: 'Latest version', value: version && `v${version}` },
    { icon: '⬇️', label: 'Weekly downloads', value: typeof weeklyDownloads === 'number' && `${formatCompactNumber(weeklyDownloads)}/week` },
    { icon: '⚖️', label: 'License', value: license },
    { icon: '🕒', label: 'Last published', value: publishedAt && formatShortDate(publishedAt) },
    { icon: '💾', label: 'Unpacked size', value: typeof unpackedSize === 'number' && prettyBytes(unpackedSize) }
].filter(({ value }) => value);

/**
 * Strip of quick facts about the current npm package, shown above its README.
 * Renders nothing until the info has loaded.
 *
 * @component
 * @param   {{ pkg: string }}    props - Component props
 * @returns {JSX.Element | null}       The info strip
 */
const PackageInfo = ({ pkg }) => {
    const packageInfo = usePackageInfo(pkg);
    const items = packageInfo ? buildInfoItems(packageInfo) : [];

    if (!items.length) {
        return null;
    }

    return (
        <ul className="package-info" aria-label="Package info">
            {items.map(({ icon, label, value }) => (
                <li key={label} className="package-info-item" title={label}>
                    <span aria-hidden="true">{icon}</span>
                    {value}
                </li>
            ))}
        </ul>
    );
};

PackageInfo.propTypes = {
    pkg: PropTypes.string.isRequired
};

export default PackageInfo;
