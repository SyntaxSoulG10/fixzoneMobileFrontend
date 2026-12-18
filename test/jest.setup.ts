/* eslint-disable @typescript-eslint/no-require-imports -- jest.mock factories must use require() */
/* Global mocks for native modules that have no JS implementation under Jest. */
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.mock('@react-native-community/netinfo', () => require('@react-native-community/netinfo/jest/netinfo-mock.js'));
