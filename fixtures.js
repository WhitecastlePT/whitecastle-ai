import path from 'node:path';

// Keep host provider settings and launch paths out of fixtures.
export function testEnv(home, bin = path.join(home, 'bin')) {
  return {
    HOME:home, USERPROFILE:home, LOCALAPPDATA:home, APPDATA:home,
    // Node on Windows needs the actual system directory during startup.
    XDG_DATA_HOME:path.join(home, 'data'),
    ...(process.platform === 'win32' ? {SystemRoot:process.env.SystemRoot,ProgramFiles:path.join(home,'Program Files')} : {}),
    PATH:bin, PATHEXT:'.COM;.EXE;.BAT;.CMD;.PS1', CI:'true', FORCE_COLOR:'0'
  };
}
