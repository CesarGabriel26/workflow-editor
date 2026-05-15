import {
  Component, Input, OnInit, OnDestroy, signal, computed,
  ChangeDetectionStrategy, ChangeDetectorRef, inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { WorkflowNode } from '../workflow-editor/types/node';
import { ExecutionEvent, ExecutionLogEntry, WorkflowEngineService, WorkflowRegistryService } from '../workflow-editor';
import { WorkflowDraft, WorkflowLink } from '../workflow-editor/types/workflow-draft';

@Component({
  selector: 'workflow-visualizer',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './workflow-visualizer.component.html',
  styleUrl: './workflow-visualizer.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class WorkflowVisualizerComponent implements OnInit, OnDestroy {
  @Input() draft!: WorkflowDraft;

  private engine = inject(WorkflowEngineService);
  private registry = inject(WorkflowRegistryService);
  private cdr = inject(ChangeDetectorRef);

  // Estado de execução
  status = signal<'idle' | 'running' | 'done' | 'error'>('idle');
  activeNodeId = signal<string | null>(null);
  activeLinkId = signal<string | null>(null);
  completedNodeIds = signal<Set<string>>(new Set());
  errorNodeIds = signal<Set<string>>(new Set());
  variables = signal<Record<string, any>>({});
  logs = signal<ExecutionLogEntry[]>([]);
  stepCount = signal(0);
  speed = signal(1); // multiplier

  // Board state (read-only render)
  nodes = signal<WorkflowNode[]>([]);
  links = signal<WorkflowLink[]>([]);

  // UI state
  activeTab = signal<'console' | 'variables'>('console');
  logFilter = signal<'all' | 'info' | 'warn' | 'error' | 'log'>('all');
  scale = signal(0.85);
  pan = signal({ x: 0, y: 0 });

  filteredLogs = computed(() => {
    const f = this.logFilter();
    return this.logs().filter(l => f === 'all' || l.level === f);
  });

  variableEntries = computed(() =>
    Object.entries(this.variables()).map(([key, value]) => ({ key, value }))
  );

  private sub: Subscription | null = null;
  private stepDelay = 600;

  ngOnInit() {
    this._hydrateBoard();
  }

  ngOnDestroy() {
    this.sub?.unsubscribe();
  }

  private _hydrateBoard() {
    const nodes: WorkflowNode[] = this.draft.nodes.map(d => {
      const template = this.registry.get(d.type);
      if (!template) return null;
      const draftMap = new Map((d.controlls ?? []).map(c => [c.key, c.value]));
      return {
        id: d.id,
        type: d.type,
        name: template.name,
        x: d.x,
        y: d.y,
        controlls: template.controlls.map(tc => ({
          ...tc,
          value: draftMap.has(tc.key) ? draftMap.get(tc.key) : tc.value
        })),
        inputs: JSON.parse(JSON.stringify(template.inputs)),
        outputs: JSON.parse(JSON.stringify(template.outputs)),
        process: template.process
      } as WorkflowNode;
    }).filter((n): n is WorkflowNode => n !== null);

    this.nodes.set(nodes);
    this.links.set(this.draft.links ?? []);

    // Auto-center on start node
    const startNode = nodes.find(n => n.type === 'start');
    if (startNode) {
      const s = this.scale();
      this.pan.set({
        x: 150 - (startNode.x * s),
        y: 250 - (startNode.y * s)
      });
    }
  }

  run() {
    if (this.status() === 'running') return;
    this._reset();
    this.status.set('running');

    this.stepDelay = Math.round(600 / this.speed());

    this.sub = this.engine.execute(this.draft, this.stepDelay).subscribe({
      next: (event: ExecutionEvent) => this._handleEvent(event),
      error: (err) => {
        this.status.set('error');
        this.cdr.markForCheck();
      },
      complete: () => this.cdr.markForCheck()
    });
  }

  reset() {
    this.sub?.unsubscribe();
    this.sub = null;
    this._reset();
  }

  private _reset() {
    this.status.set('idle');
    this.activeNodeId.set(null);
    this.activeLinkId.set(null);
    this.completedNodeIds.set(new Set());
    this.errorNodeIds.set(new Set());
    this.variables.set({});
    this.logs.set([]);
    this.stepCount.set(0);
  }

  private _handleEvent(event: ExecutionEvent) {
    switch (event.type) {
      case 'reset':
        break;
      case 'nodeStart':
        this.activeNodeId.set(event.nodeId);
        break;
      case 'nodeComplete':
        this.completedNodeIds.update(s => new Set([...s, event.nodeId]));
        break;
      case 'nodeError':
        this.errorNodeIds.update(s => new Set([...s, event.nodeId]));
        break;
      case 'linkActive':
        this.activeLinkId.set(event.linkId);
        setTimeout(() => {
          this.activeLinkId.set(null);
          this.cdr.markForCheck();
        }, this.stepDelay * 0.4);
        break;
      case 'log':
        this.logs.update(l => [...l, event.entry]);
        break;
      case 'variableUpdate':
        this.variables.set({ ...event.variables });
        break;
      case 'done':
        this.status.set('done');
        this.activeNodeId.set(null);
        this.stepCount.set(event.snapshot.stepCount);
        break;
      case 'error':
        this.status.set('error');
        break;
    }
    this.cdr.markForCheck();
  }

  // Board rendering helpers
  getNodeClass(nodeId: string): string {
    const classes = ['viz-node'];
    if (this.activeNodeId() === nodeId) classes.push('active');
    if (this.completedNodeIds().has(nodeId)) classes.push('completed');
    if (this.errorNodeIds().has(nodeId)) classes.push('error');
    return classes.join(' ');
  }

  getLinkClass(link: WorkflowLink): string {
    const classes = ['viz-link'];
    if (this.activeLinkId() === link.id) classes.push('active');
    const fromNode = this.nodes().find(n => n.id === link.fromNode);
    const output = fromNode?.outputs.find(o => o.id === link.fromOutput);
    if (output?.type === 'process') classes.push('flow');
    return classes.join(' ');
  }

  getNodeType(nodeId: string): string {
    return this.nodes().find(n => n.id === nodeId)?.type ?? '';
  }

  boardTransform = computed(() => {
    const { x, y } = this.pan();
    const s = this.scale();
    return `translate(${x}px, ${y}px) scale(${s})`;
  });

  readonly SOCKETS_TOP = 48;
  readonly SOCKET_STRIDE = 48;
  readonly SOCKET_CENTER = 14;
  readonly NODE_WIDTH = 180;

  getConnectionPath(link: WorkflowLink): string {
    const fromNode = this.nodes().find(n => n.id === link.fromNode);
    const toNode = this.nodes().find(n => n.id === link.toNode);
    if (!fromNode || !toNode) return '';

    const fromOutputIdx = fromNode.outputs.findIndex(o => o.id === link.fromOutput);
    const toInputIdx = toNode.inputs.findIndex(i => i.id === link.toInput);

    const fromX = fromNode.x + this.NODE_WIDTH;
    const fromY = fromNode.y + this.SOCKETS_TOP + (fromOutputIdx * this.SOCKET_STRIDE) + this.SOCKET_CENTER;
    const toX = toNode.x;
    const toY = toNode.y + this.SOCKETS_TOP + (toInputIdx * this.SOCKET_STRIDE) + this.SOCKET_CENTER;

    const dx = Math.abs(fromX - toX) * 0.5;
    return `M ${fromX} ${fromY} C ${fromX + dx} ${fromY}, ${toX - dx} ${toY}, ${toX} ${toY}`;
  }

  getNodeOutputs(nodeId: string): { key: string; value: any }[] {
    // Not used in template but available for inspection
    return [];
  }

  formatValue(value: any): string {
    if (value === undefined || value === null) return 'null';
    if (typeof value === 'object') {
      try { return JSON.stringify(value); } catch { return String(value); }
    }
    return String(value);
  }

  formatTime(date: Date): string {
    return date.toLocaleTimeString('pt-BR', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }

  getNodeIcon(type: string): string {
    const icons: Record<string, string> = {
      start: '▶',
      setVariable: '📝',
      getVariable: '📖',
      log: '🖥',
      if: '🔀',
      and: '&&',
      or: '||',
      not: '!',
      equals: '==',
      add: '+',
      subtract: '−',
      multiply: '×',
      divide: '÷',
      concat: '⊕',
    };
    return icons[type] ?? '◆';
  }

  trackById(_: number, item: { id: string }) { return item.id; }
  trackByKey(_: number, item: { key: string }) { return item.key; }
  trackByLinkId(_: number, link: WorkflowLink) { return link.id; }
  trackByNodeId(_: number, node: WorkflowNode) { return node.id; }
}