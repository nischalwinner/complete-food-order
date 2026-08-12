module.exports = {
  root: true,
  extends: ["@restaurant-platform/eslint-config"],
  parserOptions: {
    project: "./tsconfig.json",
    tsconfigRootDir: __dirname
  },
  env: {
    node: true
  }
};
