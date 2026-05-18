import { Injectable } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { EngineCore } from './workflow-engine';
import { WorkflowRegistryService } from './workflow-registry';
import { WorkflowDraft } from '../types/workflow-draft';

/** Entrada no log de execução */
export interface ExecutionLogEntry {
  id: string;
  timestamp: Date;
  nodeId: string;
  nodeName: string;
  level: 'info' | 'warn' | 'error' | 'log' | 'success';
  message: string;
  data?: any;
}

/** Snapshot do estado de execução */
export interface ExecutionSnapshot {
  variables: Record<string, any>;
  nodeOutputs: Record<string, Record<string, any>>;
  activeNodeId: string | null;
  completedNodeIds: Set<string>;
  errorNodeIds: Set<string>;
  log: ExecutionLogEntry[];
  status: 'idle' | 'running' | 'paused' | 'done' | 'error';
  stepCount: number;
}

/** Eventos emitidos pela engine durante a execução */
export type ExecutionEvent =
  | { type: 'nodeStart'; nodeId: string; nodeName: string }
  | { type: 'nodeComplete'; nodeId: string; nodeName: string; outputs: Record<string, any> }
  | { type: 'nodeError'; nodeId: string; nodeName: string; error: string }
  | { type: 'linkActive'; linkId: string }
  | { type: 'log'; entry: ExecutionLogEntry }
  | { type: 'variableUpdate'; variables: Record<string, any> }
  | { type: 'done'; snapshot: ExecutionSnapshot }
  | { type: 'reset' }
  | { type: 'error'; message: string };

@Injectable({ providedIn: 'root' })
export class WorkflowEngineService {
  constructor(private registryService: WorkflowRegistryService) { }

  /**
   * Executa um WorkflowDraft e retorna um Observable de ExecutionEvents.
   * Cada step tem um delay configurável para animação visual.
   * @param draft - O workflow serializado
   * @param stepDelay - Delay em ms entre cada step (default 600ms)
   */
  execute(draft: WorkflowDraft, stepDelay = 600): Observable<ExecutionEvent> {
    const subject = new Subject<ExecutionEvent>();
    const engine = new EngineCore();

    // Converte o serviço de registro do Angular em um Map clássico do JS
    const registryMap = this.registryService.getMap();

    engine.run(draft, registryMap, (event) => {
      // Repassa o evento em tempo real para os subscribers da UI,
      // enriquecendo os dados caso necessário para manter o comportamento das animações
      if (event.type === 'log') {
        const entry = event['entry'];
        const node = draft.nodes.find(n => n.id === entry.nodeId);
        const nodeTemplate = registryMap.get(node?.type ?? '');
        const nodeName = nodeTemplate ? nodeTemplate.name : (entry.nodeId === '__engine__' ? 'Engine' : 'Node');

        subject.next({
          type: 'log',
          entry: {
            id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            timestamp: entry.timestamp || new Date(),
            nodeId: entry.nodeId,
            nodeName: nodeName,
            level: entry.level as any,
            message: entry.message
          }
        });
      } else if (event.type === 'nodeStart') {
        const node = draft.nodes.find(n => n.id === event['nodeId']);
        const nodeTemplate = registryMap.get(node?.type ?? '');
        const nodeName = nodeTemplate ? nodeTemplate.name : event['nodeName'] || 'Node';

        subject.next({
          type: 'nodeStart',
          nodeId: event['nodeId'],
          nodeName: nodeName
        });
      } else if (event.type === 'nodeComplete') {
        const node = draft.nodes.find(n => n.id === event['nodeId']);
        const nodeTemplate = registryMap.get(node?.type ?? '');
        const nodeName = nodeTemplate ? nodeTemplate.name : 'Node';

        subject.next({
          type: 'nodeComplete',
          nodeId: event['nodeId'],
          nodeName: nodeName,
          outputs: event['outputs'] ?? {}
        });
      } else if (event.type === 'nodeError') {
        const node = draft.nodes.find(n => n.id === event['nodeId']);
        const nodeTemplate = registryMap.get(node?.type ?? '');
        const nodeName = nodeTemplate ? nodeTemplate.name : 'Node';

        subject.next({
          type: 'nodeError',
          nodeId: event['nodeId'],
          nodeName: nodeName,
          error: event['error']
        });
      } else if (event.type === 'variableUpdate') {
        subject.next({
          type: 'variableUpdate',
          variables: event['variables']
        });
      } else if (event.type === 'reset') {
        subject.next({ type: 'reset' });
      } else if (event.type === 'error') {
        subject.next({ type: 'error', message: event['message'] });
      } else if (event.type === 'done') {
        const snapshot: ExecutionSnapshot = {
          variables: event['variables'] || {},
          nodeOutputs: {},
          activeNodeId: null,
          completedNodeIds: new Set(),
          errorNodeIds: new Set(),
          log: [],
          status: 'done',
          stepCount: 0
        };
        subject.next({
          type: 'done',
          snapshot
        });
      }
    }, stepDelay).then(() => {
      subject.complete();
    }).catch(err => {
      subject.error(err);
    });

    return subject.asObservable();
  }
}
