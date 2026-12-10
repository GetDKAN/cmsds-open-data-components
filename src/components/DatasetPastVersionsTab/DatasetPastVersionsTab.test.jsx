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
    pastVersions={{
      startDate: "January 1, 2025",
      emptyMessage: (link, date) => <>No versions since {date}. {link}</>,
      populatedMessage: (link, date) => <>Versions since {date}. {link}</>,
      archiveLink: { url: "/collections/health/history", label: "Health collection archives" },
    }}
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
    expect(axios.get.mock.calls[0][0]).toContain('/archive/individual/relative/identifier/demo');
    const yearButtons = screen.getAllByRole('button');
    expect(yearButtons.map((button) => button.textContent)).toEqual(['2026', '2025']);
    const dates = screen.getAllByRole('link').filter((link) => link.querySelector('span')).map((link) => link.querySelector('span').textContent);
    expect(dates).toEqual(['9/30/2026', '7/1/2026', '12/1/2025']);
    expect(screen.getByRole('link', { name: 'Download 9/30/2026 version (CSV, 8 MB)' })).toHaveAttribute('href', versions.data[0].resource_files[0]);
    expect(screen.getByRole('link', { name: 'Health collection archives' })).toHaveAttribute('href', '/collections/health/history');
    expect(screen.getByText(/Versions since January 1, 2025/)).toBeInTheDocument();
    expect(screen.getAllByText('CSV')).toHaveLength(3);
    expect(screen.getByText((_, element) =>
      element.classList.contains('total-size') && element.textContent.replace(/\s/g, ' ').trim() === '8 MB'
    )).toBeInTheDocument();

    expect(screen.getByText((_, element) =>
      element.classList.contains('total-size') && element.textContent.replace(/\s/g, ' ').trim() === '23 KB'
    )).toBeInTheDocument();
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

  it('shows the configured empty-state message and supplied archive link', async () => {
    axios.get.mockResolvedValueOnce({ data: { data: [], meta: {} } });
    renderTab();
    expect(await screen.findByText(/No versions since January 1, 2025/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Health collection archives' })).toHaveAttribute('href', '/collections/health/history');
  });

  it('shows a loading state while fetching', () => {
    axios.get.mockReturnValueOnce(new Promise(() => {}));
    renderTab();
    expect(screen.getByRole('status')).toHaveTextContent('Loading past versions');
  });

  it('does not fetch while the tab is inactive', () => {
    renderWithProviders(
      <DatasetPastVersionsTab
        id="demo" rootUrl="/api/1" isActive={false}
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
  it('renders a generic empty message when the site omits a date and archive link', async () => {
    axios.get.mockResolvedValueOnce({ data: { data: [], meta: {} } });
    renderWithProviders(
      <DatasetPastVersionsTab id="demo" rootUrl="/api/1" isActive />,
      { queryClient: createTestQueryClient() },
    );
    expect(await screen.findByText('No past versions of this dataset are available yet.')).toBeInTheDocument();
    expect(screen.queryByText(/Archives began/)).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /archives/i })).not.toBeInTheDocument();
  });
});
