module.exports = ({ config }) => {
  const clientId = (process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ??
    process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID ??
    config.extra?.googleIosClientId)?.trim();
  const prefix = clientId?.match(/^([a-z0-9-]+)\.apps\.googleusercontent\.com$/i)?.[1];
  if (!prefix) return config;

  const scheme = `com.googleusercontent.apps.${prefix}`;
  const current = config.ios?.scheme ?? [];
  const currentSchemes = Array.isArray(current) ? current : [current];
  return {
    ...config,
    ios: {
      ...config.ios,
      scheme: [...new Set([...currentSchemes, scheme])],
    },
    extra: {
      ...config.extra,
      googleIosClientId: clientId,
      googleIosRedirectUri: `${scheme}:/oauthredirect`,
    },
  };
};
