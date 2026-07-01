const { execSync } = require('child_process');

try {
  console.log('--- GIT STATUS ---');
  console.log(execSync('git status', { encoding: 'utf8' }));
} catch (e) {
  console.error('Git status error:', e.message);
}

try {
  console.log('--- GIT REMOTES ---');
  console.log(execSync('git remote -v', { encoding: 'utf8' }));
} catch (e) {
  console.error('Git remote error:', e.message);
}

try {
  console.log('--- GIT RECENT COMMITS ---');
  console.log(execSync('git log -n 5 --oneline', { encoding: 'utf8' }));
} catch (e) {
  console.error('Git log error:', e.message);
}

try {
  console.log('--- GIT BRANCH ---');
  console.log(execSync('git branch -a', { encoding: 'utf8' }));
} catch (e) {
  console.error('Git branch error:', e.message);
}
