import {vaultOperation} from './vault-core.js';

try {
  console.log(vaultOperation(process.argv.slice(2)));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
