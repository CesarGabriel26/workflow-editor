import { EventEmitter, Injectable } from '@angular/core';
import { WorkflowDraft } from '../types/workflow-draft';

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
}
