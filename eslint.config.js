// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },
  // The assistant runs on the phone only: nothing in it may reach the network.
  {
    files: ['src/features/assistant/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-globals': [
        'error',
        ...['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource'].map((name) => ({
          name,
          message: 'The assistant runs on the phone only: no network. Read local data through tools/local-data.ts.',
        })),
      ],
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/lib/big-brain-api', '**/big-brain-api', '@react-native-firebase/*', 'expo-network', 'axios'],
              message: 'The assistant runs on the phone only: no network. Read local data through tools/local-data.ts.',
            },
          ],
        },
      ],
    },
  },
]);
