import { AfterViewInit, Component, ElementRef, Input, Output, EventEmitter, signal, ViewChild, HostListener } from '@angular/core';
import { WorkflowNode, WorkflowNodeLink } from '../../types/node';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'workflow-node',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './workflow-node.component.html',
  styleUrl: './workflow-node.component.css',
})
export class WorkflowNodeComponent implements AfterViewInit {
  @Input() node!: WorkflowNode;
  @Input() scale: number = 1;
  @Input() executionStatus: 'active' | 'completed' | 'error' | null = null;

  @Output() nodeDrag = new EventEmitter<{ id: string, x: number, y: number }>();
  @Output() nodeResize = new EventEmitter<{ id: string, width: number, height: number }>();
  @Output() startConnection = new EventEmitter<{ nodeId: string, outputId: string, type: string, x: number, y: number }>();

  @Output() moveConnection = new EventEmitter<{ x: number, y: number }>();
  @Output() endConnection = new EventEmitter<{ nodeId: string, inputId: string }>();
  @Output() nodeContextMenu = new EventEmitter<MouseEvent>();


  @ViewChild('noderef') nodeRef!: ElementRef;

  isDragging = false;
  dragStart = { x: 0, y: 0 };

  ngAfterViewInit() {
    // Small delay to ensure initial layout is done
    setTimeout(() => this.updateDimensions(), 0);

    const observer = new ResizeObserver(() => {
      this.updateDimensions();
    });
    observer.observe(this.nodeRef.nativeElement);
  }

  private updateDimensions() {
    if (!this.nodeRef) return;
    const rect = this.nodeRef.nativeElement.getBoundingClientRect();

    // The rect is already scaled by CSS, so we need to un-scale it to get board coordinates
    const width = rect.width / this.scale;
    const height = rect.height / this.scale;

    if (this.node.width !== width || this.node.height !== height) {
      this.nodeResize.emit({
        id: this.node.id,
        width,
        height
      });
    }
  }

  onMouseDown(event: MouseEvent) {
    if ((event.target as HTMLElement).classList.contains('socket')) return;

    event.stopPropagation();
    this.isDragging = true;
    this.dragStart = {
      x: event.clientX - this.node.x,
      y: event.clientY - this.node.y
    };
  }

  onNodeContextMenu(event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.nodeContextMenu.emit(event);
  }


  @HostListener('window:mousemove', ['$event'])
  onMouseMove(event: MouseEvent) {
    if (this.isDragging) {
      const newX = event.clientX - this.dragStart.x;
      const newY = event.clientY - this.dragStart.y;
      this.nodeDrag.emit({ id: this.node.id, x: newX, y: newY });
    }
  }

  @HostListener('window:mouseup')
  onMouseUp() {
    this.isDragging = false;
  }

  onMouseDownOutput(output: WorkflowNodeLink, event: MouseEvent) {
    event.stopPropagation();
    // Calculate socket center relative to the board
    const rect = (event.target as HTMLElement).getBoundingClientRect();
    const board = document.querySelector('.board')?.getBoundingClientRect();

    if (board) {
      const x = (rect.left + rect.width / 2 - board.left) / this.scale;
      const y = (rect.top + rect.height / 2 - board.top) / this.scale;

      this.startConnection.emit({
        nodeId: this.node.id,
        outputId: output.id,
        type: output.type,
        x,
        y
      });

    }
  }

  onMouseUpInput(input: WorkflowNodeLink, event: MouseEvent) {
    event.stopPropagation();
    this.endConnection.emit({
      nodeId: this.node.id,
      inputId: input.id
    });
  }

  onControlChange(control: any) {
    if (control.onUpdate) {
      control.onUpdate(control.value, this.node, null);
    }
  }

  getControlByKey(key: string) {
    return this.node.controlls?.find(c => c.key === key);
  }

  isControlLinkedToSocket(key: string) {
    return this.node.inputs.some(i => i.id === key) || this.node.outputs.some(o => o.id === key);
  }
}


