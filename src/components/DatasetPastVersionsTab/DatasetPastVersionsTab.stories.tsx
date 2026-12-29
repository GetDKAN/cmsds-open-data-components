import type { Meta, StoryObj } from '@storybook/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import DatasetPastVersionsTab from './index';
import pastVersions from '../../tests/fixtures/pastVersions.json';
import { createStorybookQueryClient } from '../../../.storybook/queryClient';

const queryClient = createStorybookQueryClient();

const meta: Meta<typeof DatasetPastVersionsTab> = {
  title: 'Components/DatasetPastVersionsTab',
  component: DatasetPastVersionsTab,
  decorators: [(Story) => (
    <MemoryRouter>
      <QueryClientProvider client={queryClient}>
        <Story />
      </QueryClientProvider>
    </MemoryRouter>)],
  parameters: {
    msw: {
      handlers: [
        http.get('**/archive/individual/relative/identifier/xcdc-v8bm', () => HttpResponse.json(pastVersions)),
      ],
    },
  },
  args: {
    id: 'xcdc-v8bm',
    rootUrl: '/api/1',
    isActive: true,
    theme: 'Sample Topic Name',
    pastVersions: {
      startDate: 'January 1, 2025',
      emptyMessage: (archiveLink, startDate) => <>No dataset versions since {startDate}. {archiveLink}</>,
      populatedMessage: (archiveLink, startDate) => <>Dataset versions since {startDate}. {archiveLink}</>,
      topic: {identifier: 'test topic', url: '/test-topic', title: 'Sample Topic Name', topic_icon: 'test'}
    },
  },
};

export default meta;
type Story = StoryObj<typeof DatasetPastVersionsTab>;

export const Default: Story = {};
