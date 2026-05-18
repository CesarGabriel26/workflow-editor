import { WorkflowNode } from "./node";
import { WorkflowLink } from "./workflow-draft";

export interface Workflow {
    variables?: Record<string, any>;
    nodes: WorkflowNode[];
    links: WorkflowLink[];
}

export interface ExecutionContext {
    variables: Record<string, any>;
    nodeOutputs: Record<string, Record<string, any>>;
    nodeMap: Map<string, any>;
    links: any[];
    emitLog: (nodeId: string, level: string, message: string) => void;
    currentNodeId?: string;
}