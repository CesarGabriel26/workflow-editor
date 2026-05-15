import { Injectable } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { WorkflowDraft, WorkflowLink } from '../types/workflow-draft';
import { WorkflowNode } from '../types/node';
import { WorkflowRegistryService } from './workflow-registry.service';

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

  private readonly MAX_STEPS = 1000;

  constructor(private registry: WorkflowRegistryService) {}

  /**
   * Executa um WorkflowDraft e retorna um Observable de ExecutionEvents.
   * Cada step tem um delay configurável para animação visual.
   * @param draft - O workflow serializado
   * @param stepDelay - Delay em ms entre cada step (default 600ms)
   */
  execute(draft: WorkflowDraft, stepDelay = 600): Observable<ExecutionEvent> {
    const subject = new Subject<ExecutionEvent>();

    // Inicia execução async para não bloquear
    this._run(draft, stepDelay, subject).catch(err => {
      subject.next({ type: 'error', message: String(err) });
      subject.complete();
    });

    return subject.asObservable();
  }

  private async _run(
    draft: WorkflowDraft,
    stepDelay: number,
    subject: Subject<ExecutionEvent>
  ): Promise<void> {
    subject.next({ type: 'reset' });

    // 1. Hidratar nodes
    const nodes = this._hydrateNodes(draft);
    if (!nodes) {
      subject.next({ type: 'error', message: 'Falha ao hidratar nodes — verifique o registry.' });
      subject.complete();
      return;
    }

    // 2. Construir mapa de adjacência
    const nodeMap = new Map<string, WorkflowNode>(nodes.map(n => [n.id, n]));
    const links: WorkflowLink[] = draft.links ?? [];

    // 3. Encontrar node de início
    const startNode = nodes.find(n => n.type === 'start');
    if (!startNode) {
      subject.next({ type: 'error', message: 'Nenhum node "start" encontrado no workflow.' });
      subject.complete();
      return;
    }

    // 4. Inicializar contexto
    const snapshot: ExecutionSnapshot = {
      variables: { ...(draft.variables ?? {}) },
      nodeOutputs: {},
      activeNodeId: null,
      completedNodeIds: new Set(),
      errorNodeIds: new Set(),
      log: [],
      status: 'running',
      stepCount: 0
    };

    const emitLog = (
      nodeId: string,
      nodeName: string,
      level: ExecutionLogEntry['level'],
      message: string,
      data?: any
    ) => {
      const entry: ExecutionLogEntry = {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date(),
        nodeId,
        nodeName,
        level,
        message,
        data
      };
      snapshot.log.push(entry);
      subject.next({ type: 'log', entry });
    };

    // 5. Loop flow-driven
    let currentNodeId: string | null = startNode.id;

    while (currentNodeId !== null) {
      if (snapshot.stepCount >= this.MAX_STEPS) {
        emitLog('__engine__', 'Engine', 'error', `Limite de ${this.MAX_STEPS} steps atingido. Possível loop infinito.`);
        subject.next({ type: 'error', message: 'Step limit reached.' });
        break;
      }

      const currentNode = nodeMap.get(currentNodeId);
      if (!currentNode) {
        subject.next({ type: 'error', message: `Node "${currentNodeId}" não encontrado.` });
        break;
      }

      snapshot.stepCount++;
      snapshot.activeNodeId = currentNodeId;

      // Emite nodeStart
      subject.next({ type: 'nodeStart', nodeId: currentNodeId, nodeName: currentNode.name });
      emitLog(currentNodeId, currentNode.name, 'info', `Executando node: ${currentNode.name}`);

      await this._delay(stepDelay);

      try {
        // 5a. Resolver inputs de dados (pull-based)
        const resolvedInputs = this._resolveInputs(currentNode, snapshot, links);

        // 5b. Executar process do node (ou pass-through)
        let result: { outputs?: Record<string, any>; nextFlow?: string } = {};

        if (currentNode.process) {
          // Handler especial para 'log' — captura para o console visual
          if (currentNode.type === 'log') {
            const msg = resolvedInputs['in-msg'];
            emitLog(currentNodeId, currentNode.name, 'log', 'Workflow Log:', msg);
            result = { nextFlow: 'out-flow' };
          } else {
            result = currentNode.process(resolvedInputs, {
              node: currentNode,
              variables: snapshot.variables
            }) ?? {};
          }
        } else {
          // Nodes sem process (ex: start) — pass-through
          result = { nextFlow: 'out-flow' };
        }

        // 5c. Armazenar outputs
        if (result.outputs) {
          snapshot.nodeOutputs[currentNodeId] = {
            ...(snapshot.nodeOutputs[currentNodeId] ?? {}),
            ...result.outputs
          };
        }

        // Emite variáveis atualizadas
        subject.next({ type: 'variableUpdate', variables: { ...snapshot.variables } });

        snapshot.completedNodeIds.add(currentNodeId);
        subject.next({ type: 'nodeComplete', nodeId: currentNodeId, nodeName: currentNode.name, outputs: result.outputs ?? {} });
        emitLog(currentNodeId, currentNode.name, 'success', `Node "${currentNode.name}" concluído.`);

        // 5d. Seguir fluxo
        if (result.nextFlow) {
          // Encontra o link que parte de currentNode.nextFlow
          const nextLink = links.find(
            l => l.fromNode === currentNodeId && l.fromOutput === result.nextFlow
          );

          if (nextLink) {
            subject.next({ type: 'linkActive', linkId: nextLink.id });
            await this._delay(stepDelay * 0.4);
            currentNodeId = nextLink.toNode;
          } else {
            // Sem próximo node — fim do fluxo
            emitLog('__engine__', 'Engine', 'info', `Fluxo concluído em "${currentNode.name}" (sem próximo link).`);
            currentNodeId = null;
          }
        } else {
          // Node sem nextFlow e não é node de dados puro — fim do fluxo
          emitLog('__engine__', 'Engine', 'info', `Workflow finalizado.`);
          currentNodeId = null;
        }

      } catch (err: any) {
        snapshot.errorNodeIds.add(currentNodeId!);
        const errMsg = err?.message ?? String(err);
        emitLog(currentNodeId!, currentNode.name, 'error', `Erro: ${errMsg}`);
        subject.next({ type: 'nodeError', nodeId: currentNodeId!, nodeName: currentNode.name, error: errMsg });
        currentNodeId = null;
      }
    }

    snapshot.status = snapshot.errorNodeIds.size > 0 ? 'error' : 'done';
    snapshot.activeNodeId = null;
    subject.next({ type: 'done', snapshot });
    subject.complete();
  }

  /** Resolve os inputs de um node consultando os outputs de nodes anteriores. */
  private _resolveInputs(
    node: WorkflowNode,
    snapshot: ExecutionSnapshot,
    links: WorkflowLink[]
  ): Record<string, any> {
    const resolved: Record<string, any> = {};

    for (const input of node.inputs) {
      // Busca link de dado que conecta a este input
      const incomingLink = links.find(
        l => l.toNode === node.id && l.toInput === input.id
      );

      if (incomingLink && incomingLink.fromOutput !== 'out-flow') {
        // É um link de dados — busca o valor nos outputs do node fonte
        const sourceOutputs = snapshot.nodeOutputs[incomingLink.fromNode];
        if (sourceOutputs) {
          resolved[input.id] = sourceOutputs[incomingLink.fromOutput];
        }
      }
    }

    return resolved;
  }

  /** Hidrata nodes do draft usando o registry. */
  private _hydrateNodes(draft: WorkflowDraft): WorkflowNode[] | null {
    try {
      return draft.nodes.map(draftNode => {
        const template = this.registry.get(draftNode.type);
        if (!template) {
          console.warn(`[Engine] Unknown node type: "${draftNode.type}"`);
          return null;
        }

        const draftValueMap = new Map(
          (draftNode.controlls ?? []).map(c => [c.key, c.value])
        );

        const mergedControlls = template.controlls.map(tc => ({
          ...tc,
          value: draftValueMap.has(tc.key) ? draftValueMap.get(tc.key) : tc.value
        }));

        return {
          id: draftNode.id,
          type: draftNode.type,
          name: template.name,
          x: draftNode.x,
          y: draftNode.y,
          controlls: mergedControlls,
          inputs: JSON.parse(JSON.stringify(template.inputs)),
          outputs: JSON.parse(JSON.stringify(template.outputs)),
          process: template.process
        } as WorkflowNode;
      }).filter((n): n is WorkflowNode => n !== null);
    } catch {
      return null;
    }
  }

  private _delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
