import { WorkflowNode } from "../types/node";

export const NODE_REGISTER: Record<string, Omit<WorkflowNode, 'id' | 'x' | 'y' | 'selected'> & { category: string }> = {
    start: {
        category: 'Flow',
        name: 'Start Node',
        controlls: [],
        inputs: [],
        outputs: [
            {
                id: 'out-flow',
                name: 'flow',
                source: 'output',
                type: 'process',
            }
        ]
    },
    setVariable: {
        category: 'Variables',
        name: 'Set Variable',
        controlls: [
            {
                name: 'Name',
                type: 'text',
                key: 'out-flow',
                value: ''
            },
            {
                name: 'Value',
                type: 'text',
                key: 'in-value',
                value: ''
            }
        ],


        inputs: [
            {
                id: 'in-flow',
                name: 'flow',
                source: 'input',
                type: 'process',
            },
            {
                id: 'in-value',
                name: 'Value',
                source: 'input',
                type: 'object',
            }
        ],
        outputs: [
            {
                id: 'out-flow',
                name: 'flow',
                source: 'output',
                type: 'process',
            }
        ],
        process: (inputs, context) => {
            const key = context.node.controlls.find((c: any) => c.key === 'out-flow')?.value;
            const value = inputs['in-value'] !== undefined
                ? inputs['in-value']
                : context.node.controlls.find((c: any) => c.key === 'in-value')?.value;

            if (key) {
                context.variables[key] = value;
            }
            return { nextFlow: 'out-flow' };
        }


    },
    getVariable: {
        category: 'Variables',
        name: 'Get Variable',
        controlls: [
            {
                name: 'Name',
                type: 'text',
                key: 'key',
                value: ''
            }
        ],
        inputs: [
            {
                id: 'in-flow',
                name: 'flow',
                source: 'input',
                type: 'process',
            },
        ],
        outputs: [
            {
                id: 'out-flow',
                name: 'flow',
                source: 'output',
                type: 'process',
            },
            {
                id: 'out-value',
                name: 'Value',
                source: 'output',
                type: 'object',
            }
        ],
        process: (inputs, context) => {
            const key = context.node.controlls.find((c: any) => c.key === 'key')?.value;
            return { outputs: { 'out-value': context.variables[key] }, nextFlow: 'out-flow' };
        }
    },
    if: {
        category: 'Logic',
        name: 'If Condition',
        controlls: [],
        inputs: [
            {
                id: 'in-flow',
                name: 'flow',
                source: 'input',
                type: 'process',
            },
            {
                id: 'in-cond',
                name: 'Condition',
                source: 'input',
                type: 'bool',
            }
        ],
        outputs: [
            {
                id: 'out-true',
                name: 'True',
                source: 'output',
                type: 'process',
            },
            {
                id: 'out-false',
                name: 'False',
                source: 'output',
                type: 'process',
            }
        ],
        process: (inputs) => {
            return { nextFlow: inputs['in-cond'] ? 'out-true' : 'out-false' };
        }
    },
    log: {
        category: 'Output',
        name: 'Log',
        controlls: [],
        inputs: [
            {
                id: 'in-flow',
                name: 'flow',
                source: 'input',
                type: 'process',
            },
            {
                id: 'in-msg',
                name: 'Message',
                source: 'input',
                type: 'object',
            }
        ],
        outputs: [
            {
                id: 'out-flow',
                name: 'flow',
                source: 'output',
                type: 'process',
            }
        ],
        process: (inputs) => {
            console.log('Workflow Log:', inputs['in-msg']);
            return { nextFlow: 'out-flow' };
        }
    },
    add: {
        category: 'Math',
        name: 'Add',
        controlls: [],
        inputs: [
            { id: 'in-flow', name: 'flow', source: 'input', type: 'process' },
            { id: 'a', name: 'A', source: 'input', type: 'number' },
            { id: 'b', name: 'B', source: 'input', type: 'number' }
        ],
        outputs: [
            { id: 'out-flow', name: 'flow', source: 'output', type: 'process' },
            { id: 'res', name: 'Result', source: 'output', type: 'number' }
        ],
        process: (inputs) => ({ nextFlow: 'out-flow', outputs: { res: Number(inputs['a'] || 0) + Number(inputs['b'] || 0) } })
    },
    subtract: {
        category: 'Math',
        name: 'Subtract',
        controlls: [],
        inputs: [
            { id: 'in-flow', name: 'flow', source: 'input', type: 'process' },
            { id: 'a', name: 'A', source: 'input', type: 'number' },
            { id: 'b', name: 'B', source: 'input', type: 'number' }
        ],
        outputs: [
            { id: 'out-flow', name: 'flow', source: 'output', type: 'process' },
            { id: 'res', name: 'Result', source: 'output', type: 'number' }
        ],
        process: (inputs) => ({ nextFlow: 'out-flow', outputs: { res: (inputs['a'] || 0) - (inputs['b'] || 0) } })
    },
    multiply: {
        category: 'Math',
        name: 'Multiply',
        controlls: [],
        inputs: [
            { id: 'in-flow', name: 'flow', source: 'input', type: 'process' },
            { id: 'a', name: 'A', source: 'input', type: 'number' },
            { id: 'b', name: 'B', source: 'input', type: 'number' }
        ],
        outputs: [
            { id: 'out-flow', name: 'flow', source: 'output', type: 'process' },
            { id: 'res', name: 'Result', source: 'output', type: 'number' }
        ],
        process: (inputs) => ({ nextFlow: 'out-flow', outputs: { res: (inputs['a'] || 0) * (inputs['b'] || 0) } })
    },
    divide: {
        category: 'Math',
        name: 'Divide',
        controlls: [],
        inputs: [
            { id: 'in-flow', name: 'flow', source: 'input', type: 'process' },
            { id: 'a', name: 'A', source: 'input', type: 'number' },
            { id: 'b', name: 'B', source: 'input', type: 'number' }
        ],
        outputs: [
            { id: 'out-flow', name: 'flow', source: 'output', type: 'process' },
            { id: 'res', name: 'Result', source: 'output', type: 'number' }
        ],
        process: (inputs) => ({ nextFlow: 'out-flow', outputs: { res: (inputs['a'] || 1) / (inputs['b'] || 1) } })
    },
    and: {
        category: 'Logic',
        name: 'AND',
        controlls: [],
        inputs: [
            { id: 'in-flow', name: 'flow', source: 'input', type: 'process' },
            { id: 'a', name: 'A', source: 'input', type: 'bool' },
            { id: 'b', name: 'B', source: 'input', type: 'bool' }
        ],
        outputs: [
            { id: 'out-flow', name: 'flow', source: 'output', type: 'process' },
            { id: 'res', name: 'Result', source: 'output', type: 'bool' }
        ],
        process: (inputs) => ({ nextFlow: 'out-flow', outputs: { res: !!inputs['a'] && !!inputs['b'] } })
    },
    or: {
        category: 'Logic',
        name: 'OR',
        controlls: [],
        inputs: [
            { id: 'in-flow', name: 'flow', source: 'input', type: 'process' },
            { id: 'a', name: 'A', source: 'input', type: 'bool' },
            { id: 'b', name: 'B', source: 'input', type: 'bool' }
        ],
        outputs: [
            { id: 'out-flow', name: 'flow', source: 'output', type: 'process' },
            { id: 'res', name: 'Result', source: 'output', type: 'bool' }
        ],
        process: (inputs) => ({ nextFlow: 'out-flow', outputs: { res: !!inputs['a'] || !!inputs['b'] } })
    },
    not: {
        category: 'Logic',
        name: 'NOT',
        controlls: [],
        inputs: [
            { id: 'in-flow', name: 'flow', source: 'input', type: 'process' },
            { id: 'a', name: 'Input', source: 'input', type: 'bool' }
        ],
        outputs: [
            { id: 'out-flow', name: 'flow', source: 'output', type: 'process' },
            { id: 'res', name: 'Result', source: 'output', type: 'bool' }
        ],
        process: (inputs) => ({ nextFlow: 'out-flow', outputs: { res: !inputs['a'] } })
    },
    equals: {
        category: 'Logic',
        name: 'Equals',
        controlls: [],
        inputs: [
            { id: 'in-flow', name: 'flow', source: 'input', type: 'process' },
            { id: 'a', name: 'A', source: 'input', type: 'object' },
            { id: 'b', name: 'B', source: 'input', type: 'object' }
        ],
        outputs: [
            { id: 'out-flow', name: 'flow', source: 'output', type: 'process' },
            { id: 'res', name: 'Result', source: 'output', type: 'bool' }
        ],
        process: (inputs) => ({ nextFlow: 'out-flow', outputs: { res: inputs['a'] == inputs['b'] } })
    },
    greaterThan: {
        category: 'Logic',
        name: 'Greater Than',
        controlls: [],
        inputs: [
            { id: 'in-flow', name: 'flow', source: 'input', type: 'process' },
            { id: 'a', name: 'A', source: 'input', type: 'number' },
            { id: 'b', name: 'B', source: 'input', type: 'number' }
        ],
        outputs: [
            { id: 'out-flow', name: 'flow', source: 'output', type: 'process' },
            { id: 'res', name: 'Result', source: 'output', type: 'bool' }
        ],
        process: (inputs) => ({ nextFlow: 'out-flow', outputs: { res: Number(inputs['a'] || 0) > Number(inputs['b'] || 0) } })
    },
    concat: {
        category: 'String',
        name: 'Concat',
        controlls: [],
        inputs: [
            { id: 'in-flow', name: 'flow', source: 'input', type: 'process' },
            { id: 'a', name: 'A', source: 'input', type: 'text' },
            { id: 'b', name: 'B', source: 'input', type: 'text' }
        ],
        outputs: [
            { id: 'out-flow', name: 'flow', source: 'output', type: 'process' },
            { id: 'res', name: 'Result', source: 'output', type: 'text' }
        ],
        process: (inputs) => ({ nextFlow: 'out-flow', outputs: { res: (inputs['a'] || '') + (inputs['b'] || '') } })
    }
}



