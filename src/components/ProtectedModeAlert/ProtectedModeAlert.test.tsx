import React from 'react';
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/jest-globals';
import ProtectedModeAlert from './ProtectedModeAlert';

const DEFAULT_TEXT =
  "We're sorry. The site is experiencing a high volume of requests, so some features are temporarily unavailable.";
const STATUS_PATH = '/sites/default/files/dkan_api_status.json';

const fetchMock = jest.fn<typeof fetch>();

const mockFetchResponse = (body: unknown, ok = true, status = 200) => {
  const json = jest.fn<() => Promise<unknown>>().mockResolvedValue(body);
  fetchMock.mockResolvedValue({ ok, status, json } as unknown as Response);
  return json;
};

const flushPromises = () => act(() => new Promise((resolve) => setTimeout(resolve, 0)));

describe('<ProtectedModeAlert />', () => {
  const originalFetch = global.fetch;
  let consoleErrorSpy: jest.SpiedFunction<typeof console.error>;

  beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock;
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    global.fetch = originalFetch;
    consoleErrorSpy.mockRestore();
  });

  it('renders the default alert when the API is in protected mode', async () => {
    mockFetchResponse({ mode: 'protected' });
    const { container } = render(<ProtectedModeAlert />);

    expect(await screen.findByText(DEFAULT_TEXT)).toBeInTheDocument();
    const alert = container.querySelector('.ds-c-alert');
    expect(alert).toHaveClass('ds-c-alert--warn', 'ds-u-measure--wide');
    expect(alert?.className).not.toMatch(/\s$/);
    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });

  it('fetches the status file relative to the site root by default, bypassing the cache', async () => {
    mockFetchResponse({ mode: 'protected' });
    render(<ProtectedModeAlert />);

    await screen.findByText(DEFAULT_TEXT);
    expect(fetchMock).toHaveBeenCalledWith(
      STATUS_PATH,
      expect.objectContaining({ cache: 'no-store', signal: expect.any(AbortSignal) })
    );
  });

  it('strips trailing slashes from baseUrl', async () => {
    mockFetchResponse({ mode: 'protected' });
    render(<ProtectedModeAlert baseUrl="https://example.com/provider-data//" />);

    await screen.findByText(DEFAULT_TEXT);
    expect(fetchMock).toHaveBeenCalledWith(`https://example.com/provider-data${STATUS_PATH}`, expect.anything());
  });

  it('applies custom text, variation, and class names', async () => {
    mockFetchResponse({ mode: 'protected' });
    const { container } = render(
      <ProtectedModeAlert
        alertText="Custom message"
        alertVariation="error"
        alertClassName="custom-alert"
        containerClassName="custom-container"
      />
    );

    expect(await screen.findByText('Custom message')).toBeInTheDocument();
    expect(container.firstChild).toHaveClass('custom-container');
    expect(container.querySelector('.ds-c-alert')).toHaveClass(
      'ds-c-alert--error',
      'ds-u-measure--wide',
      'custom-alert'
    );
  });

  it('omits the class attribute on the container when containerClassName is not set', async () => {
    mockFetchResponse({ mode: 'protected' });
    const { container } = render(<ProtectedModeAlert />);

    await screen.findByText(DEFAULT_TEXT);
    expect(container.firstChild).not.toHaveAttribute('class');
  });

  it('renders nothing when the API is not in protected mode', async () => {
    const json = mockFetchResponse({ mode: 'normal' });
    const { container } = render(<ProtectedModeAlert />);

    await waitFor(() => expect(json).toHaveBeenCalled());
    await flushPromises();
    expect(container).toBeEmptyDOMElement();
    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });

  it('renders nothing when the status response body is null', async () => {
    const json = mockFetchResponse(null);
    const { container } = render(<ProtectedModeAlert />);

    await waitFor(() => expect(json).toHaveBeenCalled());
    await flushPromises();
    expect(container).toBeEmptyDOMElement();
    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });

  it('logs an error and renders nothing on a non-OK response', async () => {
    const json = mockFetchResponse({ mode: 'protected' }, false, 404);
    const { container } = render(<ProtectedModeAlert />);

    await waitFor(() =>
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Protected mode status check failed:',
        expect.objectContaining({ message: 'HTTP error: 404' })
      )
    );
    expect(json).not.toHaveBeenCalled();
    expect(container).toBeEmptyDOMElement();
  });

  it('logs an error and renders nothing when the fetch rejects', async () => {
    const networkError = new Error('Network down');
    fetchMock.mockRejectedValue(networkError);
    const { container } = render(<ProtectedModeAlert />);

    await waitFor(() =>
      expect(consoleErrorSpy).toHaveBeenCalledWith('Protected mode status check failed:', networkError)
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('skips the state update when unmounted before the response body resolves', async () => {
    let resolveJson: (value: unknown) => void = () => {};
    const json = jest.fn(() => new Promise((resolve) => { resolveJson = resolve; }));
    fetchMock.mockResolvedValue({ ok: true, status: 200, json } as unknown as Response);

    const { unmount } = render(<ProtectedModeAlert />);
    await waitFor(() => expect(json).toHaveBeenCalled());

    const signal = fetchMock.mock.calls[0][1]?.signal;
    unmount();
    expect(signal?.aborted).toBe(true);

    await act(async () => {
      resolveJson({ mode: 'protected' });
    });
    expect(screen.queryByText(DEFAULT_TEXT)).not.toBeInTheDocument();
    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });

  it('does not log an error when the fetch is aborted on unmount', async () => {
    fetchMock.mockImplementation(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
        })
    );

    const { unmount } = render(<ProtectedModeAlert />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());

    unmount();
    await flushPromises();
    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });

  it('aborts the previous request and refetches when baseUrl changes', async () => {
    mockFetchResponse({ mode: 'protected' });
    const { rerender } = render(<ProtectedModeAlert baseUrl="https://one.example.com" />);
    await screen.findByText(DEFAULT_TEXT);

    rerender(<ProtectedModeAlert baseUrl="https://two.example.com" />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));

    const [firstCall, secondCall] = fetchMock.mock.calls;
    expect(firstCall[1]?.signal?.aborted).toBe(true);
    expect(secondCall[0]).toBe(`https://two.example.com${STATUS_PATH}`);
  });
});
