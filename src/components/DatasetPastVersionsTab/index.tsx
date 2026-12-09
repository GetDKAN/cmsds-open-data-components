import React, { useContext, useState } from 'react';
import type { ReactNode } from 'react';
import axios from 'axios';
import qs from 'qs';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Accordion, AccordionItem, Spinner } from '@cmsgov/design-system';
import { ACAContext } from '../../utilities/ACAContext';
import { acaToParams } from '../../utilities/aca';
import { formatArchiveSize } from './formatArchiveSize';
import PastVersionsDownloadIcon from './icons/PastVersionsDownloadIcon';
import ChevronRightIcon from '../../assets/icons/chevronright';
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
  startDate?: string;
  emptyMessage?: (archiveLink: ReactNode | null, startDate?: string) => ReactNode;
  populatedMessage?: (archiveLink: ReactNode | null, startDate?: string) => ReactNode;
  archiveLinkUrl?: string;
  archiveLinkLabel?: string;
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
  id, rootUrl, isActive, startDate, emptyMessage, populatedMessage, archiveLinkUrl, archiveLinkLabel,
}: Props) => {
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

  const archiveLink = archiveLinkUrl && archiveLinkLabel
    ? <Link to={archiveLinkUrl}>{archiveLinkLabel}</Link>
    : null;
  const defaultEmptyMessage = <>No past versions of this dataset are available yet.{startDate ? ` Archives began ${startDate}.` : ''}{archiveLink && <> For more archives, see the {archiveLink}.</>}</>;
  const defaultPopulatedMessage = <>This list shows past versions of this dataset{startDate ? `, starting ${startDate}` : ''}.{archiveLink && <> For more archives, see the {archiveLink}.</>}</>;

  if (!isActive) return null;
  if (isPending) return <Spinner aria-valuetext="Loading past versions" role="status" className="ds-u-margin--3" />;
  if (error) return <p role="alert">Past versions could not be loaded. Please try again later.</p>;

  if (!entries.length) {
    return (
      <section className="dataset-past-versions" aria-labelledby="past-versions-heading">
        <h2 id="past-versions-heading" className="ds-text-heading--2xl">Past Versions</h2>
        <p className="dataset-past-versions__description">{emptyMessage ? emptyMessage(archiveLink, startDate) : defaultEmptyMessage}</p>
      </section>
    );
  }

  return (
    <section className="dataset-past-versions" aria-labelledby="past-versions-heading">
      <h2 id="past-versions-heading" className="ds-text-heading--2xl">Past Versions</h2>
      <p className="dataset-past-versions__description">{populatedMessage ? populatedMessage(archiveLink, startDate) : defaultPopulatedMessage}</p>
      {years.map((year) => {
        const isExpanded = !collapsedYears.includes(year);
        return (
          <Accordion key={year} className="dataset-past-versions__accordion">
            <AccordionItem
              heading={year}
              isControlledOpen={isExpanded}
              onChange={() => setCollapsedYears((current) => isExpanded
                ? [...current, year]
                : current.filter((item) => item !== year))}
              openIconComponent={ChevronRightIcon}
              closeIconComponent={ChevronRightIcon}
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
                      <span className="dataset-past-versions__metadata">
                        <span>{fileType}</span>
                        <span className="dataset-past-versions__metadata-separator" aria-hidden="true">·</span>
                        <span>{sizeText}</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </AccordionItem>
          </Accordion>
        );
      })}
    </section>
  );
};

export default DatasetPastVersionsTab;
