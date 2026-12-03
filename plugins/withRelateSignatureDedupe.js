// Xcode Archive fails with "RelateFFI.xcframework-ios.signature couldn't be copied
// to Signatures because an item with the same name already exists": the Relate SPM
// binary target (pulled in by modules/relate-store) gets its signature collected
// twice. Same workaround @react-native-firebase applies for its own xcframeworks:
// delete the top-level duplicate in a build phase on the app target.
const { withXcodeProject } = require('expo/config-plugins');

const PHASE_NAME = '[BigBrain] Remove duplicate RelateFFI xcframework signature files';

module.exports = function withRelateSignatureDedupe(config) {
  return withXcodeProject(config, (cfg) => {
    const project = cfg.modResults;
    const phases = project.hash.project.objects.PBXShellScriptBuildPhase || {};
    const exists = Object.values(phases).some(
      (p) => typeof p === 'object' && typeof p.name === 'string' && p.name.includes(PHASE_NAME),
    );
    if (!exists) {
      project.addBuildPhase([], 'PBXShellScriptBuildPhase', PHASE_NAME, project.getFirstTarget().uuid, {
        shellPath: '/bin/sh',
        shellScript: [
          'rm -f "${CONFIGURATION_BUILD_DIR}"/RelateFFI.xcframework-ios.signature',
          'rm -f "${CONFIGURATION_BUILD_DIR}"/RelateFFI.xcframework-ios-simulator.signature',
          '',
        ].join('\n'),
      });
    }
    return cfg;
  });
};
