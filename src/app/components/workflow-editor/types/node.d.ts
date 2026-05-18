import { ExecutionContext } from "./workflow";

export interface WorkflowNodeControl {
    name: string;
    type: 'text' | 'number' | 'select' | 'radio' | 'checkbox' | 'date' ;
    key: string;
    value: any;
    options?: { label: string, value: string }[];
    onUpdate?: (value: any, node: WorkflowNode, service: any) => void;
}

export interface WorkflowNodeLink {
    id: string;
    name: string;
    source: 'input' | 'output';
    type: 'process' | 'text' | 'number' | 'bool' | 'array' | 'object' | 'date' | 'any';
    x?: number;
    y?: number;
    connections?: string[];
    allowMultiple?: boolean;
}


export interface WorkflowNode {
    id: string;
    type?: string;
    name: string;
    x: number;
    y: number;
    width?: number;
    height?: number;
    metadata?: any;

    controlls: WorkflowNodeControl[];
    inputs: WorkflowNodeLink[];
    outputs: WorkflowNodeLink[];
    selected?: boolean;
    onMouseDownNode?: (id: string, evenet: any) => void;
    onMouseDownOutput?: (outputPositionX: number, outputPositionY: number, nodeId: string, outputId: string) => void;
    onMouseEnterInput?: (inputPositionX: number, inputPositionY: number, nodeId: string, inputId: string) => void;
    onMouseLeaveInput?: (nodeId: string, inputId: string) => void;

    process?: (inputs: Record<string, any>, context: ExecutionContext) => 
        | Promise<{ outputs?: Record<string, any>, nextFlow?: string } | void> 
        | { outputs?: Record<string, any>, nextFlow?: string } 
        | void;
}
