import type { Meta, StoryObj } from '@storybook/react';
import { http, HttpResponse } from 'msw';
import ProtectedModeAlert from './ProtectedModeAlert';

const STATUS_PATH = '/sites/default/files/dkan_api_status.json';

// Each story uses its own baseUrl so all handlers can live on meta without clashing on the autodocs page.
const PROTECTED_BASE = '/storybook/protected';
const NORMAL_BASE = '/storybook/normal';
const ERROR_BASE = '/storybook/error';

const meta: Meta<typeof ProtectedModeAlert> = {
  title: 'Components/ProtectedModeAlert',
  component: ProtectedModeAlert,
  parameters: {
    layout: 'padded',
    msw: {
      handlers: [
        http.get(`*${PROTECTED_BASE}${STATUS_PATH}`, () => HttpResponse.json({ mode: 'protected' })),
        http.get(`*${NORMAL_BASE}${STATUS_PATH}`, () => HttpResponse.json({ mode: 'normal' })),
        http.get(`*${ERROR_BASE}${STATUS_PATH}`, () => new HttpResponse(null, { status: 404 })),
      ],
    },
    docs: {
      description: {
        component: `
The ProtectedModeAlert component fetches \`${STATUS_PATH}\` from the given \`baseUrl\` and renders a CMS Design System \`Alert\` only when the file reports \`{ "mode": "protected" }\`. Any other mode, a non-OK response, or a network error renders nothing.

**Note:** These stories use MSW (Mock Service Worker) to mock the status file.
        `,
      },
    },
  },
  argTypes: {
    baseUrl: {
      control: 'text',
      description: 'Site root the status file is fetched from. Trailing slashes are stripped.',
    },
    containerClassName: {
      control: 'text',
      description: 'CSS classes for the wrapping div.',
    },
    alertClassName: {
      control: 'text',
      description: 'Additional CSS classes for the Alert (always includes `ds-u-measure--wide`).',
    },
    alertVariation: {
      control: 'select',
      options: ['warn', 'error', 'success', undefined],
      description: 'CMS Design System Alert variation.',
    },
    alertText: {
      control: 'text',
      description: 'Message displayed in the alert.',
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof ProtectedModeAlert>;

export const Default: Story = {
  args: {
    baseUrl: PROTECTED_BASE,
  },
  parameters: {
    docs: {
      description: {
        story: 'The status file reports protected mode, so the default warning alert is shown.',
      },
    },
  },
};

export const CustomContent: Story = {
  args: {
    baseUrl: PROTECTED_BASE,
    alertVariation: 'error',
    alertText: 'Data downloads are temporarily unavailable. Please try again later.',
    containerClassName: 'ds-u-margin-y--3',
  },
  parameters: {
    docs: {
      description: {
        story: 'Protected mode with a custom message, `error` variation, and container spacing class.',
      },
    },
  },
};

export const NotProtected: Story = {
  args: {
    baseUrl: NORMAL_BASE,
  },
  parameters: {
    docs: {
      description: {
        story: 'The status file reports a non-protected mode, so nothing is rendered.',
      },
    },
  },
};

export const StatusFileUnavailable: Story = {
  args: {
    baseUrl: ERROR_BASE,
  },
  parameters: {
    docs: {
      description: {
        story: 'The status file returns a 404, so nothing is rendered and the error is logged to the console.',
      },
    },
  },
};
