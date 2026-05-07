export interface EncodedFiles {
  agents: string;
  design: string;
  content: string;
  secrets: string;
}

export interface ProjectMap {
  files: ProjectFile[];
  root: string;
}

export interface ProjectFile {
  path: string;
  role: FileRole;
  content: string;
}

export type FileRole =
  | 'route'
  | 'component'
  | 'model'
  | 'migration'
  | 'config'
  | 'style'
  | 'test'
  | 'other';

export interface LLMConfig {
  provider: string;
  model: string;
  apiKey?: string;
  baseUrl?: string;
}

export interface DistillerConfig {
  encoderConfig: LLMConfig;
  criticConfig?: LLMConfig;
  distillerConfig?: LLMConfig;
}

export interface DistillerArtifacts {
  draft: EncodedFiles;
  critique: Record<keyof EncodedFiles, string>;
  final: EncodedFiles;
}

export interface FileTree {
  [path: string]: string;
}

export interface FidelityReport {
  critique: string;
  preserved: string[];
  lost: string[];
  changed: string[];
  score: number;
}

export interface QualityScore {
  visual: number;
  functional: number;
  structural: number;
  composite: number;
}

export interface QualityWeights {
  visual: number;
  functional: number;
  structural: number;
}
