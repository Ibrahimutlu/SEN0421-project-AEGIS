const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 24 || (major === 24 && minor < 12)) {
  console.error(`Node.js 24.12 or newer is required. Current version: ${process.versions.node}.`);
  process.exit(1);
}
