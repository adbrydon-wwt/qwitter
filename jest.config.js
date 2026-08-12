module.exports = {
  testEnvironment: 'jsdom',
  transform: {
    '^.+\\.vue$': 'vue-jest',
    '^.+\\.js$': '<rootDir>/tests/babel-transformer.js'
  },
  globals: {
    'vue-jest': {
      transform: {
        // Tell vue-jest to use our custom babel transformer for js script blocks
        // (use absolute path since vue-jest resolves this itself, not via Jest)
        'js': './tests/babel-transformer.js'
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
