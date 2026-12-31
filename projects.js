import path from 'node:path';

export function inside(dir, file) {
  const rel = path.relative(dir, file);
  return !rel || (!path.isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + path.sep));
}

export function checkProject(root, { home, state, vaults, packageDir }) {
  const volume = path.parse(root).root;
  const relative = path.relative(volume, root);
  const windows = process.platform === 'win32';
  const system = windows
    ? [process.env.SystemRoot, process.env.ProgramFiles, process.env['ProgramFiles(x86)'],
       process.env.ProgramData, process.env.LOCALAPPDATA, process.env.APPDATA]
    : ['bin', 'boot', 'dev', 'etc', 'lib', 'lib64', 'proc', 'root', 'run',
       'sbin', 'sys', 'usr', 'var', 'System', 'Library'].map(name => path.join(volume, name));
  // A test or portable home can itself be below a system temporary directory.
  const protectedSystem = system.some(dir => dir && inside(dir, root) &&
    !(inside(dir, home) && inside(home, root)));
  const windowsTree = /^(windows|program files( \(x86\))?|programdata|system volume information|\$recycle\.bin)([\\/]|$)/i;
  const mounted = /^mnt\/([a-z])(?:\/(.*))?$/i.exec(relative);
  const self = path.relative(root, packageDir) === '';
  if (root === volume || inside(root, home) || protectedSystem ||
      (windows && windowsTree.test(relative)) ||
      (mounted && (!mounted[2] || windowsTree.test(mounted[2]))) ||
      [state, vaults].some(dir => inside(dir, root) || inside(root, dir)) ||
      (!self && (inside(packageDir, root) || inside(root, packageDir))) ||
      (self && relative.split(path.sep).some(part => part.toLowerCase() === 'node_modules'))) {
    throw Error('Choose a separate project directory.');
  }
}
