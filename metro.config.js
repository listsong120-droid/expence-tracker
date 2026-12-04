// Metro configuration — https://docs.expo.dev/guides/customizing-metro/
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// expo-document-picker ships a Gradle-only `local-maven-repo` tree. Metro has no
// reason to crawl it, and Windows/OneDrive returns EINVAL for readlink on those
// freshly synced folders, which aborts bundling. Native builds still use the
// directory from Gradle.
config.resolver.blockList = [/[\\/]local-maven-repo[\\/]/];

module.exports = config;
