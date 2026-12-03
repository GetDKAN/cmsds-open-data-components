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
    theme: ['Nursing Homes'],
    topicDetails: [{ identifier: 'nursing-homes', title: 'Nursing Homes', url: 'nursing-homes', topic_icon: '' }],
    isActive: true,
  },
};

export default meta;
type Story = StoryObj<typeof DatasetPastVersionsTab>;

export const Default: Story = {};
