import { Injectable, signal } from '@angular/core';
import { WorkflowNode } from '../types/node';
import { NODE_REGISTER } from '../data/node-register';

export type NodeTemplate = Omit<WorkflowNode, 'id' | 'x' | 'y' | 'selected'> & { category: string };

/**
 * Pure class decoupled from Angular, usable in any TS/JS environment.
 */
export class WorkflowRegistry {
  protected registry = new Map<string, NodeTemplate>();
  private onUpdateCallback?: () => void;

  constructor() {
    this.registerDefaultNodes();
  }

  register(type: string, template: NodeTemplate): Promise<void> {
    return new Promise((resolve) => {
      this.registry.set(type, template);
      if (this.onUpdateCallback) this.onUpdateCallback();
      resolve();
    });
  }

  get(type: string): NodeTemplate | undefined {
    return this.registry.get(type);
  }

  getMap(): Map<string, NodeTemplate> {
    return this.registry;
  }

  createNode(type: string, data: Partial<WorkflowNode> = {}): WorkflowNode | undefined {
    const template = this.registry.get(type);
    if (!template) return undefined;

    return {
      id: Math.random().toString(36).substring(7),
      x: 0,
      y: 0,
      type,
      ...template,
      ...data,
      controlls: template.controlls.map(c => ({ ...c })),
      inputs: template.inputs.map(i => ({ ...i })),
      outputs: template.outputs.map(o => ({ ...o })),
    };
  }

  getAll() {
    return Array.from(this.registry.entries()).map(([type, node]) => ({
      ...node,
      type
    }));
  }

  protected setOnUpdate(cb: () => void) {
    this.onUpdateCallback = cb;
  }

  private registerDefaultNodes() {
    Object.keys(NODE_REGISTER).forEach((key) => {
      this.registry.set(key, NODE_REGISTER[key]);
    });
  }
}

/**
 * Angular-specific wrapper service, maintaining DI support and signal-based reactivity.
 */
@Injectable({
  providedIn: 'root'
})
export class WorkflowRegistryService extends WorkflowRegistry {
  // Use a signal for reactive updates if needed (e.g. context menu)
  nodeTypes = signal<Record<string, NodeTemplate>>({});

  constructor() {
    super();
    this.updateSignal();
    this.setOnUpdate(() => this.updateSignal());
  }

  private updateSignal() {
    const obj: Record<string, NodeTemplate> = {};
    this.getMap().forEach((v, k) => obj[k] = v);
    this.nodeTypes.set(obj);
  }
}
