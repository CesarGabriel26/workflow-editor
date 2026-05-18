import { WorkflowNodeControl } from './node';

/**
 * Link de conexão entre dois nós no board (fromNode → toNode).
 * Diferente de WorkflowNodeLink, que descreve um socket (input/output) de um nó.
 */
export interface WorkflowLink {
  id: string;
  fromNode: string;
  fromOutput: string;
  toNode: string;
  toInput: string;
}

/**
 * Representação de um nó em formato de importação/exportação (draft).
 * Não possui id, name, inputs, outputs — esses são resolvidos via template no registry.
 */
export interface WorkflowNodeDraft {
  id: string;
  type: string;
  controlls: Pick<WorkflowNodeControl, 'key' | 'value'>[];
  metadata?: any;
  x: number;
  y: number;
}

/** Payload de importação/exportação de um workflow completo. */
export interface WorkflowDraft {
  variables?: Record<string, any>;
  nodes: WorkflowNodeDraft[];
  links: WorkflowLink[];
}