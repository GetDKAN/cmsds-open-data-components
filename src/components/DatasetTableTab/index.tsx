import React, { useContext, useEffect } from 'react';
import qs from 'qs';
import { DataTable } from '../Datatable';
import { transformTableSortToQuerySort } from '../../services/useDatastore/transformSorts';
import { buildCustomColHeaders } from '../../utilities/dataViewUtils';
import { Pagination, Spinner, Button } from '@cmsgov/design-system';
import {DistributionType, ColumnType, ResourceType } from '../../types/dataset';
import { DataTableContext } from '../../templates/Dataset/DataTableContext';
import { DataTableActionsContext } from './DataTableActionsContext';

export function prepareColumns(columns: any, schema: any) {
  return columns.map((column: any) => ({
    header:
      schema && schema.fields[column].description ? schema.fields[column].description : column,
    accessor: column,
  }));
}

export type DatasetTableTabProps = {
  id: string;
  distribution: DistributionType;
  distributionIndex?: number;
  resource: ResourceType;
  rootUrl: string;
  customColumns: Array<ColumnType>;
  dataDictionaryBanner: boolean;
  datasetTableControls: boolean;
  enableEmptyFilters?: boolean;
  inProtectedMode?: boolean;
  relativeHomeUrlPrepend?: string;
};

export const DatasetTable = ({
  inProtectedMode = false,
  isModal = false,
  showCopyLinkButton = true,
  showDataTableToolbar = true,
  showDownloadFilteredDataButton = true,
  showDownloadFullDataButton = true,
  showStoredQueryDownloadButton = false,
  showTableResults = true,
  showFilterDatasetButton = true,
  showManageColumnsButton = true,
  showDisplaySettingsButton = true,
  showFullScreenButton = true,
  showInfoShareContainer = true,
}: {
  inProtectedMode?: boolean;
  isModal?: boolean;
  showCopyLinkButton?: boolean;
  showDataTableToolbar?: boolean;
  showDownloadFilteredDataButton?: boolean;
  showDownloadFullDataButton?: boolean;
  showStoredQueryDownloadButton?: boolean;
  showTableResults?: boolean;
  showFilterDatasetButton?: boolean;
  showManageColumnsButton?: boolean;
  showDisplaySettingsButton?: boolean;
  showFullScreenButton?: boolean;
  showInfoShareContainer?: boolean;
}) => {
  const {
    id,
    distribution,
    distributionIndex = 0,
    resource,
    rootUrl,
    customColumns = [],
    dataDictionaryBanner,
    relativeHomeUrlPrepend,
  } = useContext(DataTableContext) as DatasetTableTabProps;
  const { page, setPage, tableDensity, setColumnOrder, setColumnVisibility } = useContext(DataTableActionsContext);

  const defaultPageSize = 10;

  const schema = resource?.schema?.[Object.keys(resource.schema)[0]];
  const isFullColumnDef = Array.isArray(customColumns) && customColumns.some((column: ColumnType) => column && 'header' in column);
  
  const columns = isFullColumnDef
    ? customColumns
    : schema && Array.isArray(resource?.columns)
      ? buildCustomColHeaders(customColumns, resource.columns, schema)
      : prepareColumns(resource.columns, schema);

  const { limit, setOffset, setConditions } = resource;
  const pageSize = limit ? limit : defaultPageSize;

  useEffect(() => {
    if (!inProtectedMode) return;

    setOffset?.(0);
    setPage(1);
    setColumnOrder([]);
    setColumnVisibility({});
    if (id) localStorage.removeItem(id);

    if (resource.conditions?.length) {
      setConditions?.([]);
      const url = new URL(window.location.href);
      const { conditions: _, ...otherParams } = qs.parse(url.search, { ignoreQueryPrefix: true });
      const search = qs.stringify(otherParams, { encodeValuesOnly: true, addQueryPrefix: true });
      window.history.replaceState(window.history.state, '', `${url.pathname}${search}${url.hash}`);
    }
  }, [inProtectedMode, id, setOffset, setPage, setConditions, setColumnOrder, setColumnVisibility]);

  const downloadURL = `${rootUrl}/datastore/query/${id}/${distributionIndex}/download?${qs.stringify(
    { conditions: resource.conditions },
    { encode: true }
  )}&format=csv`;

  const useDatastoreErrorMessages: {
    [key: number]: {
      title: string,
      message: string
    }
  } = {
    400: {
      title: 'Data unavailable',
      message: 'This data is not available for preview at this time. Please try again later.',
    },
    500: {
      title: 'Something went wrong',
      message: 'Something went wrong on our end. Please try again later.',
    },
  };

  // Data loaded successfully
  if (
    !resource.error &&
    Object.keys(resource).length &&
    columns.length &&
    resource.schema &&
    Object.keys(distribution).length
  ) {
    return (
      <>
        <div
          className={isModal ? 'dkan-datatable-fullscreen-mode' : ''}
        >
          <DataTable
            canResize={true}
            columns={columns}
            sortTransform={transformTableSortToQuerySort}
            tablePadding={
              tableDensity === 'normal'
                ? 'ds-u-padding-y--2'
                : tableDensity === 'compact'
                  ? 'ds-u-padding-y--1'
                  : 'ds-u-padding-y--3'
            }
            loading={resource.loading}
            isModal={isModal}
            downloadURL={downloadURL}
            unfilteredDownloadURL={distribution.downloadURL}
            setPage={setPage}
            showCopyLinkButton={showCopyLinkButton}
            showDataTableToolbar={showDataTableToolbar}
            showDownloadFilteredDataButton={showDownloadFilteredDataButton}
            showDownloadFullDataButton={showDownloadFullDataButton}
            showStoredQueryDownloadButton={showStoredQueryDownloadButton}
            showTableResults={showTableResults}
            showFilterDatasetButton={showFilterDatasetButton}
            showManageColumnsButton={showManageColumnsButton}
            showDisplaySettingsButton={showDisplaySettingsButton}
            showFullScreenButton={showFullScreenButton}
            showInfoShareContainer={showInfoShareContainer}
            inProtectedMode={inProtectedMode}
          />
        </div>
        {!resource.loading && resource.count !== null && (
            <div
              className={[
                'ds-u-display--flex',
                'ds-u-flex-wrap--wrap',
                'ds-u-justify-content--end',
                'ds-u-md-justify-content--between',
                'ds-u-margin-top--2',
                'ds-u-align-items--center',
                isModal && 'ds-u-margin-bottom--2',
              ]
                .filter(Boolean)
                .join(' ')}
            >
            {/* @ts-ignore */}
            <Pagination
              totalPages={inProtectedMode ? 1 : Math.ceil(resource.count ? resource.count / pageSize : 1)}
              currentPage={inProtectedMode ? 1 : Number(page)}
              onPageChange={(evt, page) => {
                evt.preventDefault();
                if (inProtectedMode) return;
                setOffset((page - 1) * limit);
                setPage(page);
              }}
              renderHref={(p) => `?page=${p}`}
              className="ds-l-col--12 ds-u-padding-x--0"
            />
          </div>
        )}
      </>
    );

  // useDatastore error
  } else if (resource.error && !resource.loading) {
    const resourceErrorStatus = resource.error.status in useDatastoreErrorMessages ? resource.error.status : 500;

    return (
      <div>
        <h2 className="ds-text-heading--lg ds-u-margin--0 ds-u-color--primary">
          {useDatastoreErrorMessages[resourceErrorStatus].title}
        </h2>
        <p className="ds-u-padding-bottom--2 ds-u-margin-bottom--7">
          {useDatastoreErrorMessages[resourceErrorStatus].message}
        </p>
        <Button href={`${relativeHomeUrlPrepend}/`} variation="solid" className="">
          Go to home
        </Button>
      </div>
    );

  // Data loading
  } else {
    return <Spinner aria-valuetext="Dataset loading" role="status" className="ds-u-margin--3" />;
  }
};
