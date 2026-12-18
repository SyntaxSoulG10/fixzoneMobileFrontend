import { isOfflineState } from '../useIsOffline';

describe('isOfflineState', () => {
  it.each([
    [{ isConnected: true, isInternetReachable: true }, false],
    [{ isConnected: true, isInternetReachable: null }, false],
    [{ isConnected: null, isInternetReachable: null }, false],
    [{ isConnected: false, isInternetReachable: null }, true],
    [{ isConnected: true, isInternetReachable: false }, true],
  ])('%o -> offline=%s', (state, expected) => {
    expect(isOfflineState(state)).toBe(expected);
  });
});
