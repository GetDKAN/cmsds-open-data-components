import React from 'react';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/jest-globals';
import useProtectedMode from '../../services/useProtectedMode';
import ProtectedModeAlert from './ProtectedModeAlert';

jest.mock('../../services/useProtectedMode');

const mockUseProtectedMode = jest.mocked(useProtectedMode);

const DEFAULT_TEXT =
  "We're sorry. The site is experiencing a high volume of requests, so some features are temporarily unavailable.";

describe('<ProtectedModeAlert />', () => {
  beforeEach(() => {
    mockUseProtectedMode.mockReset();
  });

  it('renders the default alert when in protected mode', () => {
    mockUseProtectedMode.mockReturnValue(true);
    const { container } = render(<ProtectedModeAlert />);

    expect(screen.getByText(DEFAULT_TEXT)).toBeInTheDocument();
    const alert = container.querySelector('.ds-c-alert');
    expect(alert).toHaveClass('ds-c-alert--warn', 'ds-u-measure--wide');
    expect(alert?.className).not.toMatch(/\s$/);
  });

  it('renders nothing when not in protected mode', () => {
    mockUseProtectedMode.mockReturnValue(false);
    const { container } = render(<ProtectedModeAlert />);

    expect(container).toBeEmptyDOMElement();
  });

  it('passes an empty baseUrl to the hook by default', () => {
    mockUseProtectedMode.mockReturnValue(false);
    render(<ProtectedModeAlert />);

    expect(mockUseProtectedMode).toHaveBeenCalledWith({ baseUrl: '' });
  });

  it('passes the provided baseUrl to the hook', () => {
    mockUseProtectedMode.mockReturnValue(false);
    render(<ProtectedModeAlert baseUrl="https://example.com/provider-data" />);

    expect(mockUseProtectedMode).toHaveBeenCalledWith({ baseUrl: 'https://example.com/provider-data' });
  });

  it('applies custom text, variation, and class names', () => {
    mockUseProtectedMode.mockReturnValue(true);
    const { container } = render(
      <ProtectedModeAlert
        alertText="Custom message"
        alertVariation="error"
        alertClassName="custom-alert"
        containerClassName="custom-container"
      />
    );

    expect(screen.getByText('Custom message')).toBeInTheDocument();
    expect(container.firstChild).toHaveClass('custom-container');
    expect(container.querySelector('.ds-c-alert')).toHaveClass(
      'ds-c-alert--error',
      'ds-u-measure--wide',
      'custom-alert'
    );
  });

  it('omits the class attribute on the container when containerClassName is not set', () => {
    mockUseProtectedMode.mockReturnValue(true);
    const { container } = render(<ProtectedModeAlert />);

    expect(container.firstChild).not.toHaveAttribute('class');
  });
});
