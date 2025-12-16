// Remote configuration settings
// Currently disabled for offline-first architecture

export const REMOTE_CONFIG = {
  isEnabled: false,
  endpoint: null,
  timeout: 5000,
  retries: 3
};

export const checkConnectivity = async (): Promise<boolean> => {
  return false;
};