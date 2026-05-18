import { EventEmitter, Injectable } from '@angular/core';
import { WorkflowDraft, WorkflowLink } from '../types/workflow-draft';
import { WorkflowNode } from '../types/node';

/**
 * Serviço responsável pelos eventos de ciclo de vida do workflow:
 * importação e execução. Separado do WorkflowRegistryService para
 * manter o registry focado apenas no catálogo de nós disponíveis.
 */
@Injectable({
  providedIn: 'root'
})
export class WorkflowService {
  /** Emitido quando um workflow deve ser carregado no editor. */
  importWorkflow = new EventEmitter<WorkflowDraft>();

  /** Emitido quando o editor solicita a execução do workflow atual. */
  runWorkflow = new EventEmitter<WorkflowDraft>();

  /** Emitido quando o editor solicita a exportação do workflow atual. */
  exportWorkflow = new EventEmitter<WorkflowDraft>();

  /** Emitido quando o editor solicita o salvamento do workflow atual. */
  saveWorkflow = new EventEmitter<WorkflowDraft>();


  connectNodes(fromNode: WorkflowNode, fromOutputIndex: number, toNode: WorkflowNode, toInputIndex: number): WorkflowLink {
    const fromOutput = fromNode.outputs[fromOutputIndex];
    const toInput = toNode.inputs[toInputIndex];

    if (!fromOutput || !toInput) {
      throw new Error(`Invalid socket indices: ${fromOutputIndex} or ${toInputIndex}`);
    }

    return {
      id: `${fromNode.id}-${fromOutput.id}-${toNode.id}-${toInput.id}`,
      fromNode: fromNode.id,
      fromOutput: fromOutput.id,
      toNode: toNode.id,
      toInput: toInput.id
    };
  }
}
