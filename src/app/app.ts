import { Component, OnInit, signal, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { WorkflowBoardComponent, WorkflowService } from './components/workflow-editor';
import { WorkflowVisualizerComponent } from './components/workflow-visualizer/workflow-visualizer.component';
import { WorkflowDraft } from './components/workflow-editor/types/workflow-draft';
import { INITIAL_WORKFLOW } from './data/initial-workflow.data';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, WorkflowBoardComponent, WorkflowVisualizerComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  protected readonly title = signal('workflow-script');

  private workflowService = inject(WorkflowService);
  private destroyRef = inject(DestroyRef);

  /** Tab ativa: 'editor' | 'visualizer' */
  activeTab = signal<'editor' | 'visualizer'>('editor');

  /** Draft atual para o visualizer */
  currentDraft = signal<WorkflowDraft>(INITIAL_WORKFLOW);

  ngOnInit(): void {
    // Quando o editor pede "Run" → muda para a aba do visualizer com o draft
    this.workflowService.runWorkflow
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((draft) => {
        this.currentDraft.set(draft);
        this.activeTab.set('visualizer');
      });

    this.workflowService.importWorkflow.emit(INITIAL_WORKFLOW);
  }

  goToEditor() {
    this.activeTab.set('editor');
  }

  goToVisualizer() {
    this.activeTab.set('visualizer');
  }
}
