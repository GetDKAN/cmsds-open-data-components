import React from 'react';
import axios from 'axios';
import { renderWithProviders, screen, userEvent, createTestQueryClient } from '../../tests/renderWithProviders';
import DatasetPastVersionsTab from './index';
import versions from '../../tests/fixtures/pastVersions.json';

jest.mock('axios');

const renderTab = () => renderWithProviders(
  <DatasetPastVersionsTab
    id="demo"
    rootUrl="/api/1"
    theme={['Health']}
    topicDetails={[{ identifier: 'health', title: 'Health', url: 'health', topic_icon: '' }]}
    isActive
  />,
  { queryClient: createTestQueryClient() },
);

describe('<DatasetPastVersionsTab />', () => {
  beforeEach(() => {
    axios.get.mockResolvedValue({ data: versions });
  });

  afterEach(() => jest.clearAllMocks());

  it('groups years newest first, sorts entries, skips entries without files and renders download details', async () => {
    renderTab();
    expect(await screen.findByRole('heading', { name: 'Past Versions' })).toBeInTheDocument();
    const yearButtons = screen.getAllByRole('button');
    expect(yearButtons.map((button) => button.textContent)).toEqual(['2026', '2025']);
    const dates = screen.getAllByRole('link').map((link) => link.textContent).filter((text) => /^\d/.test(text));
    expect(dates).toEqual(['9/30/2026', '7/1/2026', '12/1/2025']);
    expect(screen.getByRole('link', { name: 'Download 9/30/2026 version (CSV, 8 MB)' })).toHaveAttribute('href', versions.data[0].resource_files[0]);
    expect(screen.getByText('CSV · 8 MB')).toBeInTheDocument();
    expect(screen.getByText('CSV · 23 KB')).toBeInTheDocument();
    expect(screen.queryByText('6/1/2025')).not.toBeInTheDocument();
    expect(screen.queryByText(/demo_2026/)).not.toBeInTheDocument();
  });

  it('collapses a year and exposes its expanded state accessibly', async () => {
    const user = userEvent.setup();
    renderTab();
    const year = await screen.findByRole('button', { name: '2026' });
    expect(year).toHaveAttribute('aria-expanded', 'true');
    await user.click(year);
    expect(year).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('link', { name: 'Download 9/30/2026 version (CSV, 8 MB)' })).not.toBeInTheDocument();
  });

  it('shows the empty state and topic archive link', async () => {
    axios.get.mockResolvedValueOnce({ data: { data: [], meta: {} } });
    renderTab();
    expect(await screen.findByText(/No past versions of this dataset are available yet/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Health topic archives' })).toHaveAttribute('href', '/archived-data/health');
  });

  it('shows a loading state while fetching', () => {
    axios.get.mockReturnValueOnce(new Promise(() => {}));
    renderTab();
    expect(screen.getByRole('status')).toHaveTextContent('Loading past versions');
  });

  it('does not fetch while the tab is inactive', () => {
    renderWithProviders(
      <DatasetPastVersionsTab
        id="demo" rootUrl="/api/1" theme={[]} topicDetails={[]} isActive={false}
      />,
      { queryClient: createTestQueryClient() },
    );
    expect(axios.get).not.toHaveBeenCalled();
  });

  it('shows an error state if the request fails', async () => {
    axios.get.mockRejectedValueOnce(new Error('Request failed'));
    renderTab();
    expect(await screen.findByRole('alert')).toHaveTextContent('Past versions could not be loaded');
  });
});
