import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, renderHook, waitFor } from '@testing-library/react';
import useProtectedMode from './useProtectedMode';

const STATUS_PATH = '/sites/default/files/dkan_api_status.json';

const fetchMock = jest.fn<typeof fetch>();

const mockFetchResponse = (body: unknown, ok = true, status = 200) => {
  const json = jest.fn<() => Promise<unknown>>().mockResolvedValue(body);
  fetchMock.mockResolvedValue({ ok, status, json } as unknown as Response);
  return json;
};

const flushPromises = () => act(() => new Promise((resolve) => setTimeout(resolve, 0)));

describe('useProtectedMode', () => {
  const originalFetch = global.fetch;
  let consoleErrorSpy: jest.SpiedFunction<typeof console.error>;

  beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock;
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.useRealTimers();
    global.fetch = originalFetch;
    consoleErrorSpy.mockRestore();
  });

  it('polls every two minutes and stops on unmount', async () => {
    jest.useFakeTimers();
    mockFetchResponse({ mode: 'normal' });
    const { result, unmount } = renderHook(() => useProtectedMode({}));

    await act(async () => {});
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result.current).toBe(false);

    mockFetchResponse({ mode: 'protected' });
    await act(async () => { jest.advanceTimersByTime(119999); });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await act(async () => { jest.advanceTimersByTime(1); });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.current).toBe(true);

    mockFetchResponse({ mode: 'normal' });
    await act(async () => { jest.advanceTimersByTime(120000); });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(result.current).toBe(false);

    unmount();
    await act(async () => { jest.advanceTimersByTime(120000); });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('restarts the polling interval when baseUrl changes', async () => {
    jest.useFakeTimers();
    mockFetchResponse({ mode: 'normal' });
    const { rerender } = renderHook(({ baseUrl }) => useProtectedMode({ baseUrl }), {
      initialProps: { baseUrl: 'https://one.example.com' },
    });

    await act(async () => { jest.advanceTimersByTime(60000); });
    rerender({ baseUrl: 'https://two.example.com' });
    expect(fetchMock).toHaveBeenCalledTimes(2);

    await act(async () => { jest.advanceTimersByTime(60000); });
    expect(fetchMock).toHaveBeenCalledTimes(2);

    await act(async () => { jest.advanceTimersByTime(60000); });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock).toHaveBeenLastCalledWith(`https://two.example.com${STATUS_PATH}`, expect.anything());
  });

  it('returns false before the status check resolves', () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const { result } = renderHook(() => useProtectedMode({}));

    expect(result.current).toBe(false);
  });

  it('returns true when the API is in protected mode', async () => {
    mockFetchResponse({ mode: 'protected' });
    const { result } = renderHook(() => useProtectedMode({}));

    await waitFor(() => expect(result.current).toBe(true));
    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });

  it('fetches the status file relative to the site root by default, bypassing the cache', async () => {
    mockFetchResponse({ mode: 'protected' });
    const { result } = renderHook(() => useProtectedMode({}));

    await waitFor(() => expect(result.current).toBe(true));
    expect(fetchMock).toHaveBeenCalledWith(
      STATUS_PATH,
      expect.objectContaining({ cache: 'no-store', signal: expect.any(AbortSignal) })
    );
  });

  it('strips trailing slashes from baseUrl', async () => {
    mockFetchResponse({ mode: 'protected' });
    const { result } = renderHook(() => useProtectedMode({ baseUrl: 'https://example.com/provider-data//' }));

    await waitFor(() => expect(result.current).toBe(true));
    expect(fetchMock).toHaveBeenCalledWith(`https://example.com/provider-data${STATUS_PATH}`, expect.anything());
  });

  it('returns false when the API is not in protected mode', async () => {
    const json = mockFetchResponse({ mode: 'normal' });
    const { result } = renderHook(() => useProtectedMode({}));

    await waitFor(() => expect(json).toHaveBeenCalled());
    await flushPromises();
    expect(result.current).toBe(false);
    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });

  it('returns false when the status response body is null', async () => {
    const json = mockFetchResponse(null);
    const { result } = renderHook(() => useProtectedMode({}));

    await waitFor(() => expect(json).toHaveBeenCalled());
    await flushPromises();
    expect(result.current).toBe(false);
    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });

  it('logs an error and returns false on a non-OK response', async () => {
    const json = mockFetchResponse({ mode: 'protected' }, false, 404);
    const { result } = renderHook(() => useProtectedMode({}));

    await waitFor(() =>
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Protected mode status check failed:',
        expect.objectContaining({ message: 'HTTP error: 404' })
      )
    );
    expect(json).not.toHaveBeenCalled();
    expect(result.current).toBe(false);
  });

  it('logs an error and returns false when the fetch rejects', async () => {
    const networkError = new Error('Network down');
    fetchMock.mockRejectedValue(networkError);
    const { result } = renderHook(() => useProtectedMode({}));

    await waitFor(() =>
      expect(consoleErrorSpy).toHaveBeenCalledWith('Protected mode status check failed:', networkError)
    );
    expect(result.current).toBe(false);
  });

  it('skips the state update when unmounted before the response body resolves', async () => {
    let resolveJson: (value: unknown) => void = () => {};
    const json = jest.fn(() => new Promise((resolve) => { resolveJson = resolve; }));
    fetchMock.mockResolvedValue({ ok: true, status: 200, json } as unknown as Response);

    const { result, unmount } = renderHook(() => useProtectedMode({}));
    await waitFor(() => expect(json).toHaveBeenCalled());

    const signal = fetchMock.mock.calls[0][1]?.signal;
    unmount();
    expect(signal?.aborted).toBe(true);

    await act(async () => {
      resolveJson({ mode: 'protected' });
    });
    expect(result.current).toBe(false);
    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });

  it('does not log an error when the fetch is aborted on unmount', async () => {
    fetchMock.mockImplementation(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
        })
    );

    const { unmount } = renderHook(() => useProtectedMode({}));
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());

    unmount();
    await flushPromises();
    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });

  it('aborts the previous request and refetches when baseUrl changes', async () => {
    mockFetchResponse({ mode: 'protected' });
    const { result, rerender } = renderHook(({ baseUrl }) => useProtectedMode({ baseUrl }), {
      initialProps: { baseUrl: 'https://one.example.com' },
    });
    await waitFor(() => expect(result.current).toBe(true));

    rerender({ baseUrl: 'https://two.example.com' });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));

    const [firstCall, secondCall] = fetchMock.mock.calls;
    expect(firstCall[1]?.signal?.aborted).toBe(true);
    expect(secondCall[0]).toBe(`https://two.example.com${STATUS_PATH}`);
  });
});
