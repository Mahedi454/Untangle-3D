const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
// 3D building models (GLB) are bundled as plain assets and read by src/components/kingdom/model3d.
config.resolver.assetExts.push('glb');
module.exports = config;
