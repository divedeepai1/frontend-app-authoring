/**
 * Tutor mounts its own copy of this file over the app at runtime.
 * Keep this in sync so non-Tutor `webpack.dev-tutor` starts still proxy /otel.
 * Tutor wipe of array proxies is re-applied via myplugin patch `mfe-webpack-dev-config`.
 */
const { merge } = require('webpack-merge');
const fs = require('fs');
const { createSignozDevProxy } = require('./webpack.otel');

const baseDevConfig = (
  fs.existsSync('./webpack.dev.config.js')
    ? require('./webpack.dev.config.js')
    : require('@openedx/frontend-build/config/webpack.dev.config.js')
);

const config = merge(baseDevConfig, {
  // CLI args are ignored by `npm run start` — keep Tutor-compatible defaults here.
  devServer: {
    allowedHosts: 'all',
    proxy: {
      '/api/mfe_config/v1': {
        target: 'http://local.openedx.io:8000',
        changeOrigin: true,
      },
    },
  },
});

// webpack-merge replaces array proxies with the object above; restore SigNoz /otel.
const otelProxy = createSignozDevProxy();
if (otelProxy) {
  const existing = config.devServer && config.devServer.proxy;
  if (Array.isArray(existing)) {
    config.devServer.proxy = [...existing, otelProxy];
  } else if (existing && typeof existing === 'object') {
    config.devServer.proxy = [existing, otelProxy];
  } else {
    if (!config.devServer) config.devServer = {};
    config.devServer.proxy = [otelProxy];
  }
}

module.exports = config;
