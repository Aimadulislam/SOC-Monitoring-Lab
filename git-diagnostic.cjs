const fs = require('fs');
const path = require('path');

function getFiles(dir, fileList = []) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    if (file === 'node_modules' || file === '.git' || file === 'dist' || file === '.next') continue;
    const name = path.join(dir, file);
    const stat = fs.statSync(name);
    if (stat.isDirectory()) {
      getFiles(name, fileList);
    } else {
      fileList.push({ name, size: stat.size });
    }
  }
  return fileList;
}

try {
  const allFiles = getFiles(process.cwd());
  allFiles.sort((a, b) => b.size - a.size);
  console.log('--- ALL FILES BY SIZE (Top 30) ---');
  allFiles.slice(0, 30).forEach(f => {
    console.log(`${f.name} - ${(f.size / 1024).toFixed(2)} KB`);
  });
} catch (e) {
  console.error('Error listing files:', e.message);
}
