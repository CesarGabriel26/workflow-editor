import { AfterViewInit, Component, ElementRef, signal, ViewChild, computed, HostListener, inject } from '@angular/core';
import { WorkflowNodeComponent } from '../workflow-node/workflow-node.component';
import { WorkflowContextMenuComponent } from '../workflow-context-menu/workflow-context-menu.component';
import { WorkflowNode, WorkflowNodeControl, WorkflowNodeLink } from '../../types/node';
import { WorkflowRegistryService } from '../../services/workflow-registry.service';
import { WorkflowService } from '../../services/workflow.service';
import { WorkflowDraft, WorkflowNodeDraft } from '../../types/workflow-draft';

@Component({
  selector: 'workflow-board',
  standalone: true,
  imports: [WorkflowNodeComponent, WorkflowContextMenuComponent],
  templateUrl: './workflow-board.component.html',
  styleUrl: './workflow-board.component.css',
})
export class WorkflowBoardComponent implements AfterViewInit {
  private registry = inject(WorkflowRegistryService);

  @ViewChild('boardWraper') boardWraperRef!: ElementRef;
  @ViewChild('board') boardRef!: ElementRef;

  scale = signal<number>(1);
  pan = signal({ x: 0, y: 0 });
  grabbing = signal<boolean>(false);
  clickPosition = signal({ x: -1, y: -1 });

  contextMenu = signal<{ x: number, y: number, node?: WorkflowNode } | null>(null);
  nodes = signal<WorkflowNode[]>([]);
  links = signal<any[]>([]);

  draggingConnection = signal<any | null>(null);

  boardTransform = computed(() => {
    const { x, y } = this.pan();
    const s = this.scale();
    return `translate(${x}px, ${y}px) scale(${s})`;
  });

  categorizedNodes = computed(() => {
    const nodes = this.registry.getAll();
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

  constructor(
    private workflowservice: WorkflowRegistryService,
    private workflowService: WorkflowService
  ) {
    this.workflowService.importWorkflow.subscribe((json) => {
      this.importWorkflow(json)
    })
  }

  exportWorkflow() {
    const exportedNodes = this.nodes().map((n: any) => {
      const { metadata, name, inputs, outputs, category, ...rest } = n;

      rest.controlls = rest.controlls.map((c: WorkflowNodeControl) => ({
        key: c.key,
        value: c.value
      } as WorkflowNodeControl));

      return rest;
    });

    const data = {
      nodes: exportedNodes,
      links: this.links()
    }

    this.workflowService.runWorkflow.emit(data)
  }


  importWorkflow(data: WorkflowDraft): void {
    try {
      const nodes: WorkflowNode[] = data.nodes.map((draft) => {
        const template = this.registry.get(draft.type);

        if (!template) {
          console.warn(`[importWorkflow] Unknown node type: "${draft.type}" — skipping.`);
          return null;
        }

        // Build a value-map from the draft so we can override template defaults
        const draftValueMap = new Map(
          (draft.controlls ?? []).map((c) => [c.key, c.value])
        );

        // Merge: template control structure + draft saved values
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

    // Center the board on init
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
        // Zoom towards mouse position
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
    e.preventDefault();
    const rect = this.boardWraperRef.nativeElement.getBoundingClientRect();
    this.contextMenu.set({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    });
  }

  onNodeContextMenu(node: WorkflowNode, e: MouseEvent) {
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
      const wrapperRect = this.boardWraperRef.nativeElement.getBoundingClientRect();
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
    // Don't reset draggingConnection here, let onEndConnection handle it or a separate board mouseup
  }

  @HostListener('window:mouseup')
  onWindowMouseUp() {
    if (this.draggingConnection()) {
      this.draggingConnection.set(null);
    }
  }

  addNode(type: string, pos?: { x: number, y: number }) {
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
        ...JSON.parse(JSON.stringify(nodeTemplate)), // Deep clone template
        x,
        y
      };
      newNode.process = nodeTemplate.process;

      // Restore onUpdate functions for controlls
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
    this.nodes.update(nodes => nodes.filter(n => n.id !== nodeId));
    this.links.update(links => links.filter(l => l.fromNode !== nodeId && l.toNode !== nodeId));
    this.contextMenu.set(null);
  }

  duplicateNode(nodeId: string) {
    const original = this.nodes().find(n => n.id === nodeId);
    if (!original) return;

    const nodeTemplate = this.registry.get(original.type!);
    const newNode: WorkflowNode = {
      ...JSON.parse(JSON.stringify(original)),
      id: Math.random().toString(36).substr(2, 9),
      x: original.x + 30,
      y: original.y + 30
    };

    // Restore functions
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
    this.nodes.update(nodes => nodes.map(n =>
      n.id === event.id ? { ...n, x: event.x, y: event.y } : n
    ));
  }

  onStartConnection(event: { nodeId: string, outputId: string, type: string, x: number, y: number }) {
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
        // Logic for single vs multiple connections
        if (!targetInput.allowMultiple) {
          // Remove existing links to this input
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


  getConnectionPath(link: any) {
    const fromNode = this.nodes().find(n => n.id === link.fromNode);
    const toNode = this.nodes().find(n => n.id === link.toNode);

    if (!fromNode || !toNode) return '';

    const fromOutputIdx = fromNode.outputs.findIndex(o => o.id === link.fromOutput);
    const toInputIdx   = toNode.inputs.findIndex(i => i.id === link.toInput);

    // CSS constants (must match workflow-node.component.css):
    //   .sockets-container  → top: 48px        (below header)
    //   .socket-wrapper     → height: 28px
    //   .sockets-container  → gap: 20px        (between wrappers)
    //   stride per socket   = 28 + 20 = 48px
    //   socket center       = 28 / 2 = 14px
    //   node min-width      = 180px
    const SOCKETS_TOP    = 48;
    const SOCKET_STRIDE  = 48;  // wrapper height (28) + gap (20)
    const SOCKET_CENTER  = 14;  // half of wrapper height (28)
    const NODE_WIDTH     = 180;

    const fromX = fromNode.x + NODE_WIDTH;
    const fromY = fromNode.y + SOCKETS_TOP + (fromOutputIdx * SOCKET_STRIDE) + SOCKET_CENTER;

    const toX = toNode.x;
    const toY = toNode.y + SOCKETS_TOP + (toInputIdx * SOCKET_STRIDE) + SOCKET_CENTER;

    return this.calculateCurve(fromX, fromY, toX, toY);
  }


  private calculateCurve(x1: number, y1: number, x2: number, y2: number): string {
    const dx = Math.abs(x1 - x2) * 0.5;
    return `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
  }
}


