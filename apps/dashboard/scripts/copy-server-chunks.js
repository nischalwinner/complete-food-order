const fs = require('fs');
const path = require('path');

const serverDir = path.join(__dirname, '..', '.next', 'server');
const chunksDir = path.join(serverDir, 'chunks');

if (!fs.existsSync(chunksDir)) {
  console.error('No chunks directory found at', chunksDir);
  process.exit(0);
}

const files = fs.readdirSync(chunksDir).filter(f => f.endsWith('.js'));
for (const file of files) {
  const src = path.join(chunksDir, file);
  const dest = path.join(serverDir, file);
  try {
    fs.copyFileSync(src, dest);
    console.log('Copied', src, '->', dest);
  } catch (err) {
    console.error('Failed to copy', src, err);
  }
}
