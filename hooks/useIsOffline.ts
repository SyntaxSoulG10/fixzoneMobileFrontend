import { useEffect, useState } from 'react';
import NetInfo, { NetInfoState } from '@react-native-community/netinfo';

/** Offline only when NetInfo is sure; unknown (null) counts as online. */
export function isOfflineState(state: Pick<NetInfoState, 'isConnected' | 'isInternetReachable'>): boolean {
  return state.isConnected === false || state.isInternetReachable === false;
}

export function useIsOffline(): boolean {
  const [offline, setOffline] = useState(false);

  useEffect(() => NetInfo.addEventListener(state => setOffline(isOfflineState(state))), []);

  return offline;
}
