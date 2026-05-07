import type { EncodedFiles, FileTree, FidelityReport, DistillerArtifacts } from '@llm-web-encoder/core';

export type JobStatus = 'pending' | 'running' | 'done' | 'error';

export interface EncodeJob {
  type: 'encode';
  id: string;
  status: JobStatus;
  provider: string;
  createdAt: number;
  artifacts?: DistillerArtifacts;
  error?: string;
}

export interface DecodeJob {
  type: 'decode';
  id: string;
  status: JobStatus;
  provider: string;
  createdAt: number;
  files?: FileTree;
  error?: string;
}

export interface CompareResult {
  provider: string;
  artifacts: DistillerArtifacts;
  decoded: FileTree;
  fidelity: FidelityReport;
  structural: number;
}

export interface CompareJob {
  type: 'compare';
  id: string;
  status: JobStatus;
  providers: string[];
  createdAt: number;
  results?: CompareResult[];
  error?: string;
}

export type Job = EncodeJob | DecodeJob | CompareJob;

type JobInit = Job extends infer T ? T extends Job ? Omit<T, 'id' | 'createdAt' | 'status'> : never : never;

const jobs = new Map<string, Job>();

export function createJob(partial: JobInit): Job {
  const id = Math.random().toString(36).slice(2, 10);
  const job = { ...partial, id, status: 'pending' as JobStatus, createdAt: Date.now() } as Job;
  jobs.set(id, job);
  return job;
}

export function getJob(id: string): Job | undefined {
  return jobs.get(id);
}

export function updateJob(id: string, update: Partial<Job>) {
  const job = jobs.get(id);
  if (job) jobs.set(id, { ...job, ...update } as Job);
}
