const { withAndroidManifest } = require('expo/config-plugins');

module.exports = config => withAndroidManifest(config, config => {
  const app = config.modResults.manifest.application[0];
  const name = 'app.activity.PrivacyActivity';
  if (!app.activity.some(activity => activity.$['android:name'] === name)) {
    app.activity.push({
      $: {
        'android:name': name,
        'android:exported': 'true',
        'android:permission': 'android.permission.START_VIEW_PERMISSION_USAGE',
      },
      'intent-filter': [{
        action: [{ $: { 'android:name': 'android.intent.action.VIEW_PERMISSION_USAGE' } }],
        category: [{ $: { 'android:name': 'android.intent.category.HEALTH_PERMISSIONS' } }],
      }],
    });
  }
  return config;
});
