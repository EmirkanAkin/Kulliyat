const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const root = path.resolve(__dirname, '../..');
const config = getDefaultConfig(__dirname);

// Ortak çekirdek bu klasörün dışında durur; bağımlılıklar yalnız buradaki node_modules'tan okunur.
config.watchFolders = [path.join(root, 'packages/core')];
config.resolver.nodeModulesPaths = [path.join(__dirname, 'node_modules')];

const safeDecoder = path.join(__dirname, 'lib/decode-uri.js');
config.resolver.resolveRequest = (context, name, platform) =>
  name === 'decode-uri-component' ? { type: 'sourceFile', filePath: safeDecoder } : context.resolveRequest(context, name, platform);

module.exports = config;
