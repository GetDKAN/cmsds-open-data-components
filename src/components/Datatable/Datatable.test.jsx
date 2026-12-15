import React from "react";
import { render, screen, act, fireEvent } from "@testing-library/react";
import DataTable from "./Datatable";
import { MockDataTableActionsProvider } from "../DatasetTableTab/DataTableActionsContext";
import DataTableContext from "../../templates/Dataset/DataTableContext";
import * as resource from "../../tests/fixtures/resource.json";

resource.setSort = jest.fn();

const columns = Object.keys(resource.values[0]).map((key) => ({
  accessor: key,
  header: key,
}));

const renderDataTable = (props = {}, resourceOverrides = {}, contextOverrides = {}, actionOverrides = {}) => {
  const testResource = { ...resource, ...resourceOverrides };
  return render(
    <DataTableContext.Provider value={{
      id: "test",
      resource: testResource,
      ...contextOverrides,
    }}>
      <MockDataTableActionsProvider value={{
        columnOrder: [],
        setColumnOrder: jest.fn(),
        columnVisibility: {},
        setColumnVisibility: jest.fn(),
        page: 1,
        setPage: jest.fn(),
        tableDensity: "normal",
        setTableDensity: jest.fn(),
        ...actionOverrides,
      }}>
        <DataTable
          columns={columns}
          tablePadding="ds-u-padding-y--1"
          canResize={false}
          loading={false}
          showDataTableToolbar={false}
          {...props}
        />
      </MockDataTableActionsProvider>
    </DataTableContext.Provider>
  );
};

const getLoadingRegion = () =>
  screen.getByTestId("loading-announcement");

const getNoResultsRegion = () =>
  screen.getByTestId("no-results-announcement");

describe("Datatable live regions", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe("loading announcement", () => {
    it("is always in the DOM and empty when not loading", () => {
      renderDataTable({ loading: false });
      const region = getLoadingRegion();
      expect(region).toBeInTheDocument();
      expect(region).toHaveAttribute("aria-live", "polite");
      expect(region).toHaveAttribute("aria-atomic", "true");
      expect(region).toHaveClass("ds-u-visibility--screen-reader");
      expect(region).toHaveTextContent("");
    });

    it("contains announcement text when loading", () => {
      renderDataTable({ loading: true });
      const region = getLoadingRegion();
      expect(region).toHaveTextContent("Dataset loading");
    });

    it("keeps announcement text after loading completes until delay elapses", () => {
      const { rerender } = renderDataTable({ loading: true });

      expect(getLoadingRegion()).toHaveTextContent("Dataset loading");

      // Re-render with loading=false
      rerender(
        <DataTableContext.Provider value={{ id: "test", resource: resource }}>
          <MockDataTableActionsProvider value={{
            columnOrder: [],
            setColumnOrder: jest.fn(),
            columnVisibility: {},
            setColumnVisibility: jest.fn(),
            page: 1,
            setPage: jest.fn(),
            tableDensity: "normal",
            setTableDensity: jest.fn(),
          }}>
            <DataTable
              columns={columns}
              tablePadding="ds-u-padding-y--1"
              canResize={false}
              loading={false}
              showDataTableToolbar={false}
            />
          </MockDataTableActionsProvider>
        </DataTableContext.Provider>
      );

      // Text persists immediately after loading stops
      expect(getLoadingRegion()).toHaveTextContent("Dataset loading");

      // Text clears after delay
      act(() => {
        jest.advanceTimersByTime(1500);
      });
      expect(getLoadingRegion()).toHaveTextContent("");
    });

    it("renders visible Spinner component when loading", () => {
      renderDataTable({ loading: true });
      expect(screen.getByRole("status")).toBeInTheDocument();
    });
  });

  describe("no results announcement", () => {
    it("is always in the DOM and empty when results exist", () => {
      renderDataTable({ loading: false });
      const region = getNoResultsRegion();
      expect(region).toBeInTheDocument();
      expect(region).toHaveAttribute("aria-live", "assertive");
      expect(region).toHaveAttribute("aria-atomic", "true");
      expect(region).toHaveClass("ds-u-visibility--screen-reader");
      expect(region).toHaveTextContent("");
    });

    it("contains announcement text with Warning prefix when no results", () => {
      renderDataTable({ loading: false }, { values: [] });
      const region = getNoResultsRegion();
      expect(region).toHaveTextContent("Warning: No results found for the current filters");
    });

    it("renders visible Alert component when no results", () => {
      renderDataTable({ loading: false }, { values: [] });
      expect(screen.getByRole("region")).toBeInTheDocument();
    });
  });

  describe("loading with no data", () => {
    it("announces loading and keeps no-results silent when loading with empty data", () => {
      renderDataTable({ loading: true }, { values: [] });
      expect(getLoadingRegion()).toHaveTextContent("Dataset loading");
      expect(getNoResultsRegion()).toHaveTextContent("");
    });
  });
});

describe("Datatable protected mode", () => {
  it("disables column sorting", () => {
    const setSort = jest.fn();
    renderDataTable({ inProtectedMode: true, canResize: true }, { setSort });

    const sortButton = screen.getByRole("button", { name: "ndc1 sort order" });
    expect(sortButton).toBeDisabled();
    expect(screen.getByRole("columnheader", { name: "ndc1" })).toHaveAttribute("aria-sort", "none");

    setSort.mockClear();
    fireEvent.click(sortButton);
    expect(setSort).not.toHaveBeenCalled();
  });

  it("clears active sorting when protected mode becomes active", () => {
    const setSort = jest.fn();
    const sortTransform = jest.fn((sorting) => sorting);
    const { rerender } = renderDataTable({ sortTransform }, { setSort });

    fireEvent.click(screen.getByRole('columnheader', { name: 'ndc1' }).querySelector('div'));
    expect(screen.getByRole('columnheader', { name: 'ndc1' })).toHaveAttribute('aria-sort', 'ascending');
    setSort.mockClear();

    rerender(
      <DataTableContext.Provider value={{ id: "test", resource: { ...resource, setSort } }}>
        <MockDataTableActionsProvider value={{
          columnOrder: [],
          setColumnOrder: jest.fn(),
          columnVisibility: {},
          setColumnVisibility: jest.fn(),
          page: 1,
          setPage: jest.fn(),
          tableDensity: "normal",
          setTableDensity: jest.fn(),
        }}>
          <DataTable
            columns={columns}
            tablePadding="ds-u-padding-y--1"
            canResize={false}
            loading={false}
            showDataTableToolbar={false}
            sortTransform={sortTransform}
            inProtectedMode
          />
        </MockDataTableActionsProvider>
      </DataTableContext.Provider>
    );

    expect(setSort).toHaveBeenCalledWith([]);
    expect(screen.getByRole('columnheader', { name: 'ndc1' })).toHaveAttribute('aria-sort', 'none');
  });
});

describe("Datatable interactions", () => {
  it("preserves an existing column order and defaults to not loading", () => {
    const setColumnOrder = jest.fn();
    renderDataTable({ loading: undefined }, {}, {}, { columnOrder: ['ndc1'], setColumnOrder });

    expect(setColumnOrder).not.toHaveBeenCalled();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it("renders custom cells and highlights a selected row", () => {
    renderDataTable({
      columns: [{ accessor: 'ndc1', header: 'Code', cell: ({ getValue }) => `Code: ${getValue()}` }],
    });

    const cell = screen.getAllByRole('cell')[0];
    expect(cell).toHaveTextContent('Code: 00053');
    fireEvent.click(cell);
    expect(cell.closest('tr')).toHaveClass('dc-c-datatable--highlight-row');
  });

  it("transforms sorting and displays both sort directions", () => {
    const setSort = jest.fn();
    const sortTransform = jest.fn((sorting) => sorting);
    renderDataTable({ sortTransform }, { setSort });

    const header = screen.getByRole('columnheader', { name: 'ndc1' });
    const sortControl = header.querySelector('div');
    fireEvent.click(sortControl);
    expect(header).toHaveAttribute('aria-sort', 'ascending');
    expect(header.querySelector('.dc-c-sort--asc')).toBeInTheDocument();
    expect(setSort).toHaveBeenLastCalledWith([{ id: 'ndc1', desc: false }]);

    fireEvent.click(sortControl);
    expect(header).toHaveAttribute('aria-sort', 'descending');
    expect(header.querySelector('.dc-c-sort--desc')).toBeInTheDocument();
    expect(setSort).toHaveBeenLastCalledWith([{ id: 'ndc1', desc: true }]);
    expect(sortTransform).toHaveBeenCalled();
  });
});

describe("Datatable toolbar and sharing", () => {
  it.each([undefined, []])("disables filtered actions when conditions are %s", (conditions) => {
    renderDataTable({
      showDataTableToolbar: true,
      showCopyLinkButton: true,
      showDownloadFilteredDataButton: true,
      showDownloadFullDataButton: true,
      unfilteredDownloadURL: '/full.csv',
    }, { conditions });

    expect(screen.getByRole('link', { name: /Download full dataset/ })).toHaveAttribute('href', '/full.csv');
    fireEvent.click(screen.getByRole('button', { name: /Share/ }));
    expect(screen.getByRole('button', { name: /Copy link to filtered data/ })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText('Download filtered data (CSV)').closest('[aria-disabled]')).toHaveAttribute('aria-disabled', 'true');
  });

  it("copies the current URL and enables filtered downloads", () => {
    const originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    const writeText = jest.fn();
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    try {
      renderDataTable({
        showDataTableToolbar: true,
        showCopyLinkButton: true,
        showDownloadFilteredDataButton: true,
        downloadURL: '/filtered.csv',
      }, { conditions: [{ property: 'ndc1', operator: '=', value: '1' }] });

      fireEvent.click(screen.getByRole('button', { name: /Share/ }));
      expect(screen.getByRole('link', { name: /Download filtered data/ })).toHaveAttribute('href', '/filtered.csv');
      fireEvent.click(screen.getByRole('button', { name: /Copy link to filtered data/ }));
      expect(writeText).toHaveBeenCalledWith(window.location.href);
    } finally {
      if (originalClipboard) Object.defineProperty(navigator, 'clipboard', originalClipboard);
      else delete navigator.clipboard;
    }
  });

  it("offers a stored-query download without the copy action", () => {
    renderDataTable({
      showDataTableToolbar: true,
      showCopyLinkButton: false,
      showDownloadFilteredDataButton: false,
      showStoredQueryDownloadButton: true,
      downloadURL: '/stored.csv',
    }, { conditions: [{ property: 'ndc1', operator: '=', value: '1' }] });

    fireEvent.click(screen.getByRole('button', { name: /Share/ }));
    expect(screen.getByRole('link', { name: /Download stored query data/ })).toHaveAttribute('href', '/stored.csv');
    expect(screen.queryByRole('button', { name: /Copy link to filtered data/ })).not.toBeInTheDocument();
  });

  it("shows the dictionary banner outside a modal", () => {
    renderDataTable({ showDataTableToolbar: true }, {}, { dataDictionaryBanner: true });
    expect(screen.getByText(/Click on the "Data Dictionary" tab/)).toBeInTheDocument();
  });

  it("hides the dictionary banner in a modal", () => {
    renderDataTable({ showDataTableToolbar: true, isModal: true }, {}, { dataDictionaryBanner: true });
    expect(screen.queryByText(/Click on the "Data Dictionary" tab/)).not.toBeInTheDocument();
  });

  it("hides sharing and adds table spacing when the info container is disabled", () => {
    renderDataTable({ showDataTableToolbar: true, showInfoShareContainer: false });
    expect(screen.queryByRole('button', { name: /Share/ })).not.toBeInTheDocument();
    expect(screen.getByRole('table').parentElement).toHaveClass('ds-u-margin-top--3');
  });
});
