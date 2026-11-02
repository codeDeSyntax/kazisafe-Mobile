import type { ExpoConfig } from "expo/config";

import appJson from "./app.json";

const config: ExpoConfig = {
  ...(appJson.expo as ExpoConfig),
  owner: "josiah-ok",
  runtimeVersion: {
    policy: "appVersion",
  },
  updates: {
    url: "https://u.expo.dev/59970f63-71f3-467b-ae6f-6ba86bd98f63",
    checkAutomatically: "ON_LOAD",
  },
  extra: {
    ...(appJson.expo as ExpoConfig).extra,
    eas: {
      ...((appJson.expo as ExpoConfig).extra?.eas as Record<string, unknown> | undefined),
      projectId:
        process.env.EXPO_PUBLIC_EAS_PROJECT_ID ?? "59970f63-71f3-467b-ae6f-6ba86bd98f63",
    },
  },
};

export default config;
