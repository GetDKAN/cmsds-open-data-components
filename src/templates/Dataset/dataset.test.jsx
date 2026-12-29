import React from 'react';
import { act, fireEvent, waitFor } from '@testing-library/react';
import axios from 'axios';
import { renderWithProviders, screen } from '../../tests/renderWithProviders';
import Dataset from './index';
import * as DatasetOverviewTab from '../../components/DatasetOverviewTab';
import * as dataset from "../../tests/fixtures/dataset";
import * as datasetWithDictionary from "../../tests/fixtures/datasetDescribedBy.json"

const rootUrl = 'http://dkan.com/api/1';
jest.mock('axios');

describe('<Dataset />', () => {
  afterEach(() => {
    jest.useRealTimers();
  });
  beforeEach(async () => {
    await axios.get.mockImplementation((url) => {
      switch (url) {
        case 'http://dkan.com/api/1/metastore/schemas/dataset/items/4eaa5ebe-62f7-402e-a407-963cd380688b':
          return Promise.resolve({data: dataset});
        case 'http://dkan.com/api/1/metastore/schemas/dataset/items/df01c2f8-dc1f-4e79-96cb-8208beaf143c':
          return Promise.resolve({data: datasetWithDictionary});
        case 'https://dkan.com/api/1/metastore/schemas/data-dictionary/items/71ec19df-f5ef-5b99-b43b-e566e22670b7?':
          return Promise.resolve({data: {}});
        case 'http://dkan.com/api/1/metastore/schemas/dataset/items/sitewide-dict-test':
          return Promise.resolve({data: dataset});
        case 'http://dkan.com/api/1/metastore/schemas/dataset/items/no-distribution':
          return Promise.resolve({data: {...dataset, distribution: undefined}});
        case 'http://dkan.com/api/1/metastore/schemas/dataset/items/null-distribution':
          return Promise.resolve({data: {...dataset, distribution: [null]}});
        case 'http://dkan.com/api/1/metastore/schemas/dataset/items/dictionary-banner':
          return Promise.resolve({data: datasetWithDictionary});
        case 'http://dkan.com/api/1/metastore/schemas/dataset/items/missing':
          return Promise.reject(new Error('Not found'));
        default:
          return
      }
    });
  })
  test("Renders correctly", async () => {
    await act(async () => {
      jest.useFakeTimers();
      renderWithProviders(
        <Dataset
          rootUrl={rootUrl}
          id={"4eaa5ebe-62f7-402e-a407-963cd380688b"}
        />,
      );
    });
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Product Data for Newly Reported Drugs in the Medicaid Drug Rebate Program 2024-01-08-to-2024-01-14' }));
    });

  });
  test("Opens the Past Versions tab from the URL hash when enabled", async () => {
    window.history.replaceState({}, '', '/dataset/4eaa5ebe-62f7-402e-a407-963cd380688b#past-versions');
    renderWithProviders(
      <Dataset
        rootUrl={rootUrl}
        id={"4eaa5ebe-62f7-402e-a407-963cd380688b"}
        pastVersions={{ enabled: true }}
      />,
    );
    await waitFor(() => {
      expect(screen.getByRole('tab', { name: /Past Versions/ })).toHaveAttribute('aria-selected', 'true');
    });
    window.history.replaceState({}, '', '/');
  });
  test('Passes site-specific past-version messages through the Dataset template', async () => {
    window.history.replaceState({}, '', '/dataset/4eaa5ebe-62f7-402e-a407-963cd380688b#past-versions');
    axios.get.mockImplementation((url) => {
      if (String(url).includes('/archive/individual/relative/identifier/')) {
        return Promise.resolve({ data: { data: [], meta: {} } });
      }
      return Promise.resolve({ data: dataset });
    });
    renderWithProviders(
      <Dataset
        rootUrl={rootUrl}
        id="4eaa5ebe-62f7-402e-a407-963cd380688b"
        pastVersions={{
          enabled: true,
          startDate: "January 1, 2025",
          emptyMessage: (archiveLink, startDate) => <>Configured since {startDate}. {archiveLink}</>,
        }}
      />,
    );
    expect(await screen.findByText(/Configured since January 1, 2025/)).toBeInTheDocument();
    window.history.replaceState({}, '', '/');
  });
  test('Renders the archive link on the past versions tab if feature is enabled and a topic is passed', () => {
    window.history.replaceState({}, '', '/dataset/4eaa5ebe-62f7-402e-a407-963cd380688b#past-versions');
    renderWithProviders(
      <Dataset
        rootUrl={rootUrl}
        id={"4eaa5ebe-62f7-402e-a407-963cd380688b"}
        pastVersions={{ enabled: true }}
        topicDetails={[{identifier: 'test', url: '/drug-pricing-and-payment', title: 'Drug Pricing and Payment'}]}
      />,
    );
    expect(screen.getByRole('link', { name: 'Drug Pricing and Payment topic archives' })).toHaveAttribute('href', '/archived-data/drug-pricing-and-payment');
  })

  test("Does not render Past Versions tab unless enabled", async () => {
    renderWithProviders(<Dataset rootUrl={rootUrl} id={"4eaa5ebe-62f7-402e-a407-963cd380688b"} />);
    await waitFor(() => expect(screen.queryByRole('tab', { name: /Past Versions/ })).not.toBeInTheDocument());
  });
  test("Renders Data Dictionary tab if dataset has describedBy attribute", async () => {
    await act(async () => {
      jest.useFakeTimers();
      renderWithProviders(
        <Dataset
          rootUrl={rootUrl}
          id={"df01c2f8-dc1f-4e79-96cb-8208beaf143c"}
        />,
      );
    });
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: '2022 General Payment Data' }));
      expect(screen.getByTestId('dataset-dictionary-tab')).toBeInTheDocument();
    });
  });
  test("Does not render Data Dictionary if dataset does not have describedBy attribute", async () => {
    await act(async () => {
      jest.useFakeTimers();
      renderWithProviders(
        <Dataset
          rootUrl={rootUrl}
          id={"4eaa5ebe-62f7-402e-a407-963cd380688b"}
        />,
      );
    });
    await waitFor(() => {
      expect(screen.queryByTestId('dataset-dictionary-tab')).not.toBeInTheDocument();
    });
  });
  test("Renders Data Dictionary tab from site-wide dictionary fields matching the datastore schema", async () => {
    const originalFetch = global.fetch;
    global.fetch = jest.fn((url) => {
      const body = url.startsWith(`${rootUrl}/sitewide-dictionary`)
        ? { data: { fields: [{ name: 'ndc', title: 'NDC', type: 'string', description: 'Drug code' }] } }
        : {
            results: [{ ndc: '123' }],
            count: 1,
            schema: { 'resource-hash': { fields: { ndc: { type: 'text', mysql_type: 'text', description: 'ndc' } } } },
          };
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(body) });
    });
    try {
      renderWithProviders(
        <Dataset
          rootUrl={rootUrl}
          id={"sitewide-dict-test"}
          dataDictionaryUrl="/sitewide-dictionary"
        />,
      );
      await waitFor(() => {
        expect(screen.getByTestId('dataset-dictionary-tab')).toBeInTheDocument();
      });
    } finally {
      global.fetch = originalFetch;
    }
  });

  describe('rendering options', () => {
    const originalFetch = global.fetch;
    const datasetId = '4eaa5ebe-62f7-402e-a407-963cd380688b';
    const dictionaryDatasetId = 'df01c2f8-dc1f-4e79-96cb-8208beaf143c';
    const datasetTitle = 'Product Data for Newly Reported Drugs in the Medicaid Drug Rebate Program 2024-01-08-to-2024-01-14';
    const datastoreBody = {
      results: [{ ndc: '123' }],
      count: 1,
      schema: { 'resource-hash': { fields: { ndc: { type: 'text', mysql_type: 'text', description: 'ndc' } } } },
    };

    beforeEach(() => {
      global.fetch = jest.fn(() =>
        Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(datastoreBody) }),
      );
    });

    afterEach(() => {
      global.fetch = originalFetch;
      window.history.replaceState(null, '', '/');
    });

    test('passes the dataset title to setDatasetTitle', async () => {
      const setDatasetTitle = jest.fn();
      renderWithProviders(<Dataset rootUrl={rootUrl} id={datasetId} setDatasetTitle={setDatasetTitle} />);

      await waitFor(() => expect(setDatasetTitle).toHaveBeenCalledWith(datasetTitle));
    });

    test('renders the not found content when the dataset request fails', async () => {
      renderWithProviders(<Dataset rootUrl={rootUrl} id="missing" />);

      expect(await screen.findByRole('heading', { name: 'Error: Dataset not found' })).toBeInTheDocument();
    });

    test('renders without a data table when the dataset has no distribution', async () => {
      renderWithProviders(<Dataset rootUrl={rootUrl} id="no-distribution" />);

      await screen.findByRole('heading', { name: datasetTitle });
      expect(
        screen.getByText('There is no Data Table associated with this dataset. Data Tables will only display for CSV files.'),
      ).toBeInTheDocument();
    });

    test('hides the API tab when the first distribution is empty', async () => {
      // The real overview tab cannot render a null distribution.
      const overviewSpy = jest.spyOn(DatasetOverviewTab, 'default').mockImplementation(() => null);
      try {
        renderWithProviders(<Dataset rootUrl={rootUrl} id="null-distribution" />);

        await screen.findByRole('heading', { name: datasetTitle });
        expect(screen.getByRole('tab', { name: 'Overview' })).toBeInTheDocument();
        expect(screen.queryByRole('tab', { name: 'API' })).not.toBeInTheDocument();
      } finally {
        overviewSpy.mockRestore();
      }
    });

    test('passes query string conditions to the datastore query', async () => {
      window.history.replaceState(null, '', '/?conditions[0][property]=ndc&conditions[0][value]=123&conditions[0][operator]==');
      renderWithProviders(<Dataset rootUrl={rootUrl} id={datasetId} />);

      await waitFor(() =>
        expect(global.fetch).toHaveBeenCalledWith(expect.stringMatching(/datastore\/query\/.*ndc/)),
      );
    });

    test('renders topic information when the dataset theme matches a topic', async () => {
      const topicDetails = [{ title: 'General Payments', url: 'general-payments', topic_icon: '<svg></svg>' }];
      renderWithProviders(<Dataset rootUrl={rootUrl} id={dictionaryDatasetId} topicDetails={topicDetails} />);

      expect(await screen.findByRole('link', { name: 'Topic Details' })).toHaveAttribute('href', '/topics/general-payments');
    });

    test('renders date details when showDateDetails is true', async () => {
      renderWithProviders(<Dataset rootUrl={rootUrl} id={datasetId} showDateDetails />);

      expect(await screen.findByText(/Last Modified/)).toBeInTheDocument();
      expect(screen.queryByText(/^Updated/)).not.toBeInTheDocument();
    });

    test('renders the updated date as month and year when updateDateMonthYearOnly is true', async () => {
      renderWithProviders(<Dataset rootUrl={rootUrl} id={datasetId} updateDateMonthYearOnly />);

      expect(await screen.findByText('Updated January 2024')).toBeInTheDocument();
    });

    test('applies borderless classes to every tab panel when borderlessTabs is true', async () => {
      const { container } = renderWithProviders(
        <Dataset rootUrl={rootUrl} id={dictionaryDatasetId} borderlessTabs pastVersions={{ enabled: true }} />,
      );

      await screen.findByRole('tab', { name: 'API' });
      expect(container.querySelectorAll('[role="tabpanel"].ds-u-border--0')).toHaveLength(5);
    });

    test('shows the data dictionary banner when enabled and a dictionary exists', async () => {
      // Unique id so the datastore query isn't served from the shared QueryClient cache of earlier tests.
      renderWithProviders(<Dataset rootUrl={rootUrl} id="dictionary-banner" dataDictionaryBanner />);

      expect(
        await screen.findByText('Click on the "Data Dictionary" tab above for full column definitions'),
      ).toBeInTheDocument();
    });

    test('selects the tab from the URL hash and follows hash changes', async () => {
      window.location.hash = '#overview';
      const { rerender } = renderWithProviders(<Dataset rootUrl={rootUrl} id={datasetId} />);

      expect(await screen.findByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true');

      window.location.hash = '#api';
      rerender(<Dataset rootUrl={rootUrl} id={datasetId} />);

      await waitFor(() => expect(screen.getByRole('tab', { name: 'API' })).toHaveAttribute('aria-selected', 'true'));
    });

    test('selects a tab when it is clicked', async () => {
      renderWithProviders(<Dataset rootUrl={rootUrl} id={datasetId} />);

      const overviewTab = await screen.findByRole('tab', { name: 'Overview' });
      expect(overviewTab).toHaveAttribute('aria-selected', 'false');

      fireEvent.click(overviewTab);
      expect(overviewTab).toHaveAttribute('aria-selected', 'true');
    });
  });

  describe('protected mode', () => {
    const STATUS_PATH = '/sites/default/files/dkan_api_status.json';
    const DEFAULT_ALERT_TEXT = "We're sorry. The site is experiencing a high volume of requests, so some features are temporarily unavailable and only one page of data can be displayed. Please try again later.";
    const ALERT_TEXT = 'Protected mode alert';
    const datasetId = '4eaa5ebe-62f7-402e-a407-963cd380688b';
    const originalFetch = global.fetch;
    let statusHandler;
    let consoleErrorSpy;

    const statusResponse = (body, ok = true, status = 200) => {
      const json = jest.fn().mockResolvedValue(body);
      statusHandler = jest.fn(() => Promise.resolve({ ok, status, json }));
      return json;
    };
    const statusCalls = () => global.fetch.mock.calls.filter(([url]) => url.endsWith(STATUS_PATH));
    const flushPromises = () => act(async () => {});

    const renderDataset = (props = {}) =>
      renderWithProviders(
        <Dataset
          rootUrl={rootUrl}
          id={datasetId}
          allowProtectedMode
          protectedModeAlertText={ALERT_TEXT}
          {...props}
        />,
      );

    beforeEach(() => {
      statusHandler = undefined;
      // Non-status requests (e.g. datastore queries) never resolve so only the status check affects the UI.
      global.fetch = jest.fn((url, init) =>
        url.endsWith(STATUS_PATH) ? statusHandler(url, init) : new Promise(() => {}),
      );
      consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
      global.fetch = originalFetch;
      consoleErrorSpy.mockRestore();
    });

    test('does not check the status file when allowProtectedMode is false', async () => {
      statusResponse({ mode: 'protected' });
      renderDataset({ allowProtectedMode: false });

      await screen.findByRole('heading', { name: /Product Data for Newly Reported Drugs/ });
      expect(statusCalls()).toHaveLength(0);
      expect(screen.queryByText(ALERT_TEXT)).not.toBeInTheDocument();
    });

    test('renders a warn alert when the API is in protected mode', async () => {
      statusResponse({ mode: 'protected' });
      renderDataset();

      const alertText = await screen.findByText(ALERT_TEXT);
      expect(alertText.closest('.ds-c-alert')).toHaveClass('ds-c-alert--warn', 'ds-u-measure--wide');
      expect(consoleErrorSpy).not.toHaveBeenCalled();
    });

    test('renders the default alert text when none is provided', async () => {
      statusResponse({ mode: 'protected' });
      renderDataset({ protectedModeAlertText: undefined });

      expect(await screen.findByText(DEFAULT_ALERT_TEXT)).toBeInTheDocument();
    });

    test('fetches the status file relative to the site root by default, bypassing the cache', async () => {
      statusResponse({ mode: 'protected' });
      renderDataset();

      await screen.findByText(ALERT_TEXT);
      expect(global.fetch).toHaveBeenCalledWith(
        STATUS_PATH,
        expect.objectContaining({ cache: 'no-store', signal: expect.any(AbortSignal) }),
      );
    });

    test('strips trailing slashes from baseUrl', async () => {
      statusResponse({ mode: 'protected' });
      renderDataset({ baseUrl: 'https://example.com/provider-data//' });

      await screen.findByText(ALERT_TEXT);
      expect(global.fetch).toHaveBeenCalledWith(`https://example.com/provider-data${STATUS_PATH}`, expect.anything());
    });

    test.each([
      ['not in protected mode', { mode: 'normal' }],
      ['null', null],
    ])('does not render the alert when the status body is %s', async (_label, body) => {
      const json = statusResponse(body);
      renderDataset();

      await waitFor(() => expect(json).toHaveBeenCalled());
      await flushPromises();
      expect(screen.queryByText(ALERT_TEXT)).not.toBeInTheDocument();
      expect(consoleErrorSpy).not.toHaveBeenCalled();
    });

    test('logs an error and does not render the alert on a non-OK response', async () => {
      const json = statusResponse({ mode: 'protected' }, false, 404);
      renderDataset();

      await waitFor(() =>
        expect(consoleErrorSpy).toHaveBeenCalledWith(
          'Protected mode status check failed:',
          expect.objectContaining({ message: 'HTTP error: 404' }),
        ),
      );
      expect(json).not.toHaveBeenCalled();
      expect(screen.queryByText(ALERT_TEXT)).not.toBeInTheDocument();
    });

    test('logs an error and does not render the alert when the fetch rejects', async () => {
      const networkError = new Error('Network down');
      statusHandler = jest.fn(() => Promise.reject(networkError));
      renderDataset();

      await waitFor(() =>
        expect(consoleErrorSpy).toHaveBeenCalledWith('Protected mode status check failed:', networkError),
      );
      expect(screen.queryByText(ALERT_TEXT)).not.toBeInTheDocument();
    });

    test('polls every two minutes and stops on unmount', async () => {
      jest.useFakeTimers();
      statusResponse({ mode: 'normal' });
      const { unmount } = renderDataset();

      await flushPromises();
      expect(statusCalls()).toHaveLength(1);
      expect(screen.queryByText(ALERT_TEXT)).not.toBeInTheDocument();

      statusResponse({ mode: 'protected' });
      await act(async () => { jest.advanceTimersByTime(119999); });
      expect(statusCalls()).toHaveLength(1);

      await act(async () => { jest.advanceTimersByTime(1); });
      expect(statusCalls()).toHaveLength(2);
      expect(screen.getByText(ALERT_TEXT)).toBeInTheDocument();

      statusResponse({ mode: 'normal' });
      await act(async () => { jest.advanceTimersByTime(120000); });
      expect(statusCalls()).toHaveLength(3);
      expect(screen.queryByText(ALERT_TEXT)).not.toBeInTheDocument();

      unmount();
      await act(async () => { jest.advanceTimersByTime(120000); });
      expect(statusCalls()).toHaveLength(3);
    });

    test('aborts the request and skips the state update when unmounted before the response resolves', async () => {
      let resolveJson = () => {};
      const json = jest.fn(() => new Promise((resolve) => { resolveJson = resolve; }));
      statusHandler = jest.fn(() => Promise.resolve({ ok: true, status: 200, json }));
      const { unmount } = renderDataset();

      await waitFor(() => expect(json).toHaveBeenCalled());
      const { signal } = statusCalls()[0][1];
      unmount();
      expect(signal.aborted).toBe(true);

      await act(async () => { resolveJson({ mode: 'protected' }); });
      expect(consoleErrorSpy).not.toHaveBeenCalled();
    });

    test('does not log an error when the fetch is aborted on unmount', async () => {
      statusHandler = jest.fn(
        (_url, init) =>
          new Promise((_resolve, reject) => {
            init.signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
          }),
      );
      const { unmount } = renderDataset();

      await waitFor(() => expect(statusHandler).toHaveBeenCalled());
      unmount();
      await flushPromises();
      expect(consoleErrorSpy).not.toHaveBeenCalled();
    });

    test('aborts the previous request and refetches when baseUrl changes', async () => {
      statusResponse({ mode: 'protected' });
      const { rerender } = renderDataset({ baseUrl: 'https://one.example.com' });
      await screen.findByText(ALERT_TEXT);

      rerender(
        <Dataset
          rootUrl={rootUrl}
          id={datasetId}
          allowProtectedMode
          protectedModeAlertText={ALERT_TEXT}
          baseUrl="https://two.example.com"
        />,
      );
      await waitFor(() => expect(statusCalls()).toHaveLength(2));

      const [firstCall, secondCall] = statusCalls();
      expect(firstCall[1].signal.aborted).toBe(true);
      expect(secondCall[0]).toBe(`https://two.example.com${STATUS_PATH}`);
    });
  });
});
