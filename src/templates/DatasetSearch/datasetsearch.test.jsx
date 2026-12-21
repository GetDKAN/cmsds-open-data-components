import React from 'react';
import axios from 'axios';
import { fireEvent, act, waitFor } from '@testing-library/react';
import { renderWithProviders, screen } from '../../tests/renderWithProviders';
import { DatasetSearch } from './index';
import { useLocation } from 'react-router-dom';

const LocationSearch = () => <span data-testid="location-search">{useLocation().search}</span>;

jest.mock('axios');
jest.useFakeTimers();
afterEach(() => {
  // Flush any queued fake timers between tests but stay in fake-mode for the next test.
  jest.clearAllTimers();
});
afterAll(() => {
  // Restore real timers at end-of-file to avoid leaking fake-timer state into the worker.
  jest.useRealTimers();
});
const rootUrl = 'http://dkan.com/api/1';
const data_results = {
  data: {
    total: '1',
    results: {
      'dkan_dataset/5d69-frba': { title: 'dkan', identifier: '1234' },
    },
    facets: [
      {
        type: 'theme',
        name: 'general',
        total: '2',
      },
    ],
  },
};

describe('<DatasetSearch />', () => {
  beforeEach(async() => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: jest.fn().mockImplementation((query) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: jest.fn(), // Deprecated
        removeListener: jest.fn(), // Deprecated
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
        dispatchEvent: jest.fn(),
      })),
    });
    await axios.get.mockImplementation(() => Promise.resolve(data_results));
  })
  test('Renders correctly', async () => {
    renderWithProviders(<DatasetSearch rootUrl={rootUrl} />);
    await act(async () => {
      jest.useFakeTimers();
    });

    expect(screen.getByRole('heading', { name: 'Dataset Explorer' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Search datasets' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Search' })).toBeInTheDocument();
  });
  test('Renders correctly after performing a search', async () => {
    await act(async () => {
      // debug()
      jest.useFakeTimers();
      renderWithProviders(<DatasetSearch rootUrl={rootUrl} />);
    });

    const dataCurrentResultsElement = screen.getByTestId('currentResults');

    expect(dataCurrentResultsElement).toBeInTheDocument();
    // The CMS Design System select wraps the HTML select/label in another label with a button.
    expect(screen.getAllByLabelText('Sort')).toHaveLength(2);
    expect(screen.getByTestId('results-list')).toBeInTheDocument();
  })

  test('Announces search results to screen readers', async () => {
    await act(async () => {
      // debug()
      jest.useFakeTimers();
      renderWithProviders(<DatasetSearch rootUrl={rootUrl} />);
    });

    const dataCurrentResultsElement = screen.getByTestId('currentResults');
    expect(dataCurrentResultsElement).toHaveAttribute('aria-live');
    expect(['polite', 'assertive']).toContain(dataCurrentResultsElement.getAttribute('aria-live'));

  });
  
  test("Triggers a new search when a facet is toggled", async () => {
    axios.get.mockClear();
    await act(async () => {
      jest.useFakeTimers();
      renderWithProviders(<DatasetSearch rootUrl={rootUrl} />);
    });
    const callsBefore = axios.get.mock.calls.length;

    await act(() => {
      screen.getByRole("checkbox", { name: "general (2)" }).click();
    });
    // Verify a new API call was made with the selected facet
    const newCalls = axios.get.mock.calls.slice(callsBefore);
    expect(newCalls.length).toBeGreaterThan(0);
    expect(newCalls[newCalls.length - 1][0]).toContain('theme');
  });

  test('Normalizes a differently-cased facet value in the URL to match the API facet casing', async () => {
    axios.get.mockClear();
    await act(async () => {
      jest.useFakeTimers();
      renderWithProviders(<DatasetSearch rootUrl={rootUrl} />, {
        route: '/datasets?theme=GENERAL',
      });
    });

    // Checkbox reflects the selected facet immediately despite the case mismatch.
    await waitFor(() => {
      expect(screen.getByRole('checkbox', { name: 'general (2)', checked: true })).toBeInTheDocument();
    });

    // The URL/query gets rewritten to the canonical casing, so the API is queried correctly.
    await waitFor(() => {
      const lastCall = axios.get.mock.calls[axios.get.mock.calls.length - 1][0];
      expect(lastCall).toContain('theme=general');
    });
  });

  test('Removes a differently-cased selected theme when the category is unchecked', async () => {
    await act(async () => {
      jest.useFakeTimers();
      renderWithProviders(<DatasetSearch rootUrl={rootUrl} />, {
        route: '/datasets?theme=GENERAL',
      });
    });

    await waitFor(() => {
      expect(screen.getByRole('checkbox', { name: 'general (2)', checked: true })).toBeInTheDocument();
    });
    await act(async () => {
      screen.getByRole('checkbox', { name: 'general (2)' }).click();
    });

    await waitFor(() => {
      expect(screen.getByRole('checkbox', { name: 'general (2)' })).not.toBeChecked();
    });
  });

  test('Renders child element', async () => {
    renderWithProviders(
      <DatasetSearch rootUrl={rootUrl}>
        <div data-testid="child-element">Hello, World!</div>
      </DatasetSearch>,
    );
    await act(async () => {
      jest.useFakeTimers();
    });
    expect(screen.getByTestId('child-element')).toBeInTheDocument();
  });

  test('Calls onAnalyticsEvent when analytics enabled', async () => {
    const onAnalyticsEvent = jest.fn();

    await act(async () => {
      renderWithProviders(
        <DatasetSearch
          rootUrl={rootUrl}
          analytics
          onAnalyticsEvent={onAnalyticsEvent}
        />,
        { route: '/datasets?fulltext=test' },
      );
    });

    await waitFor(() => {
      expect(onAnalyticsEvent).toHaveBeenCalledTimes(1);
    });

    const arg = onAnalyticsEvent.mock.calls[0][0];

    expect(arg.pathname).toBe('/datasets');
    expect(arg.search).toBe('?fulltext=test');
  });

  test('Does not call onAnalyticsEvent when analytics is disabled', async () => {
    const onAnalyticsEvent = jest.fn();

    await act(async () => {
      renderWithProviders(
        <DatasetSearch
          rootUrl={rootUrl}
          analytics={false}
          onAnalyticsEvent={onAnalyticsEvent}
        />,
        { route: '/datasets?fulltext=test' },
      );
    });

    expect(onAnalyticsEvent).not.toHaveBeenCalled();
  });

  test('Does not call onAnalyticsEvent when no search params exist', async () => {
    const onAnalyticsEvent = jest.fn();

    await act(async () => {
      renderWithProviders(
        <DatasetSearch
          rootUrl={rootUrl}
          analytics
          onAnalyticsEvent={onAnalyticsEvent}
        />,
        { route: '/datasets' },
      );
    });

    expect(onAnalyticsEvent).not.toHaveBeenCalled();
  });

  test('Does not emit a second analytics event when facet casing is normalized', async () => {
    const onAnalyticsEvent = jest.fn();

    await act(async () => {
      renderWithProviders(
        <DatasetSearch rootUrl={rootUrl} analytics onAnalyticsEvent={onAnalyticsEvent}>
          <LocationSearch />
        </DatasetSearch>,
        { route: '/datasets?theme=GENERAL' },
      );
    });

    await waitFor(() => {
      expect(screen.getByTestId('location-search')).toHaveTextContent('?theme%5B0%5D=general');
    });

    expect(onAnalyticsEvent).toHaveBeenCalledTimes(1);
    expect(onAnalyticsEvent.mock.calls[0][0].search).toBe('?theme=GENERAL');
  });
});

describe('<DatasetSearch /> Infinite Loop Prevention', () => {
  beforeEach(async() => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: jest.fn().mockImplementation((query) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: jest.fn(),
        removeListener: jest.fn(),
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
        dispatchEvent: jest.fn(),
      })),
    });
  });

  test('should not crash when API total changes between renders', async () => {
    // Simulate backend inconsistency - total changes between API calls
    // This mimics what happens when Drupal data is updated and cached vs fresh data differ
    let callCount = 0;
    axios.get.mockImplementation(() => {
      callCount++;
      // Alternate between different totals to simulate cache/fresh mismatch
      const total = callCount % 2 === 0 ? '500' : '503';
      return Promise.resolve({
        data: {
          total: total,
          results: {
            'dkan_dataset/5d69-frba': { title: 'dkan', identifier: '1234' },
          },
          facets: [],
        },
      });
    });

    await act(async () => {
      renderWithProviders(<DatasetSearch rootUrl={rootUrl} />);
    });

    // Wait for component to settle - if there was an infinite loop, this would timeout or crash
    await act(async () => {
      jest.advanceTimersByTime(2000);
    });

    // If we get here without crashing, the fix is working
    // The component should render and display results
    expect(screen.getByTestId('results-list')).toBeInTheDocument();
  });

  test('should handle totalItems state sync correctly', async () => {
    // Mock a stable API response
    axios.get.mockImplementation(() => Promise.resolve({
      data: {
        total: '100',
        results: {
          'dkan_dataset/5d69-frba': { title: 'dkan', identifier: '1234' },
        },
        facets: [],
      },
    }));

    await act(async () => {
      renderWithProviders(<DatasetSearch rootUrl={rootUrl} />);
    });

    await act(async () => {
      jest.advanceTimersByTime(1000);
    });

    // Component should render correctly with the total from API
    expect(screen.getByTestId('results-list')).toBeInTheDocument();
  });

  test('Passes the flat distribution to list items for CSV detection', async () => {
    axios.get.mockImplementation(() => Promise.resolve({
      data: {
        total: '2',
        results: {
          'dkan_dataset/csv': {
            title: 'CSV dataset',
            identifier: 'csv-1',
            distribution: [{ format: 'csv', downloadURL: 'https://example.test/a.csv' }],
          },
          'dkan_dataset/pdf': {
            title: 'PDF dataset',
            identifier: 'pdf-1',
            distribution: [{ downloadURL: 'https://example.test/PY%202014%20report.pdf' }],
          },
        },
        facets: [],
      },
    }));

    await act(async () => {
      renderWithProviders(<DatasetSearch rootUrl={rootUrl} />, {
        route: '/datasets?fulltext=distribution-shape',
      });
    });
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });

    const dataTableLinks = screen.getAllByRole('link', { name: /Data Table/ });
    expect(dataTableLinks.map((l) => l.getAttribute('href'))).toContain('/dataset/csv-1#data-table');
    expect(dataTableLinks.map((l) => l.getAttribute('href'))).not.toContain('/dataset/pdf-1#data-table');
  });

  test('Renders Past Versions links only when pastVersionsLink is enabled', async () => {
    axios.get.mockResolvedValue({
      data: {
        total: '1',
        results: {
          'dkan_dataset/past-versions': { title: 'Archived dataset', identifier: 'dataset-42' },
        },
        facets: [],
      },
    });

    const defaultView = renderWithProviders(<DatasetSearch rootUrl={rootUrl} />, { route: '/datasets?fulltext=past-versions-test' });
    await waitFor(() => expect(screen.getByText('Archived dataset')).toBeInTheDocument());
    expect(screen.queryByRole('link', { name: 'Past Versions' })).not.toBeInTheDocument();
    defaultView.unmount();

    const enabledView = renderWithProviders(<DatasetSearch rootUrl={rootUrl} pastVersionsLink />, { route: '/datasets?fulltext=past-versions-test' });
    const pastVersionsLink = await screen.findByRole('link', { name: 'Past Versions' });
    expect(pastVersionsLink).toHaveAttribute('href', '/dataset/dataset-42#past-versions');
    enabledView.unmount();
    jest.clearAllTimers();
  });
});


describe('<DatasetSearch /> URL & Edge Cases', () => {
  beforeEach(async() => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: jest.fn().mockImplementation((query) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: jest.fn(),
        removeListener: jest.fn(),
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
        dispatchEvent: jest.fn(),
      })),
    });
    await axios.get.mockImplementation(() => Promise.resolve(data_results));
  });

  test('Initializes from URL params', async () => {
    await act(async () => {
      renderWithProviders(<DatasetSearch rootUrl={rootUrl} />, {
        route: '/datasets?theme=Health&fulltext=test&page=2',
      });
    });

    expect(screen.getByRole('textbox', { name: 'Search datasets' })).toHaveValue('test');
    // Verify the API was called with fulltext and theme params
    const lastCall = axios.get.mock.calls[axios.get.mock.calls.length - 1][0];
    expect(lastCall).toContain('fulltext');
    expect(lastCall).toContain('theme');
  });

  test('Empty search clears fulltext param', async () => {
    await act(async () => {
      renderWithProviders(<DatasetSearch rootUrl={rootUrl} />, {
        route: '/datasets?fulltext=test',
      });
    });

    const input = screen.getByRole('textbox', { name: 'Search datasets' });
    await act(() => {
      fireEvent.change(input, { target: { value: '' } });
    });
    await act(() => {
      fireEvent.submit(input.closest('form'));
    });

    // After clearing, a new API call should be made without fulltext
    const lastCall = axios.get.mock.calls[axios.get.mock.calls.length - 1][0];
    expect(lastCall).not.toContain('fulltext');
  });

  test('Sort change updates URL and triggers API call', async () => {
    axios.get.mockClear();
    await act(async () => {
      renderWithProviders(<DatasetSearch rootUrl={rootUrl} />);
    });
    const callsBefore = axios.get.mock.calls.length;

    const sortSelect = screen.getByLabelText('Sort', { selector: 'select' });
    await act(() => {
      fireEvent.change(sortSelect, { target: { value: 'titleAZ' } });
    });

    const newCalls = axios.get.mock.calls.slice(callsBefore);
    expect(newCalls.length).toBeGreaterThan(0);
    expect(newCalls[newCalls.length - 1][0]).toContain('sort=title');
  });

  test('Clear all filters resets URL', async () => {
    await act(async () => {
      renderWithProviders(<DatasetSearch rootUrl={rootUrl} />, {
        route: '/datasets?theme=Health&fulltext=test',
      });
    });

    await act(() => {
      screen.getByRole('button', { name: 'Clear all filters' }).click();
    });

    // After clearing, API call should have no theme or fulltext
    const lastCall = axios.get.mock.calls[axios.get.mock.calls.length - 1][0];
    expect(lastCall).not.toContain('fulltext');
    expect(lastCall).not.toContain('theme');
  });

  test('API error shows error alert, not "No results found"', async () => {
    // Use a unique fulltext to avoid react-query cache from other tests
    axios.get.mockImplementation(() => Promise.resolve({
      data: { total: '0', facets: [] }
    }));

    await act(async () => {
      jest.useFakeTimers();
      renderWithProviders(<DatasetSearch rootUrl={rootUrl} />, {
        route: '/datasets?fulltext=uniquenocache',
      });
    });

    await waitFor(() => {
      const announcement = screen.getByTestId('currentResults');
      expect(announcement.textContent).toContain('Could not connect to the API');
    });
    // The "No results found" alert should not render because data.results is undefined
    expect(screen.queryByText('No results found.')).not.toBeInTheDocument();
  });
});
