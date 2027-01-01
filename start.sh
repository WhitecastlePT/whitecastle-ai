#!/bin/bash
# Use the Linux runtime inside WSL. Ignore relative PATH entries.
script=${BASH_SOURCE[0]}
[[ $script == */* ]] || script=./$script
root=$(CDPATH= cd -P -- "${script%/*}" && pwd -P) || exit 1
IFS=: read -r -a dirs <<< "$PATH"
for dir in "${dirs[@]}"; do
  [[ $dir == /* && -f $dir/node && -x $dir/node ]] || continue
  [[ $dir -ef . || $dir -ef $root ]] && continue
  if "$dir/node" -e 'process.exit(/^v[0-9]+[.][0-9]+[.][0-9]+$/.test(process.version) && parseInt(process.versions.node,10) >= 22 ? 0 : 1)' >/dev/null 2>&1; then
    exec "$dir/node" "$root/cli.js"
  fi
  break
done
echo 'WCAI needs a working Node.js 22+ on PATH. No setup started.' >&2
echo 'Get Node.js with npm for Linux (inside the distribution on WSL2) from https://nodejs.org/en/download' >&2
echo 'Open a new terminal, check node --version and retry bash ./start.sh' >&2
exit 1
