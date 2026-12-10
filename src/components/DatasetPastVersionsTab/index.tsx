import React, { useContext, useState } from 'react';
import axios from 'axios';
import qs from 'qs';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Spinner } from '@cmsgov/design-system';
import { ACAContext } from '../../utilities/ACAContext';
import { acaToParams } from '../../utilities/aca';
import { formatArchiveSize } from './formatArchiveSize';
import type { PastVersionsTabConfig } from '../../types/dataset';
import PastVersionsDownloadIcon from './icons/PastVersionsDownloadIcon';
import ChevronToggleIcon from './ChevronToggleIcon';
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
  const { startDate, emptyMessage, populatedMessage, archiveLink } = pastVersions;
  const { ACA } = useContext(ACAContext);
  const [collapsedYears, setCollapsedYears] = useState<string[]>([]);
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
      <h2 id="past-versions-heading" className="ds-text-heading--2xl">Past Versions</h2>
      <p className="dataset-past-versions__description">{populatedMessage ? populatedMessage(archiveLinkElement, startDate) : defaultPopulatedMessage}</p>
      {years.map((year) => {
        const isExpanded = !collapsedYears.includes(year);
        const panelId = `${year}-annual-files-panel`;
        const toggleId = `${year}-annual-files-toggle`;

        return (
          <div
            key={year}
            id={`${year}-annual-files`}
            className="toggle-block-container toggle-block dataset-past-versions__accordion"
          >
            <h3 className="toggle-block-title ds-text-heading--2xl">
              <button
                id={toggleId}
                type="button"
                aria-expanded={isExpanded}
                aria-controls={panelId}
                onClick={() => setCollapsedYears((current) => isExpanded
                  ? [...current, year]
                  : current.filter((item) => item !== year))}
              >
                <ChevronToggleIcon isExpanded={isExpanded} className="toggle-block-title-icon" />
                <span className="toggle-block-title-text">{year}</span>
              </button>
            </h3>
            <div
              id={panelId}
              className={`toggle-block-panel toggle-block-inner ${isExpanded ? 'open' : 'closed'}`}
              role="region"
              aria-labelledby={toggleId}
              hidden={!isExpanded}
            >
              <ul className="ds-u-padding-left--0">
                {groups[year].map((entry, index) => {
                  const file = entry.resource_files![0];
                  const fileType = getFileType(file);
                  const formattedDate = formatDate(entry.date);
                  const formattedSize = formatArchiveSize(entry.size || 0);
                  const sizeText = `${formattedSize.size} ${formattedSize.sizeLabel}`;
                  return (
                    <li key={`${entry.date}-${index}`} className="dataset-past-versions__entry ds-l-row ds-u-justify-content--between ds-u-padding-y--1">
                      <a className="dataset-past-versions__download-link" href={file} download aria-label={`Download ${formattedDate} version (${fileType}, ${sizeText})`}>
                        <PastVersionsDownloadIcon />
                        <span>{formattedDate}</span>
                      </a>
                      <div className="dataset-past-versions__metadata">
                        <span className="file-type">{fileType}</span>
                        <span className="bullet-point" aria-hidden="true">&bull;</span>
                        <span className="total-size">
                          {formattedSize.size}&nbsp;
                          <span className="size-unit">{formattedSize.sizeLabel}</span>
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        );
      })}
    </section>
  );
};

export default DatasetPastVersionsTab;
