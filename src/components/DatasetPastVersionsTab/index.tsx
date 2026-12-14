import React, { useContext } from 'react';
import axios from 'axios';
import qs from 'qs';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Spinner } from '@cmsgov/design-system';
import { ACAContext } from '../../utilities/ACAContext';
import { acaToParams } from '../../utilities/aca';
import { formatArchiveSize } from './formatArchiveSize';
import type { PastVersionsTabConfig } from '../../types/dataset';
import PastVersionsDownloadIcon from '../../assets/icons/pastversionsdownload';
import ToggleBlock from '../ToggleBlock';
import './DatasetPastVersionsTab.scss';

type ArchiveEntry = {
  date: string;
  resource_files?: string[];
  size?: string | number;
};
type Props = {
  id: string;
  rootUrl: string;
  isActive: boolean;
  pastVersions?: PastVersionsTabConfig;
};


const formatDate = (date: string): string => {
  const parsedDate = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsedDate.getTime())) return date;
  return new Intl.DateTimeFormat('en-US', {
    month: 'numeric', day: 'numeric', year: 'numeric', timeZone: 'UTC',
  }).format(parsedDate);
};

const getFileType = (file: string): string => {
  const path = file.split('?')[0];
  const extension = path.split('.').pop();
  return extension && extension !== path ? extension.toUpperCase() : '';
};

const DatasetPastVersionsTab = ({
  id, rootUrl, isActive, pastVersions = {},
}: Props) => {
  const { startDate, emptyMessage, populatedMessage, archiveLink, expandedIcon, collapsedIcon } = pastVersions;
  const { ACA } = useContext(ACAContext);
  const { data, isPending, error } = useQuery({
    queryKey: ['past-versions', id, rootUrl, ACA],
    queryFn: async () => {
      const params = qs.stringify(acaToParams({}, ACA), { arrayFormat: 'comma', encode: true });
      const separator = params ? '?' : '';
      const response = await axios.get(`${rootUrl.replace(/\/+$/, '')}/archive/individual/relative/identifier/${id}${separator}${params}`);
      return (response.data?.data || []) as ArchiveEntry[];
    },
    retry: false,
    enabled: isActive,
  });

  const entries = (data || [])
    .filter((entry) => Array.isArray(entry.resource_files) && entry.resource_files.length > 0)
    .sort((a, b) => b.date.localeCompare(a.date));
  const groups = entries.reduce<Record<string, ArchiveEntry[]>>((result, entry) => {
    const year = entry.date.slice(0, 4);
    result[year] = result[year] || [];
    result[year].push(entry);
    return result;
  }, {});
  const years = Object.keys(groups).sort((a, b) => b.localeCompare(a));

  const archiveLinkElement = archiveLink
    ? <Link to={archiveLink.url}>{archiveLink.label}</Link>
    : null;
  const defaultEmptyMessage = <>No past versions of this dataset are available yet.{startDate ? ` Archives began ${startDate}.` : ''}{archiveLinkElement && <> For more archives, see the {archiveLinkElement}.</>}</>;
  const defaultPopulatedMessage = <>This list shows past versions of this dataset{startDate ? `, starting ${startDate}` : ''}.{archiveLinkElement && <> For more archives, see the {archiveLinkElement}.</>}</>;

  if (!isActive) return null;
  if (isPending) return <Spinner aria-valuetext="Loading past versions" role="status" className="ds-u-margin--3" />;
  if (error) return <p role="alert">Past versions could not be loaded. Please try again later.</p>;

  if (!entries.length) {
    return (
      <section className="dataset-past-versions" aria-labelledby="past-versions-heading">
        <h2 id="past-versions-heading" className="ds-text-heading--2xl">Past Versions</h2>
        <p className="dataset-past-versions__description">{emptyMessage ? emptyMessage(archiveLinkElement, startDate) : defaultEmptyMessage}</p>
      </section>
    );
  }

  return (
    <section className="dataset-past-versions" aria-labelledby="past-versions-heading">
      <h2 className="ds-text-heading--2xl ds-u-margin-y--3">Past Versions</h2>
      <p className="ds-u-measure--wide ds-u-padding-left--0">{populatedMessage ? populatedMessage(archiveLinkElement, startDate) : defaultPopulatedMessage}</p>
      {years.map((year) => {
        const panelId = `${year}-annual-files-panel`;
        const toggleId = `${year}-annual-files-toggle`;

        return (
          <ToggleBlock
            key={year}
            customId={`${year}-annual-files`}
            toggleId={toggleId}
            panelId={panelId}
            panelRole="region"
            className="toggle-block dataset-past-versions__accordion"
            headingLevel={2}
            headingClasses="toggle-block-title ds-text-heading--2xl"
            title={<span className="toggle-block-title-text">{year}</span>}
            expandedIcon={expandedIcon}
            collapsedIcon={collapsedIcon}
          >
              <ul className="ds-u-margin--0 ds-l-col--12">
                {groups[year].map((entry, index) => {
                  const file = entry.resource_files![0];
                  const fileType = getFileType(file);
                  const formattedDate = formatDate(entry.date);
                  const formattedSize = formatArchiveSize(entry.size || 0);
                  const sizeText = `${formattedSize.size} ${formattedSize.sizeLabel}`;
                  return (
                    <li key={`${entry.date}-${index}`} className="dataset-past-versions__entry ds-l-row ds-u-justify-content--between ds-u-padding-y--2">
                      <a className="dataset-past-versions__download-link ds-u-display--flex ds-u-align-items--center" href={file} download aria-label={`Download ${formattedDate} version (${fileType}, ${sizeText})`}>
                        <PastVersionsDownloadIcon />
                        <span className="ds-u-padding-left--1">{formattedDate}</span>
                      </a>
                      <div className="ds-u-padding-x--1">
                        <span>{fileType}</span>
                        <span aria-hidden="true" className="ds-u-padding-x--1">&bull;</span>
                        <span>
                          {formattedSize.size}&nbsp;
                          <span>{formattedSize.sizeLabel}</span>
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
          </ToggleBlock>
        );
      })}
    </section>
  );
};

export default DatasetPastVersionsTab;
