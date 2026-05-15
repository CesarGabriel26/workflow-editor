import { Injectable, signal } from '@angular/core';
import { WorkflowNode } from '../types/node';
import { NODE_REGISTER } from './node-register';

export type NodeTemplate = Omit<WorkflowNode, 'id' | 'x' | 'y' | 'selected'> & { category: string };

@Injectable({
  providedIn: 'root'
})
export class WorkflowRegistryService {


  private registry = new Map<string, NodeTemplate>();

  // Use a signal for reactive updates if needed (e.g. context menu)
  nodeTypes = signal<Record<string, NodeTemplate>>({});

  constructor() {
    this.registerDefaultNodes();
  }

  register(type: string, template: NodeTemplate) {
    this.registry.set(type, template);
    this.updateSignal();
  }

  get(type: string): NodeTemplate | undefined {
    return this.registry.get(type);
  }

  getAll() {
    return Array.from(this.registry.entries()).map(([type, node]) => ({
      type,
      ...node
    }));
  }


  private updateSignal() {
    const obj: Record<string, NodeTemplate> = {};
    this.registry.forEach((v, k) => obj[k] = v);
    this.nodeTypes.set(obj);
  }

  private registerDefaultNodes() {

    Object.keys(NODE_REGISTER).forEach((key) => {
      this.register(key, NODE_REGISTER[key]);
    });
  }
}
