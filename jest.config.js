module.exports = {
  testEnvironment: 'jest-environment-jsdom',
  transform: {
    '^.+\\.vue$': '@vue/vue3-jest',
    '^.+\\.js$': '<rootDir>/tests/babel-transformer.js'
  },
  globals: {
    // @vue/vue3-jest reads vueJestConfig from globals['vue-jest']
    // Path must be relative (no <rootDir> token) since vue-jest resolves it via process.cwd()
    'vue-jest': {
      transform: {
        js: './tests/babel-transformer.js'
      }
    }
  },
  moduleNameMapper: {
    '^src/(.*)$': '<rootDir>/src/$1',
    '^layouts/(.*)$': '<rootDir>/src/layouts/$1',
    '^pages/(.*)$': '<rootDir>/src/pages/$1',
    '^quasar$': '<rootDir>/tests/__mocks__/quasar.js',
    '\\.(css|sass|scss)$': '<rootDir>/tests/__mocks__/fileMock.js'
  },
  collectCoverageFrom: [
    'src/**/*.{vue,js}',
    '!src/boot/firebase.js',
    '!src/css/**'
  ],
  coverageThreshold: {
    global: {
      lines: 20
    }
  }
}
