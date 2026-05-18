import { AfterViewInit, Component, ElementRef, signal, ViewChild, computed, HostListener, inject, Input, OnDestroy } from '@angular/core';
import { WorkflowNodeComponent } from '../workflow-node/workflow-node.component';
import { WorkflowContextMenuComponent } from '../workflow-context-menu/workflow-context-menu.component';
import { WorkflowNode, WorkflowNodeControl, WorkflowNodeLink } from '../../types/node';
import { WorkflowRegistryService } from '../../services/workflow-registry';
import { WorkflowService } from '../../services/workflow.service';
import { WorkflowDraft, WorkflowLink, WorkflowNodeDraft } from '../../types/workflow-draft';
import { WorkflowEngineService, ExecutionEvent, ExecutionLogEntry } from '../../services/workflow-engine.service';
import { Subscription } from 'rxjs';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'workflow-board',
  standalone: true,
  imports: [CommonModule, FormsModule, WorkflowNodeComponent, WorkflowContextMenuComponent],
  templateUrl: './workflow-board.component.html',
  styleUrl: './workflow-board.component.css',
})
export class WorkflowBoardComponent implements AfterViewInit, OnDestroy {
  private registry = inject(WorkflowRegistryService);
  private workflowService = inject(WorkflowService);
  private engine = inject(WorkflowEngineService);

  @ViewChild('boardWraper') boardWraperRef!: ElementRef;
  @ViewChild('board') boardRef!: ElementRef;

  scale = signal<number>(1);
  pan = signal({ x: 0, y: 0 });
  grabbing = signal<boolean>(false);
  clickPosition = signal({ x: -1, y: -1 });

  // UI State
  isSidebarOpen = signal<boolean>(true);
  isConsoleOpen = signal<boolean>(false);

  contextMenu = signal<{ x: number, y: number, node?: WorkflowNode } | null>(null);
  @Input() nodes = signal<WorkflowNode[]>([]);
  @Input() links = signal<WorkflowLink[]>([]);

  // Execution State
  isExecuting = signal<boolean>(false);
  speed = signal<number>(1);
  logs = signal<ExecutionLogEntry[]>([]);
  variables = signal<Record<string, any>>({});

  activeNodeId = signal<string | null>(null);
  completedNodeIds = signal<Set<string>>(new Set());
  errorNodeIds = signal<Set<string>>(new Set());

  executionState = computed(() => ({
    activeNodeId: this.activeNodeId(),
    completedNodeIds: this.completedNodeIds(),
    errorNodeIds: this.errorNodeIds()
  }));

  private executionSub: Subscription | null = null;
  draggingConnection = signal<any | null>(null);

  boardTransform = computed(() => {
    const { x, y } = this.pan();
    const s = this.scale();
    return `translate(${x}px, ${y}px) scale(${s})`;
  });

  workflowDraft = computed<WorkflowDraft>(() => {
    return {
      nodes: this.nodes().map(n => ({
        id: n.id,
        type: n.type!,
        x: n.x,
        y: n.y,
        metadata: n.metadata,
        controlls: n.controlls.map(c => ({ key: c.key, value: c.value }))
      })),
      links: this.links() as any[]
    };
  });

  constructor() {
    this.workflowService.importWorkflow.subscribe((json) => {
      this.importWorkflow(json)
    })
  }

  ngOnDestroy() {
    this.executionSub?.unsubscribe();
  }

  toggleSidebar() {
    this.isSidebarOpen.update(v => !v);
  }

  toggleConsole() {
    this.isConsoleOpen.update(v => !v);
  }

  runWorkflow() {
    if (this.isExecuting()) return;

    this.resetExecution();
    this.isExecuting.set(true);
    this.isConsoleOpen.set(true);

    const stepDelay = Math.round(600 / this.speed());

    this.executionSub = this.engine.execute(this.workflowDraft(), stepDelay).subscribe({
      next: (event: ExecutionEvent) => this.handleExecutionEvent(event),
      error: (err) => {
        this.isExecuting.set(false);
        console.error('Execution error:', err);
      },
      complete: () => {
        this.isExecuting.set(false);
      }
    });
  }

  stopWorkflow() {
    this.executionSub?.unsubscribe();
    this.executionSub = null;
    this.isExecuting.set(false);
    this.resetExecution();
  }

  private resetExecution() {
    this.activeNodeId.set(null);
    this.completedNodeIds.set(new Set());
    this.errorNodeIds.set(new Set());
    this.logs.set([]);
    this.variables.set({});
  }

  private handleExecutionEvent(event: ExecutionEvent) {
    switch (event.type) {
      case 'nodeStart':
        this.activeNodeId.set(event.nodeId);
        break;
      case 'nodeComplete':
        this.completedNodeIds.update(s => new Set([...s, event.nodeId]));
        break;
      case 'nodeError':
        this.errorNodeIds.update(s => new Set([...s, event.nodeId]));
        break;
      case 'log':
        this.logs.update(l => [...l, event.entry]);
        break;
      case 'variableUpdate':
        this.variables.set({ ...event.variables });
        break;
      case 'done':
        this.isExecuting.set(false);
        this.activeNodeId.set(null);
        break;
      case 'error':
        this.isExecuting.set(false);
        break;
    }
  }

  saveWorkflow() {
    this.workflowService.saveWorkflow.emit(this.workflowDraft());
  }

  getVariableEntries() {
    return Object.entries(this.variables()).map(([key, value]) => ({ key, value }));
  }

  getExecutionStatus(nodeId: string): 'active' | 'completed' | 'error' | null {
    if (this.activeNodeId() === nodeId) return 'active';
    if (this.errorNodeIds().has(nodeId)) return 'error';
    if (this.completedNodeIds().has(nodeId)) return 'completed';
    return null;
  }

  categorizedNodes = computed(() => {
    const types = this.registry.nodeTypes();
    const nodes = Object.entries(types).map(([type, node]) => ({ type, ...node }));
    const categories: { name: string, nodes: any[] }[] = [];
    nodes.forEach((node: any) => {
      let cat = categories.find(c => c.name === node.category);
      if (!cat) {
        cat = { name: node.category, nodes: [] };
        categories.push(cat);
      }
      cat.nodes.push(node);
    });
    return categories;
  });

  importWorkflow(data: WorkflowDraft): void {
    try {
      const nodes: WorkflowNode[] = data.nodes.map((draft) => {
        const template = this.registry.get(draft.type);

        if (!template) {
          console.warn(`[importWorkflow] Unknown node type: "${draft.type}" — skipping.`);
          return null;
        }

        const draftValueMap = new Map(
          (draft.controlls ?? []).map((c) => [c.key, c.value])
        );

        const mergedControlls: WorkflowNodeControl[] = template.controlls.map((templateCtrl) => ({
          ...templateCtrl,
          value: draftValueMap.has(templateCtrl.key)
            ? draftValueMap.get(templateCtrl.key)
            : templateCtrl.value
        }));

        const node: WorkflowNode = {
          id: draft.id,
          type: draft.type,
          name: template.name,
          x: draft.x,
          y: draft.y,
          metadata: draft.metadata,
          controlls: mergedControlls,
          inputs: JSON.parse(JSON.stringify(template.inputs)),
          outputs: JSON.parse(JSON.stringify(template.outputs)),
          process: template.process
        };

        return node;
      }).filter((n): n is WorkflowNode => n !== null);

      this.nodes.set(nodes);
      this.links.set(data.links ?? []);
    } catch (e) {
      console.error('[importWorkflow] Failed to import workflow:', e);
    }
  }


  ngAfterViewInit() {
    const wrapper = this.boardWraperRef.nativeElement;

    const boardWidth = 10000;
    const boardHeight = 10000;
    const wrapperWidth = wrapper.offsetWidth;
    const wrapperHeight = wrapper.offsetHeight;

    this.pan.set({
      x: (wrapperWidth / 2) - (boardWidth / 2),
      y: (wrapperHeight / 2) - (boardHeight / 2)
    });

    wrapper.addEventListener('wheel', (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY * -0.001;
      const oldScale = this.scale();
      const newScale = Math.min(Math.max(0.2, oldScale + delta), 2);

      if (oldScale !== newScale) {
        const rect = wrapper.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        const zoomFactor = newScale / oldScale;

        this.pan.update(p => ({
          x: mouseX - (mouseX - p.x) * zoomFactor,
          y: mouseY - (mouseY - p.y) * zoomFactor
        }));

        this.scale.set(newScale);
      }
    }, { passive: false });
  }

  onContextMenu(e: MouseEvent) {
    if (this.isExecuting()) return;
    e.preventDefault();
    const rect = this.boardWraperRef.nativeElement.getBoundingClientRect();
    this.contextMenu.set({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    });
  }

  onNodeContextMenu(node: WorkflowNode, e: MouseEvent) {
    if (this.isExecuting()) return;
    e.preventDefault();
    e.stopPropagation();
    const rect = this.boardWraperRef.nativeElement.getBoundingClientRect();
    this.contextMenu.set({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      node
    });
  }

  @HostListener('document:mousedown', ['$event'])
  onDocumentClick(e: MouseEvent) {
    if (this.contextMenu()) {
      this.contextMenu.set(null);
    }
  }

  onMouseDown(e: MouseEvent) {
    if ((e.target as HTMLElement).classList.contains('wraper') || (e.target as HTMLElement).classList.contains('board')) {
      this.grabbing.set(true);
      this.clickPosition.set({ x: e.clientX, y: e.clientY });
    }
  }

  onMouseMove(e: MouseEvent) {
    if (this.grabbing()) {
      const dx = e.clientX - this.clickPosition().x;
      const dy = e.clientY - this.clickPosition().y;
      this.pan.update(p => ({ x: p.x + dx, y: p.y + dy }));
      this.clickPosition.set({ x: e.clientX, y: e.clientY });
    }

    if (this.draggingConnection()) {
      const boardRect = this.boardRef.nativeElement.getBoundingClientRect();
      this.draggingConnection.update(conn => ({
        ...conn,
        toX: (e.clientX - boardRect.left) / this.scale(),
        toY: (e.clientY - boardRect.top) / this.scale()
      }));
    }
  }

  onMouseUp() {
    this.grabbing.set(false);
    this.clickPosition.set({ x: -1, y: -1 });
  }

  @HostListener('window:mouseup')
  onWindowMouseUp() {
    if (this.draggingConnection()) {
      this.draggingConnection.set(null);
    }
  }

  addNode(type: string, pos?: { x: number, y: number }) {
    if (this.isExecuting()) return;
    const menuPos = pos || this.contextMenu();
    if (!menuPos) return;

    let x, y;
    if (pos) {
      x = pos.x;
      y = pos.y;
    } else {
      const boardRect = this.boardRef.nativeElement.getBoundingClientRect();
      x = (menuPos.x - boardRect.left) / this.scale();
      y = (menuPos.y - boardRect.top) / this.scale();
    }

    const nodeTemplate = this.registry.get(type);
    if (nodeTemplate) {
      const newNode: WorkflowNode = {
        id: Math.random().toString(36).substr(2, 9),
        type,
        ...JSON.parse(JSON.stringify(nodeTemplate)),
        x,
        y
      };
      newNode.process = nodeTemplate.process;

      if (newNode.controlls) {
        newNode.controlls.forEach((control, index) => {
          if (nodeTemplate.controlls[index]) {
            control.onUpdate = nodeTemplate.controlls[index].onUpdate;
          }
        });
      }

      this.nodes.update(nodes => [...nodes, newNode]);
    }
    this.contextMenu.set(null);
  }

  addNodeAtCenter(type: string) {
    const wrapper = this.boardWraperRef.nativeElement;
    const x = (wrapper.offsetWidth / 2 - this.pan().x) / this.scale();
    const y = (wrapper.offsetHeight / 2 - this.pan().y) / this.scale();
    this.addNode(type, { x, y });
  }

  removeNode(nodeId: string) {
    if (this.isExecuting()) return;
    this.nodes.update(nodes => nodes.filter(n => n.id !== nodeId));
    this.links.update(links => links.filter(l => l.fromNode !== nodeId && l.toNode !== nodeId));
    this.contextMenu.set(null);
  }

  duplicateNode(nodeId: string) {
    if (this.isExecuting()) return;
    const original = this.nodes().find(n => n.id === nodeId);
    if (!original) return;

    const nodeTemplate = this.registry.get(original.type!);
    const newNode: WorkflowNode = {
      ...JSON.parse(JSON.stringify(original)),
      id: Math.random().toString(36).substr(2, 9),
      x: original.x + 30,
      y: original.y + 30
    };

    if (nodeTemplate) {
      newNode.process = nodeTemplate.process;
      if (newNode.controlls) {
        newNode.controlls.forEach((control, index) => {
          if (nodeTemplate.controlls[index]) {
            control.onUpdate = nodeTemplate.controlls[index].onUpdate;
          }
        });
      }
    }

    this.nodes.update(nodes => [...nodes, newNode]);
    this.contextMenu.set(null);
  }

  onNodeDrag(event: { id: string, x: number, y: number }) {
    if (this.isExecuting()) return;
    this.nodes.update(nodes => nodes.map(n =>
      n.id === event.id ? { ...n, x: event.x, y: event.y } : n
    ));
  }

  onStartConnection(event: { nodeId: string, outputId: string, type: string, x: number, y: number }) {
    if (this.isExecuting()) return;
    this.draggingConnection.set({
      fromNode: event.nodeId,
      fromOutput: event.outputId,
      fromType: event.type,
      fromX: event.x,
      fromY: event.y,
      toX: event.x,
      toY: event.y
    });
  }

  onEndConnection(event: { nodeId: string, inputId: string }) {
    const dragging = this.draggingConnection();
    if (dragging) {
      const targetNode = this.nodes().find(n => n.id === event.nodeId);
      const targetInput = targetNode?.inputs.find(i => i.id === event.inputId);

      if (targetInput) {
        if (!targetInput.allowMultiple) {
          this.links.update(links => links.filter(l => l.toNode !== event.nodeId || l.toInput !== event.inputId));
        }

        const newLink = {
          id: `${dragging.fromNode}-${dragging.fromOutput}-${event.nodeId}-${event.inputId}`,
          fromNode: dragging.fromNode,
          fromOutput: dragging.fromOutput,
          toNode: event.nodeId,
          toInput: event.inputId
        };

        this.links.update(links => [...links, newLink]);
      }
      this.draggingConnection.set(null);
    }
  }

  isFlowLink(link: any): boolean {
    const fromNode = this.nodes().find(n => n.id === link.fromNode);
    const output = fromNode?.outputs.find(o => o.id === link.fromOutput);
    return output?.type === 'process';
  }

  ghostLinePath = computed(() => {
    const conn = this.draggingConnection();
    if (!conn) return '';
    return this.calculateCurve(conn.fromX, conn.fromY, conn.toX, conn.toY);
  });

  onNodeResize(event: { id: string, width: number, height: number }) {
    this.nodes.update(nodes => nodes.map(n =>
      n.id === event.id ? { ...n, width: event.width, height: event.height } : n
    ));
  }

  getConnectionPoints(link: any) {
    const fromNode = this.nodes().find(n => n.id === link.fromNode);
    const toNode = this.nodes().find(n => n.id === link.toNode);
    if (!fromNode || !toNode) return { x1: 0, y1: 0, x2: 0, y2: 0 };

    const fromOutputIdx = fromNode.outputs.findIndex(o => o.id === link.fromOutput);
    const toInputIdx = toNode.inputs.findIndex(i => i.id === link.toInput);

    const SOCKETS_TOP = 39;
    const SOCKET_STRIDE = 28;
    const SOCKET_CENTER = 7;
    const NODE_WIDTH = fromNode.width || 180;

    const x1 = fromNode.x + NODE_WIDTH;
    const y1 = fromNode.y + SOCKETS_TOP + (fromOutputIdx * SOCKET_STRIDE) + SOCKET_CENTER;
    const x2 = toNode.x;
    const y2 = toNode.y + SOCKETS_TOP + (toInputIdx * SOCKET_STRIDE) + SOCKET_CENTER;

    return { x1, y1, x2, y2 };
  }

  getConnectionPath(link: any) {
    const pts = this.getConnectionPoints(link);
    return this.calculateCurve(pts.x1, pts.y1, pts.x2, pts.y2);
  }

  getSocketColor(type: string | undefined): string {
    switch (type) {
      case 'process': return '#6e40c9';
      case 'number': return '#3b82f6';
      case 'text': return '#22c55e';
      case 'bool': return '#f97316';
      case 'object': return '#a855f7';
      case 'array': return '#f59e0b';
      default: return '#64748b';
    }
  }

  getLinkColors(link: any) {
    const fromNode = this.nodes().find(n => n.id === link.fromNode);
    const toNode = this.nodes().find(n => n.id === link.toNode);

    const output = fromNode?.outputs.find(o => o.id === link.fromOutput);
    const input = toNode?.inputs.find(i => i.id === link.toInput);

    return {
      from: this.getSocketColor(output?.type),
      to: this.getSocketColor(input?.type)
    };
  }

  private calculateCurve(x1: number, y1: number, x2: number, y2: number): string {
    const dx = Math.abs(x1 - x2) * 0.5;
    return `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
  }
}


