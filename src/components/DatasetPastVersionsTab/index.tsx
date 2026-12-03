import React, { useContext, useState } from 'react';
import axios from 'axios';
import qs from 'qs';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Accordion, AccordionItem, Spinner } from '@cmsgov/design-system';
import { ACAContext } from '../../utilities/ACAContext';
import { acaToParams } from '../../utilities/aca';
import { Topic, Theme } from '../../types/dataset';
import { formatArchiveSize } from './formatArchiveSize';

type ArchiveEntry = {
  date: string;
  resource_files?: string[];
  size?: string | number;
};
type Props = {
  id: string;
  rootUrl: string;
  theme: Array<string | Theme>;
  topicDetails: Array<Topic>;
  isActive: boolean;
  startDate?: string;
};

export const PAST_VERSIONS_START_DATE = 'July 1, 2026';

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
  id, rootUrl, theme, topicDetails, isActive, startDate = PAST_VERSIONS_START_DATE,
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

  const firstTheme = theme[0];
  const themeName = typeof firstTheme === 'string' ? firstTheme : firstTheme?.data;
  const themeID = typeof firstTheme === 'string' ? undefined : firstTheme?.identifier;
  const topic = topicDetails.find((item) =>
    (item.title !== undefined && item.title === themeName) || (themeID !== undefined && item.identifier === themeID),
  );
  const topicArchivesUrl = topic ? `/archived-data/${topic.url}` : undefined;
  const topicArchivesLink = topic && topicArchivesUrl ? (
    <Link to={topicArchivesUrl}>{topic.title || themeName} topic archives</Link>
  ) : <>{themeName || 'topic'} topic archives</>;

  if (!isActive) return null;
  if (isPending) return <Spinner aria-valuetext="Loading past versions" role="status" className="ds-u-margin--3" />;
  if (error) return <p role="alert">Past versions could not be loaded. Please try again later.</p>;

  if (!entries.length) {
    return (
      <section aria-labelledby="past-versions-heading">
        <h2 id="past-versions-heading" className="ds-text-heading--2xl">Past Versions</h2>
        <p>No past versions of this dataset are available yet. Archives began {startDate}. For older snapshots of this dataset, or snapshots of other datasets in this topic, see the {topicArchivesLink}.</p>
      </section>
    );
  }

  return (
    <section aria-labelledby="past-versions-heading">
      <h2 id="past-versions-heading" className="ds-text-heading--2xl">Past Versions</h2>
      <p>This list shows past versions of this dataset, starting {startDate}. For older snapshots from before that date, or snapshots of other datasets in this topic, see the {topicArchivesLink}.</p>
      {years.map((year) => {
        const isExpanded = !collapsedYears.includes(year);
        return (
          <Accordion key={year} bordered>
            <AccordionItem
              heading={year}
              isControlledOpen={isExpanded}
              onChange={() => setCollapsedYears((current) => isExpanded
                ? [...current, year]
                : current.filter((item) => item !== year))}
            >
              <ul className="ds-u-padding-left--0">
                {groups[year].map((entry, index) => {
                  const file = entry.resource_files![0];
                  const fileType = getFileType(file);
                  const formattedDate = formatDate(entry.date);
                  const formattedSize = formatArchiveSize(entry.size || 0);
                  return (
                    <li key={`${entry.date}-${index}`} className="ds-l-row ds-u-justify-content--between ds-u-padding-y--1">
                      <a href={file} download aria-label={`Download ${formattedDate} version (${fileType}, ${formattedSize})`}>{formattedDate}</a>
                      <span>{fileType} · {formattedSize}</span>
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
