import React, { useEffect } from 'react';
import { DataTableContext } from '../Dataset/DataTableContext';
import { DataTableStateWrapper } from '../../components/DatasetTableTab/DataTableStateWrapper';
import '../Dataset/dataset.scss';
import { useMetastoreDataset } from '../../services/useMetastoreDataset';
import { useDatastore } from '../../services/useDatastore';
import { getFormatType } from '../../utilities/format';
import { ColumnType, DistributionType, ResourceType } from '../../types/dataset';

export function StoredQueryPage({
  id,
  rootUrl,
  customColumns,
  query,
  distributionIndex = 0,
  defaultPageSize = 25,
  disableTableControls = false,
}: {
  id: string;
  rootUrl: string;
  customColumns?: Array<ColumnType>;
  query?: string;
  distributionIndex?: number;
  defaultPageSize?: number;
  disableTableControls?: boolean;
}) {
  // TODO parse from stored filter
  const options = {
    conditions: query
      ? JSON.parse(query).map(
          ({ column, operator, ...rest }: { column: string; operator: string }) => ({
            property: column,
            operator:
              operator === 'is'
                ? '='
                : operator === 'is not'
                ? '<>'
                : operator === 'or'
                ? 'in'
                : operator,
            ...rest,
          })
        )
      : [],
  };

  const { dataset } = useMetastoreDataset(id, rootUrl);

  let distribution = {} as DistributionType;
  let distributions = dataset.distribution ? dataset.distribution : [];
  if (distributions.length) {
    distribution = distributions[distributionIndex];
  }

  const resource = useDatastore(id, rootUrl, {
    ...options,
    limit: defaultPageSize,
    distributionIndex,
  }) as ResourceType;

  useEffect(() => {
    const localFileFormat = getFormatType(distribution);
    if (localFileFormat === 'csv') {
      resource.setCSVDistribution(true);
    }
  }, [distribution]);

  return (
    <DataTableContext.Provider
      value={{
        id: id,
        resource: resource,
        distribution: distribution,
        distributionIndex: distributionIndex,
        rootUrl: rootUrl,
        customColumns: customColumns,
        datasetTableControls: !disableTableControls,
      }}
    >
      <DataTableStateWrapper
        showCopyLinkButton={false}
        showDownloadFilteredDataButton={false}
        showDownloadFullDataButton={false}
        showStoredQueryDownloadButton={true}
      />
    </DataTableContext.Provider>
  );
}
