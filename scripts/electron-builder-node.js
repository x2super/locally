process.argv = [
  process.argv[0],
  ...process.argv.slice(2)
];

require("electron-builder/cli");
