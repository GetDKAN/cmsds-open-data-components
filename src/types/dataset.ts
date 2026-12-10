import type { ReactNode } from 'react';
import { ApiDocsSwaggerUIPluginProps } from '../utilities/ApiDocsSwaggerUIPlugin';

export type DistributionType = {
  downloadURL: string,
  format: string,
  title: string,
  description: string,
  describedBy: string,
  describedByType: string,
  mediaType: string,
  "@type": string,
}

export type Topic = {
  identifier: string,
  title?: string,
  url: string,
  topic_icon: any,
}
// Wrapped reference shape, only returned by the metastore with ?show-reference-ids
export type Theme = {
  data: string,
  identifier: string,
}

export type DatasetType = {
  title: string,
  distribution: DistributionType[],
  error: string,
  description: string,
  identifier: string,
  describedBy?: any, // TODO
  describedByType?: any, //TODO
  modified: string,
  released?: string,
  nextUpdateDate?: string,
  keyword?: Array<string>
  theme?: Array<string>
}

export type ConditionType = {
  operator: string,
  property: string,
  value: string | string[],
  key?: string,
  [key: string]: string | string[] | undefined;
}

export type PropertyType = {
  label: string,
  value: string
}

export type ColumnType = {
  header?: string,
  accessor: string
}

export type SchemaType = {
  [key: string] : {
    fields: {
      [key: string] : {
        mysql_type: string,
        description: string,
        type: string
      }
    }
  }
}

export type PastVersionsArchiveLink = {
  url: string;
  label: string;
};

export type PastVersionsMessage = (archiveLink: ReactNode | null, startDate?: string) => ReactNode;

export type PastVersionsConfig = {
  expandedIcon?: ReactNode;
  collapsedIcon?: ReactNode;
  enabled?: boolean;
  startDate?: string;
  emptyMessage?: PastVersionsMessage;
  populatedMessage?: PastVersionsMessage;
  archiveLink?: (dataset: DatasetType) => PastVersionsArchiveLink | undefined;
};

export type PastVersionsTabConfig = {
  expandedIcon?: ReactNode;
  collapsedIcon?: ReactNode;
  startDate?: string;
  emptyMessage?: PastVersionsMessage;
  populatedMessage?: PastVersionsMessage;
  archiveLink?: PastVersionsArchiveLink;
};

export type DatasetPageType = {
  id: string,
  baseUrl?: string, // Base URL for the site
  rootUrl: string, // Root URL for the API
  customColumns : Array<ColumnType>,
  setDatasetTitle : Function,
  customMetadataMapping : any, // TODO
  apiPageUrl: string,
  dataDictionaryUrl: string | undefined,
  borderlessTabs: boolean,
  defaultPageSize: Number,
  dataDictionaryCSV: boolean,
  dataDictionaryBanner: boolean,
  disableTableControls: boolean,
  hideDataDictionary: boolean,
  customDescription?: Function,
  updateAriaLive?: Function,
  showRowLimitNotice?: boolean,
  enableEmptyFilters?: boolean,
  tabHrefPrepend?: string,
  showDateDetails?: boolean,
  pastVersions?: PastVersionsConfig,
  updateDateMonthYearOnly?: boolean,
  topicDetails?: Array<Topic>
  showTagsOnOverview?: boolean
  swaggerButtonClassNames?: ApiDocsSwaggerUIPluginProps['buttonClassNames'];
  checkForProtectedMode?: boolean,
  protectedModeAlertClassName?: string;
  protectedModeAlertVariation?: "warn" | "error" | "success" | undefined;
  protectedModeAlertText?: string;
}


export type ResourceType = {
  error: { status: number, message: string, stack: string } | null,
  columns: Array<string>,
  count: number | null,
  totalRows: number,
  totalColumns: number,
  limit: number,
  offset: number,
  loading: boolean,
  conditions: Array<ConditionType>,
  schema: SchemaType,
  values: Array<Object>,
  setLimit: Function,
  setOffset: Function,
  setSort: Function,
  setConditions: Function,
  setCSVDistribution: Function,
}

export type QueryRowType = {
  id: string,
  condition : ConditionType,
  index : number,
  update : Function,
  remove : Function,
  propertyOptions : Array<PropertyType>,
  schema : SchemaType
}

export type FilterItemType = {
  condition : ConditionType;
  index : number;
  update : Function;
  remove : Function;
  propertyOptions : Array<PropertyType>;
  schema : SchemaType;
  className?: string;
  enableEmptyFilters?: boolean;
}

export type DatasetOverviewPropsType = {
  dataset: DatasetType,
  resource: ResourceType,
  distributions: DistributionType[],
  metadataMapping: any, //TODO
  rootUrl: string,
  showTags: boolean,
}

export type DatasetDictionaryItemType = {
  format: string,
  name: string,
  title: string,
  description: string,
  type: string,
  [name: string]: string,
}

export type DatasetDictionaryType = {
  identifier: string,
  title: string,
  data: {
    fields: DatasetDictionaryItemType[]
  }
}

export type DatasetDescriptionType = {
  distribution: DistributionType,
  dataset: DatasetType,
  resource: ResourceType,
  customDescription?: Function,
  updateAriaLive?: Function,
}
