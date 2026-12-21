import React from 'react';
import { render, screen, act, fireEvent } from '@testing-library/react';
import { Pagination } from '@cmsgov/design-system';
import { DataTableStateWrapper } from './DataTableStateWrapper';
import { DatasetTable, prepareColumns } from '.';
import { DataTableActionsContext } from './DataTableActionsContext';
import * as resource from "../../tests/fixtures/resource.json";
import * as distribution from "../../tests/fixtures/distribution.json";
import { DataTableContext } from "../../templates/Dataset/DataTableContext";

jest.mock('@cmsgov/design-system', () => {
  const actual = jest.requireActual('@cmsgov/design-system');
  return {
    ...actual,
    Pagination: jest.fn((props) => jest.requireActual('react').createElement(actual.Pagination, props)),
  };
});

describe('<DatasetTableTab />', () => {
  let scrollToSpy;
  beforeEach(() => {
    scrollToSpy = jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
    resource.setSort = jest.fn();
  });
  afterEach(() => {
    scrollToSpy.mockRestore();
  });
  test("Renders correctly", () => {
    render(
      <DataTableContext.Provider value={{
        resource: resource,
        distribution: distribution.distribution[0],
        rootUrl: "test/api/"
      }} >
        <DataTableStateWrapper />
      </DataTableContext.Provider>
    )

    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByRole("navigation")).toHaveClass("ds-c-pagination");
  });
  test("prepares column headers from descriptions or column names", () => {
    expect(prepareColumns(['name', 'code'], {
      fields: { name: { description: 'Name' }, code: { description: '' } },
    })).toEqual([
      { header: 'Name', accessor: 'name' },
      { header: 'code', accessor: 'code' },
    ]);
    expect(prepareColumns(['name'], undefined)).toEqual([
      { header: 'name', accessor: 'name' },
    ]);
  });
  test("updates the offset and page when pagination changes", () => {
    const setOffset = jest.fn();
    render(
      <DataTableContext.Provider value={{
        resource: { ...resource, count: 30, limit: 10, setOffset },
        distribution: distribution.distribution[0],
        rootUrl: "test/api/"
      }} >
        <DataTableStateWrapper />
      </DataTableContext.Provider>
    );

    fireEvent.click(screen.getByRole("link", { name: /next/i }));

    expect(setOffset).toHaveBeenCalledWith(10);
    expect(screen.getByRole("navigation", { name: /Page 2 of 3/ })).toBeInTheDocument();
  });
  test("renders full custom column definitions", () => {
    render(
      <DataTableContext.Provider value={{
        resource,
        distribution: distribution.distribution[0],
        rootUrl: "test/api/",
        customColumns: [{ header: 'Custom header', accessor: 'ndc1' }],
      }}>
        <DataTableStateWrapper />
      </DataTableContext.Provider>
    );

    expect(screen.getByRole('columnheader', { name: /Custom header/ })).toBeInTheDocument();
  });
  test("shows loading when the schema is missing", () => {
    render(
      <DataTableContext.Provider value={{
        resource: { ...resource, schema: undefined },
        distribution: distribution.distribution[0],
        rootUrl: "test/api/",
        customColumns: [null],
      }}>
        <DataTableStateWrapper />
      </DataTableContext.Provider>
    );

    expect(screen.getByRole('status')).toHaveTextContent('Dataset loading');
  });
  test("uses a single page for an empty count and the default page size", () => {
    render(
      <DataTableContext.Provider value={{
        resource: { ...resource, count: 0, limit: 0 },
        distribution: distribution.distribution[0],
        rootUrl: "test/api/",
      }}>
        <DatasetTable showDisplaySettingsButton={false} />
      </DataTableContext.Provider>
    );

    expect(screen.getByRole('navigation', { name: /Page 1 of 1/ })).toBeInTheDocument();
  });
  test.each([
    ['compact', 'ds-u-padding-y--1'],
    ['expanded', 'ds-u-padding-y--3'],
  ])("renders %s row density", (tableDensity, paddingClass) => {
    render(
      <DataTableContext.Provider value={{
        resource,
        distribution: distribution.distribution[0],
        rootUrl: "test/api/",
      }}>
        <DataTableActionsContext.Provider value={{
          tableDensity,
          page: 1,
          setPage: jest.fn(),
          columnOrder: [],
          setColumnOrder: jest.fn(),
          columnVisibility: {},
          setColumnVisibility: jest.fn(),
          setTableDensity: jest.fn(),
        }}>
          <DatasetTable />
        </DataTableActionsContext.Provider>
      </DataTableContext.Provider>
    );

    expect(screen.getAllByRole('cell')[0]).toHaveClass(paddingClass);
  });
  test("ignores page changes in protected mode", () => {
    const setOffset = jest.fn();
    Pagination.mockClear();
    render(
      <DataTableContext.Provider value={{
        resource: { ...resource, count: 30, limit: 10, setOffset },
        distribution: distribution.distribution[0],
        rootUrl: "test/api/",
      }}>
        <DataTableStateWrapper inProtectedMode />
      </DataTableContext.Provider>
    );

    setOffset.mockClear();
    const event = { preventDefault: jest.fn() };
    act(() => Pagination.mock.calls[0][0].onPageChange(event, 2));
    expect(event.preventDefault).toHaveBeenCalled();
    expect(setOffset).not.toHaveBeenCalled();
    expect(screen.getByRole('navigation', { name: /Page 1 of 1/ })).toBeInTheDocument();
  });
  test("resets offset and page when protected mode becomes active", () => {
    const setOffset = jest.fn();
    const setPage = jest.fn();
    const setConditions = jest.fn();
    const setColumnOrder = jest.fn();
    const setColumnVisibility = jest.fn();
    localStorage.setItem('protected-test', JSON.stringify({ tableColumnOrder: ['ndc1'], tableColumnVisibility: { ndc1: false } }));
    const renderTable = (inProtectedMode) => (
      <DataTableContext.Provider value={{
        id: 'protected-test',
        resource: { ...resource, count: 30, limit: 10, setOffset, setConditions, conditions: [] },
        distribution: distribution.distribution[0],
        rootUrl: "test/api/",
      }}>
        <DataTableActionsContext.Provider value={{
          tableDensity: 'normal',
          page: 3,
          setPage,
          columnOrder: ['ndc1'],
          setColumnOrder,
          columnVisibility: { ndc1: false },
          setColumnVisibility,
          setTableDensity: jest.fn(),
        }}>
          <DatasetTable inProtectedMode={inProtectedMode} />
        </DataTableActionsContext.Provider>
      </DataTableContext.Provider>
    );
    const { rerender } = render(renderTable(false));
    expect(setOffset).not.toHaveBeenCalled();
    expect(setPage).not.toHaveBeenCalled();
    expect(localStorage.getItem('protected-test')).not.toBeNull();

    rerender(renderTable(true));
    expect(setOffset).toHaveBeenCalledWith(0);
    expect(setPage).toHaveBeenCalledWith(1);
    expect(localStorage.getItem('protected-test')).toBeNull();
    expect(setColumnOrder).toHaveBeenCalledWith([]);
    expect(setColumnVisibility).toHaveBeenCalledWith({});
    expect(setConditions).not.toHaveBeenCalled();
  });
  test("clears filters and their URL params when protected mode becomes active", () => {
    window.history.replaceState(null, '', '/dataset/1?conditions[0][property]=ndc1&conditions[0][value]=1&conditions[0][operator]==&foo=bar#data');
    const setConditions = jest.fn();
    render(
      <DataTableContext.Provider value={{
        resource: {
          ...resource,
          setOffset: jest.fn(),
          setConditions,
          conditions: [{ property: 'ndc1', value: '1', operator: '=' }],
        },
        distribution: distribution.distribution[0],
        rootUrl: "test/api/",
      }}>
        <DataTableStateWrapper inProtectedMode />
      </DataTableContext.Provider>
    );

    expect(setConditions).toHaveBeenCalledWith([]);
    expect(window.location.pathname).toBe('/dataset/1');
    expect(window.location.search).toBe('?foo=bar');
    expect(window.location.hash).toBe('#data');
    window.history.replaceState(null, '', '/');
  });
  test("disables pagination and shows one page in protected mode", () => {
    render(
      <DataTableContext.Provider value={{
        resource: resource,
        distribution: distribution.distribution[0],
        rootUrl: "test/api/"
      }} >
        <DataTableStateWrapper inProtectedMode />
      </DataTableContext.Provider>
    );

    const pagination = screen.getByRole("navigation", { name: /Page 1 of 1/ });
    expect(pagination.querySelectorAll(".ds-c-pagination__current-page, .ds-c-pagination__pages button")).toHaveLength(1);
    expect(screen.getByRole("link", { name: /previous/i })).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("link", { name: /next/i })).toHaveAttribute("aria-disabled", "true");
  });
  test("Renders data dictionary info banner if prop is provided", () => {
    render(
      <DataTableContext.Provider value={{
        resource: resource,
        distribution: distribution.distribution[0],
        rootUrl: "test/api/",
        dataDictionaryBanner: true
      }} >
        <DataTableStateWrapper />
      </DataTableContext.Provider>
      )
    expect(screen.getByText('Click on the "Data Dictionary" tab above for full column definitions')).toBeInTheDocument();
  });
  test("Does not render data dictionary info banner if prop is not provided", () => {
    render(
      <DataTableContext.Provider value={{
        resource: resource,
        distribution: distribution.distribution[0],
        rootUrl: "test/api/"
      }} >
        <DataTableStateWrapper />
      </DataTableContext.Provider>
    )
    expect(screen.queryByText('Click on the "Data Dictionary" tab above for full column definitions')).not.toBeInTheDocument();
  });
  test("Renders controls if prop is provided", () => {
    render(
      <DataTableContext.Provider value={{
        resource: resource,
        distribution: distribution.distribution[0],
        rootUrl: "test/api/",
        datasetTableControls: true
      }} >
        <DataTableStateWrapper />
      </DataTableContext.Provider>
    )

    expect(screen.queryAllByText("Manage Columns")).toHaveLength(2);
    expect(screen.queryByText("Full Screen")).toBeInTheDocument();
  })
  test("State is synchronized between regular and full screen mode", async () => {
    render(
      <DataTableContext.Provider value={{
        resource: resource,
        distribution: distribution.distribution[0],
        rootUrl: "test/api/",
        datasetTableControls: true
      }} >
        <DataTableStateWrapper />
      </DataTableContext.Provider>
    )
    // Is there a better way to do this test because every step seems to need an act
    await act(async () => {
      await screen.queryAllByText("Manage Columns")[0].click();
    });
    await act(async() => {
      await screen.getByRole('checkbox', {name: "Select all"}).click()
    })
    await act(async() => {
      await screen.getByRole('button', {name: 'Save'}).click();
    })
    await act(async() => {
      await screen.getByRole('button', {name: 'Full Screen'}).click();
    })
    await act(async () => {
      await screen.queryAllByText("Manage Columns")[1].click();
    });
    expect(screen.getByRole('checkbox', {name: "Select all"})).not.toBeChecked();
  }, 10000)
  
  test("Renders correctly without Query Builder", () => {
    render(
      <DataTableContext.Provider value={{
        resource: resource,
        distribution: distribution.distribution[0],
        rootUrl: "test/api/"
      }} >
        <DataTableStateWrapper
          showQueryBuilder={false}
          showCopyLinkButton={false}
          showDownloadFilteredDataButton={false}
          showDownloadFullDataButton={false}
        />
      </DataTableContext.Provider>
    )

    expect(screen.queryByText("Data filters: none")).not.toBeInTheDocument();
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByRole("navigation")).toHaveClass("ds-c-pagination");
  });

  test("Builds the stored query download URL for the displayed distribution", async () => {
    render(
      <DataTableContext.Provider value={{
        id: "dataset-abc",
        resource: { ...resource, conditions: [{ property: 'ndc1', operator: '=', value: '1' }] },
        distribution: distribution.distribution[0],
        distributionIndex: 2,
        rootUrl: "test/api"
      }} >
        <DataTableStateWrapper
          showCopyLinkButton={false}
          showDownloadFilteredDataButton={false}
          showDownloadFullDataButton={false}
          showStoredQueryDownloadButton={true}
        />
      </DataTableContext.Provider>
    )

    await act(async () => {
      screen.getByRole('button', { name: /Share/ }).click();
    });
    const link = screen.getByRole('link', { name: /Download stored query data/ });
    expect(link.getAttribute('href')).toMatch(/^test\/api\/datastore\/query\/dataset-abc\/2\/download\?/);
  });

  describe("error UI", () => {
    const renderWithError = (errorOverrides = {}, contextOverrides = {}) =>
      render(
        <DataTableContext.Provider
          value={{
            resource: {
              ...resource,
              loading: false,
              error: { status: 400, message: 'bad', stack: '', ...errorOverrides },
            },
            distribution: distribution.distribution[0],
            rootUrl: "test/api/",
            relativeHomeUrlPrepend: "/site",
            ...contextOverrides,
          }}
        >
          <DataTableStateWrapper />
        </DataTableContext.Provider>
      );

    test("status 400 shows the 'Data unavailable' UI", () => {
      renderWithError({ status: 400 });
      expect(screen.getByRole('heading', { name: 'Data unavailable' })).toBeInTheDocument();
      expect(
        screen.getByText('This data is not available for preview at this time. Please try again later.')
      ).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Go to home' })).toHaveAttribute('href', '/site/');
    });

    test("status 500 shows the 'Something went wrong' UI", () => {
      renderWithError({ status: 500 });
      expect(screen.getByRole('heading', { name: 'Something went wrong' })).toBeInTheDocument();
      expect(
        screen.getByText('Something went wrong on our end. Please try again later.')
      ).toBeInTheDocument();
    });

    test("unmapped status (403) falls back to the 500 messages", () => {
      renderWithError({ status: 403 });
      expect(screen.getByRole('heading', { name: 'Something went wrong' })).toBeInTheDocument();
    });

    test("loading wins over error — spinner shows when both are set", () => {
      render(
        <DataTableContext.Provider
          value={{
            resource: {
              ...resource,
              loading: true,
              error: { status: 400, message: 'bad', stack: '' },
            },
            distribution: distribution.distribution[0],
            rootUrl: "test/api/",
          }}
        >
          <DataTableStateWrapper />
        </DataTableContext.Provider>
      );
      expect(screen.queryByRole('heading', { name: 'Data unavailable' })).not.toBeInTheDocument();
      expect(document.querySelector('.ds-c-spinner')).toBeInTheDocument();
    });
  });
});
