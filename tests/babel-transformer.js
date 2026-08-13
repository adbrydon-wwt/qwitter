/**
 * Custom babel-jest transformer for Jest tests.
 * Uses @babel/preset-env with modules:'commonjs' so vue-jest-extracted
 * scripts are converted to CJS without touching babel.config.js.
 */
const babelJest = require('babel-jest')

module.exports = babelJest.default
  ? babelJest.default.createTransformer({
      configFile: false,
      presets: [
        ['@babel/preset-env', { targets: { node: 'current' } }]
      ]
    })
  : babelJest.createTransformer({
      configFile: false,
      presets: [
        ['@babel/preset-env', { targets: { node: 'current' } }]
      ]
    })
