import React, { useContext, useEffect, useState } from 'react';
import qs from 'qs';
import { useQuery } from '@tanstack/react-query';
import { withQueryProvider } from '../../utilities/QueryProvider/QueryProvider';
import { useMetastoreDataset } from '../../services/useMetastoreDataset';
import { useDatastore } from '../../services/useDatastore';
import { PageNotFound } from '../PageNotFound';
import { defaultMetadataMapping } from '../../assets/metadataMapping';
import { Alert, Tabs, TabPanel } from '@cmsgov/design-system';
import { SearchItemIcon } from '../../assets/icons/searchItem';
import { DatasetOverview } from '../../components/DatasetOverviewTab';
import { DatasetAPI } from '../../components/DatasetAPITab';
import { DataDictionary } from '../../components/DatasetDataDictionaryTab';
import { DatasetDictionaryItemType, DatasetPageType, DatasetDictionaryType, DistributionType, ResourceType } from '../../types/dataset';
import { TransformedDate } from '../../components/TransformedDate';
import { getFormatType } from '../../utilities/format';
import './dataset.scss';
import { DataTableStateWrapper } from '../../components/DatasetTableTab/DataTableStateWrapper';
import { DataTableContext } from './DataTableContext';
import { DatasetDescription } from '../../components/DatasetDescription';
import { acaToParams } from '../../utilities/aca';
import { ACAContext } from '../../utilities/ACAContext';
import { DatasetDate } from '../../components/DatasetDate';
import { TopicInformation } from '../../components/TopicInformation';
import { DatasetPastVersionsTab } from '../../components/DatasetPastVersionsTab';

const getDataDictionary = (dataDictionaryUrl: string) => {
  const { ACA } = useContext(ACAContext);
  const { data, isPending, error } = useQuery({
    queryKey: ["dictionary" + dataDictionaryUrl],
    queryFn: () => {
      return fetch(`${dataDictionaryUrl}?${qs.stringify(acaToParams({}, ACA), { arrayFormat: 'comma', encode: false })}`).then(
        (res) => res.json(),
      )
    }
  });

  return {
    dataDictionary: data as DatasetDictionaryType,
    dataDictionaryLoading: isPending
  }
}

export const Dataset = withQueryProvider(({
  id,
  baseUrl = "", // Base URL for the site
  rootUrl, // Root URL for the API
  customColumns,
  setDatasetTitle,
  customMetadataMapping,
  apiPageUrl = "/api",
  dataDictionaryUrl,
  borderlessTabs = false,
  defaultPageSize = 25,
  dataDictionaryCSV = false,
  dataDictionaryBanner = false,
  disableTableControls = false,
  hideDataDictionary = false,
  customDescription,
  updateAriaLive,
  showRowLimitNotice = false,
  enableEmptyFilters = false,
  tabHrefPrepend = '',
  showDateDetails = false,
  pastVersions = {},
  updateDateMonthYearOnly = false,
  topicDetails = [],
  showTagsOnOverview = false,
  swaggerButtonClassNames = {},
  checkForProtectedMode = false,
  protectedModeAlertText = "We're sorry. The site is experiencing a high volume of requests, so some features are temporarily unavailable and only one page of data can be displayed. Please try again later."
}: DatasetPageType) => {
  const {
    enabled: showPastVersions = false,
    startDate,
    emptyMessage,
    populatedMessage,
    archiveLink: getPastVersionsArchiveLink,
    expandedIcon,
    collapsedIcon,
  } = pastVersions;

  const tabHref = `/dataset/${id}`;
  const options = location.search
    ? { ...qs.parse(location.search, { ignoreQueryPrefix: true }) }
    : { conditions: [] };
  const dataDictionaryTypes = [
    'application/vnd.tableschema+json',
    'application/pdf',
  ]

  const [inProtectedMode, setInProtectedMode] = useState(false);
  const { dataset, isPending } = useMetastoreDataset(id, rootUrl);
  const title = dataset.title ? dataset.title : '';
  const pastVersionsArchive = showPastVersions
    ? getPastVersionsArchiveLink?.(dataset)
    : undefined;
  const metadataMapping = {
    ...defaultMetadataMapping,
    ...customMetadataMapping,
  };

  let distribution = {} as DistributionType;
  let distributions = dataset.distribution ? dataset.distribution : [];
  if (distributions.length) {
    distribution = distributions[0];
  }

  const resource = useDatastore(
    id,
    rootUrl,
    {
      ...options,
      limit: defaultPageSize,
    }
  ) as ResourceType;

  const siteWideDataDictionary = dataDictionaryUrl ? getDataDictionary(rootUrl + dataDictionaryUrl).dataDictionary : null;

  // compare schema fields with siteWideDataDictionary to display commonalities for now
  // until dataset level data dictionaries are implemented
  const resourceSchema = resource?.schema?.[Object.keys(resource.schema)[0]];
  const datasetSitewideDictionary = (siteWideDataDictionary && siteWideDataDictionary.data && siteWideDataDictionary.data.fields && resourceSchema) ?
    siteWideDataDictionary.data.fields.filter((field: DatasetDictionaryItemType) => {
      return Object.keys(resourceSchema.fields).indexOf(field.name) !== -1;
    }) : undefined;

  useEffect(() => {
    if (distribution) {
      const localFileFormat = getFormatType(distribution);
      if (localFileFormat === 'csv') {
        resource.setCSVDistribution(true);
      }
    }
  }, [distribution]);

  useEffect(() => {
    if (title) {
      if (setDatasetTitle) {
        setDatasetTitle(title);
      }
    }
  }, [title]);

  useEffect(() => {
    if (!checkForProtectedMode) {
      setInProtectedMode(false);
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;

    const fetchData = async () => {
      try {
        const response = await fetch(`${baseUrl.replace(/\/+$/, '')}/sites/default/files/dkan_api_status.json`, {
          signal,
          cache: 'no-store'
        });

        if (!response.ok) {
          throw new Error(`HTTP error: ${response.status}`);
        }

        const result = await response.json();

        if (!signal.aborted) {
          setInProtectedMode(result?.mode === 'protected');
        }
      } catch (err) {
        if (!signal.aborted) {
          console.error('Protected mode status check failed:', err);
        }
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 2 * 60 * 1000); // Poll every 2 minutes

    return () => {
      clearInterval(interval);
      controller.abort();
    };
  }, [baseUrl, checkForProtectedMode]);

  const notFoundContent = (
    <div className="ds-u-padding-top--3">
      <h1 className="ds-text-heading--4xl">Error: Dataset not found</h1>
      <p>
        We're sorry, but there is no dataset ID that matches your entry. You may have been directed
        here because:
      </p>
      <ol>
        <li>The address you typed contains a typo;</li>
        <li>The requested dataset no longer exists.</li>
      </ol>
      <p>
        <span className="ds-u-font-weight--bold">Note:</span> If you were using a bookmark, please
        reset it once you find the correct dataset.
      </p>
    </div>
  );

  // The below code manages the selected tab in the Design System tab group manually to ensure we can still use the
  // Data Table tab as the default since it no longer exists on initial render (By default, Overview will appear as default)
  const getDefaultTab = () => {
    return (getFormatType(distribution) === "csv") ? "data-table" : "overview";
  }
  const [selectedTab, setSelectedTab] = useState(
    window.location.hash.substring(1) ? window.location.hash.substring(1) : getDefaultTab())

  useEffect(() => {
    if (!window.location.hash.substring(1))
      setSelectedTab(getDefaultTab())
    else if (window.location.hash.substring(1) != selectedTab)
      setSelectedTab(window.location.hash.substring(1))
  }, [distribution, window.location.hash])

  const displayDataDictionaryTab = (distribution && distribution.describedBy && dataDictionaryTypes.includes( distribution.describedByType) || (datasetSitewideDictionary && datasetSitewideDictionary.length > 0)) as boolean;

  const date = {modified: dataset.modified, released: dataset.released, refresh: dataset.nextUpdateDate};

  const dateOptions: Intl.DateTimeFormatOptions | undefined = updateDateMonthYearOnly ? {
      year: 'numeric',
      month: 'long',
      day: undefined,
      timeZone: 'UTC',
    } : undefined;

  return (
    <>
      {dataset.error ? (
        <PageNotFound content={notFoundContent} siteUrl={rootUrl} />
      ) : (
        <div className={'ds-l-container'}>
          <div className={'ds-l-row'}>
            <div className={'ds-l-md-col--9'}>
              <h1 className="ds-text-heading--3xl">{title}</h1>
            </div>
            {(topicDetails.length  && dataset.theme) ? (
              <TopicInformation topicDetails={topicDetails} theme={dataset.theme} />
            ) : ''}
            <div className={'ds-l-md-col--12 ds-u-margin-y--2'}>
              {showDateDetails ? 
                <DatasetDate 
                  date={date}
                  modifiedBoldLabel
                  displayTooltips
                /> :
                 <p className="ds-u-margin--0 ds-u-font-weight--bold">Updated <TransformedDate date={date.modified} options={dateOptions} /></p>}
            </div>
            <div className={'ds-l-md-col--9'}>
              <DatasetDescription
                distribution={distribution}
                dataset={dataset}
                resource={resource}
                customDescription={customDescription}
                updateAriaLive={updateAriaLive}
              />
            </div>
          </div>
          {inProtectedMode && (
            <Alert variation='warn' className='ds-u-measure--wide'>
              {protectedModeAlertText}
            </Alert>
          )}
          <div className={'ds-l-row ds-u-margin-top--3'}>
            <div className={'ds-l-md-col--12 dc-dataset'}>
              {!isPending && (
                <Tabs
                  onChange={(selectedId, prevSelectedId) => {
                    setSelectedTab(selectedId)
                  }}
                  selectedId={selectedTab}
                >
                  <TabPanel
                    key={id + '-data-table'}
                    id={'data-table'}
                    tab={
                      <span className="ds-u-color--primary">
                        <SearchItemIcon id="data-table" />
                        Data Table
                      </span>
                    }
                    tabHref={`${tabHrefPrepend}${tabHref}#data-table`}
                    className={borderlessTabs ? 'ds-u-border--0 ds-u-padding-x--0' : ''}
                  >
                    {getFormatType(distribution) === "csv"
                      ? (
                        <DataTableContext.Provider value={{
                          id: id,
                          resource: resource,
                          distribution: distribution,
                          rootUrl: rootUrl,
                          customColumns: customColumns,
                          dataDictionaryBanner: (dataDictionaryBanner && displayDataDictionaryTab),
                          datasetTableControls: !disableTableControls,
                          enableEmptyFilters: enableEmptyFilters,
                          relativeHomeUrlPrepend: tabHrefPrepend,
                        }}>
                          <DataTableStateWrapper inProtectedMode={inProtectedMode} />
                        </DataTableContext.Provider>
                      ) : (
                        <p>There is no Data Table associated with this dataset. Data Tables will only display for CSV files.</p>
                      )
                    }
                  </TabPanel>
                  <TabPanel
                    key={id + '-overview'}
                    id={'overview'}
                    tab={
                      <span className="ds-u-color--primary">
                        <SearchItemIcon id="overview" />
                        Overview
                      </span>
                    }
                    tabHref={`${tabHrefPrepend}${tabHref}#overview`}
                    className={borderlessTabs ? 'ds-u-border--0 ds-u-padding-x--0' : ''}
                  >
                    <DatasetOverview resource={resource} dataset={dataset} distributions={distributions} metadataMapping={metadataMapping} rootUrl={rootUrl} showTags={showTagsOnOverview} />
                  </TabPanel>
                  {!hideDataDictionary && (
                    <TabPanel
                      key={id + '-data-dictionary'}
                      id={'data-dictionary'}
                      tab={
                        <span className="ds-u-color--primary">
                          <SearchItemIcon id="data-dictionary" />
                          Data Dictionary
                        </span>
                      }
                      tabHref={`${tabHrefPrepend}${tabHref}#data-dictionary`}
                      className={borderlessTabs ? 'ds-u-border--0 ds-u-padding-x--0' : ''}
                    >
                      {displayDataDictionaryTab
                        ? (
                          <DataDictionary
                            datasetSitewideDictionary={datasetSitewideDictionary}
                            datasetDictionaryEndpoint={distribution.describedBy}
                            datasetDictionaryFileType={distribution.describedByType}
                            title={"Data Dictionary"}
                            csvDownload={dataDictionaryCSV}
                          />
                        ) : (
                          <p>There is no Data Dictionary associated with this dataset.</p>
                        )}
                    </TabPanel>
                  )}
                  {distribution && (
                    <TabPanel
                      key={id + '-api'}
                      id={'api'}
                      tab={
                        <span className="ds-u-color--primary">
                          <SearchItemIcon id="api" />
                          API
                        </span>
                      }
                      tabHref={`${tabHrefPrepend}${tabHref}#api`}
                      className={borderlessTabs ? 'ds-u-border--0 ds-u-padding-x--0' : ''}
                    >
                      <DatasetAPI id={id} rootUrl={rootUrl} apiUrl={apiPageUrl} showRowLimitNotice={showRowLimitNotice} swaggerButtonClassNames={swaggerButtonClassNames} />
                    </TabPanel>
                  )}
                  {showPastVersions && (
                    <TabPanel
                      key={id + '-past-versions'}
                      id={'past-versions'}
                      tab={
                        <span className="ds-u-color--primary">
                          <SearchItemIcon id="past-versions" />
                          Past Versions
                        </span>
                      }
                      tabHref={`${tabHrefPrepend}${tabHref}#past-versions`}
                      className={borderlessTabs ? 'ds-u-border--0 ds-u-padding-x--0' : ''}
                    >
                      <DatasetPastVersionsTab
                        id={id}
                        rootUrl={rootUrl}
                        isActive={selectedTab === 'past-versions'}
                        pastVersions={{
                          startDate,
                          emptyMessage,
                          populatedMessage,
                          archiveLink: pastVersionsArchive,
                          expandedIcon,
                          collapsedIcon,
                        }}
                      />
                    </TabPanel>
                  )}
                </Tabs>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
});
