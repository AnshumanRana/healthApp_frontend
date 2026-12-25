const fs = require('node:fs/promises');
const path = require('node:path');
const { withFinalizedMod } = require('expo/config-plugins');

// Run from Xcode with the embedded JS bundle. Keep Debug available for Metro.
module.exports = config => withFinalizedMod(config, ['ios', async config => {
  const { platformProjectRoot, projectName } = config.modRequest;
  const scheme = path.join(platformProjectRoot, projectName + '.xcodeproj',
    'xcshareddata', 'xcschemes', projectName + '.xcscheme');
  const xml = await fs.readFile(scheme, 'utf8');
  const launch = /(<LaunchAction\b[^>]*?buildConfiguration\s*=\s*")(Debug|Release)"/;
  if (!launch.test(xml)) throw new Error('Could not find the iOS Run configuration in ' + scheme);
  const updated = xml.replace(launch, '$1Release"');
  if (updated !== xml) await fs.writeFile(scheme, updated);
  return config;
}]);
