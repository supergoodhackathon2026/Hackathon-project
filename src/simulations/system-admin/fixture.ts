import type { SystemCatalog } from './model';

/** Neutral demonstration fixture, not the Job 7 solution or incident. */
export const trainingSystem: SystemCatalog = {
  software: [
    { id: 'core', name: 'Harbor Runtime', version: '3.2.1', publisher: 'Harbor Systems (fictional)', purpose: 'Shared scheduling and service coordination' },
    { id: 'docs', name: 'Papertrail Workspace', version: '2.4.0', publisher: 'Papertrail Lab (fictional)', purpose: 'Document indexing and search' },
    { id: 'monitor', name: 'Beacon Console', version: '1.8.3', publisher: 'Beacon Lab (fictional)', purpose: 'Local service health summaries' },
  ],
  processes: [
    { id: 'scheduler', softwareId: 'core', name: 'Task Scheduler', description: 'Coordinates background tasks and provides scheduling events.', owner: 'service-runtime', requires: [] },
    { id: 'indexer', softwareId: 'docs', name: 'Document Indexer', description: 'Builds a local index of fictional workspace documents.', owner: 'service-documents', requires: ['scheduler'] },
    { id: 'search', softwareId: 'docs', name: 'Workspace Search', description: 'Provides search using the document index.', owner: 'service-documents', requires: ['indexer'] },
    { id: 'health', softwareId: 'monitor', name: 'Health Reporter', description: 'Displays independent simulated health observations.', owner: 'service-monitor', requires: [] },
  ],
};
