const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const MANIFEST_PATH = path.join(ROOT, 'android', 'app', 'src', 'main', 'AndroidManifest.xml');
const GRADLE_PATH = path.join(ROOT, 'android', 'app', 'build.gradle');

function patchManifest() {
  if (!fs.existsSync(MANIFEST_PATH)) {
    throw new Error(`AndroidManifest.xml not found at ${MANIFEST_PATH}. Run "npx cap add android" first.`);
  }
  let xml = fs.readFileSync(MANIFEST_PATH, 'utf8');

  // Ensure cleartext traffic is allowed (HTTP/WS to DuckDNS or LAN server)
  if (!/<application\b/.test(xml)) {
    throw new Error('Could not find <application> tag in AndroidManifest.xml');
  }
  if (/android:usesCleartextTraffic=/.test(xml)) {
    xml = xml.replace(/android:usesCleartextTraffic="[^"]*"/, 'android:usesCleartextTraffic="true"');
  } else {
    xml = xml.replace(/<application\b/, '<application\n        android:usesCleartextTraffic="true"');
  }

  // Ensure MainActivity runs in landscape
  const activityRegex = /<activity\b[^>]*android:name="[^"]*MainActivity"[^>]*>/;
  const match = xml.match(activityRegex);
  if (!match) {
    throw new Error('Could not find MainActivity <activity> tag in AndroidManifest.xml');
  }
  let tag = match[0];
  if (/android:screenOrientation=/.test(tag)) {
    tag = tag.replace(/android:screenOrientation="[^"]*"/, 'android:screenOrientation="sensorLandscape"');
  } else {
    tag = tag.replace(/<activity\b/, '<activity\n            android:screenOrientation="sensorLandscape"');
  }
  xml = xml.replace(match[0], tag);

  fs.writeFileSync(MANIFEST_PATH, xml, 'utf8');
  console.log('[KOSMOBRAWL] Patched AndroidManifest.xml (cleartext + sensorLandscape)');
}

function patchGradle() {
  if (!fs.existsSync(GRADLE_PATH)) {
    throw new Error(`android/app/build.gradle not found at ${GRADLE_PATH}.`);
  }
  let gradle = fs.readFileSync(GRADLE_PATH, 'utf8');
  let changed = false;

  const vCodeRaw = process.env.ANDROID_VERSION_CODE;
  if (vCodeRaw !== undefined && vCodeRaw !== '') {
    const vCode = parseInt(vCodeRaw, 10);
    if (!Number.isInteger(vCode) || vCode <= 0) {
      throw new Error(`Invalid ANDROID_VERSION_CODE: ${vCodeRaw}`);
    }
    if (!/versionCode\s+\d+/.test(gradle)) {
      throw new Error('Could not find versionCode in android/app/build.gradle');
    }
    gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${vCode}`);
    changed = true;
    console.log(`[KOSMOBRAWL] Set versionCode ${vCode}`);
  }

  const vName = process.env.ANDROID_VERSION_NAME;
  if (vName !== undefined && vName !== '') {
    if (!/versionName\s+"[^"]*"/.test(gradle)) {
      throw new Error('Could not find versionName in android/app/build.gradle');
    }
    gradle = gradle.replace(/versionName\s+"[^"]*"/, `versionName "${vName}"`);
    changed = true;
    console.log(`[KOSMOBRAWL] Set versionName "${vName}"`);
  }

  if (changed) {
    fs.writeFileSync(GRADLE_PATH, gradle, 'utf8');
  }
}

patchManifest();
patchGradle();
