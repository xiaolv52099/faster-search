const useAzureTrustedSigning = process.env.WIN_SIGN_PROVIDER === 'azure';

const config = {
  appId: 'com.fastersearch.app',
  productName: 'FasterSearch',
  directories: {
    output: 'release',
    buildResources: 'build',
  },
  files: [
    'dist/**/*',
    'assets/**/*',
    'package.json',
  ],
  extraFiles: [
    {
      from: 'dist/mcp',
      to: '.',
      filter: ['cli.mjs'],
    },
    {
      from: 'dist/mcp-runtime',
      to: '.',
      filter: ['node_modules/**/*', 'rg', 'rg.exe'],
    },
  ],
  win: {
    target: ['nsis'],
    icon: 'icon.ico',
    signAndEditExecutable: true,
    verifyUpdateCodeSignature: false,
  },
  mac: {
    target: ['dmg'],
    icon: 'icon.png',
    category: 'public.app-category.developer-tools',
  },
  nsis: {
    oneClick: false,
    allowToChangeInstallationDirectory: true,
    createDesktopShortcut: true,
    createStartMenuShortcut: true,
  },
};

if (useAzureTrustedSigning) {
  config.win.azureSignOptions = {
    endpoint: process.env.AZURE_TRUSTED_SIGNING_ENDPOINT,
    codeSigningAccountName: process.env.AZURE_TRUSTED_SIGNING_ACCOUNT_NAME,
    certificateProfileName: process.env.AZURE_TRUSTED_SIGNING_CERT_PROFILE_NAME,
    publisherName: process.env.AZURE_TRUSTED_SIGNING_PUBLISHER_NAME,
    timestampRfc3161: process.env.AZURE_TRUSTED_SIGNING_TIMESTAMP_URL,
  };
}

module.exports = config;
