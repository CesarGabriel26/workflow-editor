import { Component, OnInit, signal, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { INITIAL_WORKFLOW } from './data/initial-workflow.data';
import { WorkflowBoardComponent, WorkflowService } from './components/workflow-editor';
import { WorkflowDraft } from './components/workflow-editor/types/workflow-draft';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, WorkflowBoardComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App  {
  protected readonly title = signal('workflow-script');

  private workflowService = inject(WorkflowService);
  private destroyRef = inject(DestroyRef);

  /** Tab ativa: 'editor' | 'visualizer' */
  activeTab = signal<'editor' | 'visualizer'>('editor');

  /** Draft atual para o visualizer */
  currentDraft = signal<WorkflowDraft>(INITIAL_WORKFLOW);

  // ngOnInit(): void {
  //   this.workflowService.runWorkflow
  //     .pipe(takeUntilDestroyed(this.destroyRef))
  //     .subscribe((draft) => {
  //       this.currentDraft.set(draft);
  //       this.activeTab.set('visualizer');
  //     });

  //   this.workflowService.importWorkflow.emit(INITIAL_WORKFLOW);
  // }
}
