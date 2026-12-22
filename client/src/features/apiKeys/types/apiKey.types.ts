// What the server sends. ObjectIds and Dates travel as strings in JSON.
export interface ApiKey {
  id: string;
  projectId: string;
  name: string;
  keyPrefix: string;
  createdAt: string;
  lastUsedAt?: string;
  revokedAt?: string;
}
