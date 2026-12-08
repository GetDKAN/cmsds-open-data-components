import type { Meta, StoryObj } from '@storybook/react';
import { MemoryRouter } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import DatasetPastVersionsTab from './index';
import pastVersions from '../../tests/fixtures/pastVersions.json';

const meta: Meta<typeof DatasetPastVersionsTab> = {
  title: 'Components/DatasetPastVersionsTab',
  component: DatasetPastVersionsTab,
  decorators: [(Story) => <MemoryRouter><Story /></MemoryRouter>],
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
    startDate: 'January 1, 2025',
    emptyMessage: (archiveLink, startDate) => <>No dataset versions since {startDate}. {archiveLink}</>,
    populatedMessage: (archiveLink, startDate) => <>Dataset versions since {startDate}. {archiveLink}</>,
    archiveLinkUrl: '/collections/sample/archive',
    archiveLinkLabel: 'Sample collection archives',
  },
};

export default meta;
type Story = StoryObj<typeof DatasetPastVersionsTab>;

export const Default: Story = {};
