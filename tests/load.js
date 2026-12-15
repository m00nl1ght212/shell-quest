// Loads the app's classic browser scripts into a sandbox and returns the named globals.
const fs = require('fs'), path = require('path'), vm = require('vm');
module.exports = (files, names) => vm.runInNewContext(
  files.map(f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')).join('\n;\n') + `\n;({${names.join(',')}})`,
  { console });
