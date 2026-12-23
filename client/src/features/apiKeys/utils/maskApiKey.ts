const maskApiKey = (keyPrefix: string): string => `${keyPrefix}${'•'.repeat(12)}`;

export default maskApiKey;
