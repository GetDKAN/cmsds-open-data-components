import React from 'react';
import { act, waitFor } from '@testing-library/react';
import axios from 'axios';
import { renderWithProviders, screen } from '../../tests/renderWithProviders';
import Dataset from './index';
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
  test('Passes site-specific past-version messages and archive URL through the Dataset template', async () => {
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
          archiveLink: () => ({ url: '/my-site/archive', label: 'My site archives' }),
        }}
      />,
    );
    expect(await screen.findByText(/Configured since January 1, 2025/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'My site archives' })).toHaveAttribute('href', '/my-site/archive');
    window.history.replaceState({}, '', '/');
  });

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
});
