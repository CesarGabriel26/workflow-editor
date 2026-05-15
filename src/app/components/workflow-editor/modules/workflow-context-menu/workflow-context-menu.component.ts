import { Component, EventEmitter, Input, Output, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { WorkflowRegistryService } from '../../services/workflow-registry.service';

@Component({
  selector: 'workflow-context-menu',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './workflow-context-menu.html',
  styleUrls: ['./workflow-context-menu.css'],
})
export class WorkflowContextMenuComponent {
  private registry = inject(WorkflowRegistryService);

  @Input() x = 0;
  @Input() y = 0;
  @Input() targetNode?: any;
  @Output() nodeSelected = new EventEmitter<string>();
  @Output() removeNode = new EventEmitter<string>();
  @Output() duplicateNode = new EventEmitter<string>();


  searchQuery = '';

  categorizedNodes = computed(() => {
    const nodeTypes = this.registry.nodeTypes();
    const nodes = Object.entries(nodeTypes).map(([type, node]) => ({
      type,
      ...node
    }));

    const filtered = nodes.filter(n =>
      n.name.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
      n.category.toLowerCase().includes(this.searchQuery.toLowerCase())
    );

    const categories: Record<string, any[]> = {};
    filtered.forEach(node => {
      if (!categories[node.category]) {
        categories[node.category] = [];
      }
      categories[node.category].push(node);
    });

    return Object.entries(categories).map(([name, nodes]) => ({
      name,
      nodes
    }));
  });

  onSearch(event: any) {
    this.searchQuery = event.target.value;
  }

  selectNode(type: string) {
    this.nodeSelected.emit(type);
  }
}

