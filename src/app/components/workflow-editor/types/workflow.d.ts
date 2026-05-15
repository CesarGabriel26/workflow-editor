import { WorkflowNode } from "./node";
import { WorkflowLink } from "./workflow-draft";

export interface Workflow {
    variables?: Record<string, any>;
    nodes: WorkflowNode[];
    links: WorkflowLink[];
}