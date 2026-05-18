import { Component, Input, signal } from '@angular/core';
import { WorkflowBoardComponent } from './modules/workflow-board/workflow-board.component';
import { WorkflowNode } from './types/node';
import { CommonModule } from '@angular/common';
import { WorkflowLink } from './types/workflow-draft';

@Component({
    selector: 'app-workflow-editor',
    standalone: true,
    imports: [CommonModule, WorkflowBoardComponent],
    templateUrl: './workflow-editor.component.html',
    styleUrl: './workflow-editor.component.css'
})
export class WorkflowEditorComponent {
    @Input() nodes = signal<WorkflowNode[]>([]);
    @Input() links = signal<WorkflowLink[]>([]);
}
