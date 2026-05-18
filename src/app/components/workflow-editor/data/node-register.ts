import { WorkflowNode } from "../types/node";
import { ExecutionContext } from "../types/workflow";

const RAW_VALUE_REGISTER: Record<string, Omit<WorkflowNode, 'id' | 'x' | 'y' | 'selected'> & { category: string }> = {
    text: {
        category: 'Raw Value',
        name: 'Text',
        controlls: [
            {
                name: 'Value',
                type: 'text',
                key: 'value',
                value: ''
            }
        ],
        inputs: [],
        outputs: [
            {
                id: 'out-value',
                name: 'String',
                source: 'output',
                type: 'text'
            }
        ],
        process: (inputs: Record<string, any>, context: any) => {
            return {
                outputs: {
                    'out-value': inputs['value']
                }
            };
        }
    },
    number: {
        category: 'Raw Value',
        name: 'Number',
        controlls: [
            {
                name: 'Value',
                type: 'text',
                key: 'value',
                value: ''
            }
        ],
        inputs: [],
        outputs: [
            {
                id: 'out-value',
                name: 'Number',
                source: 'output',
                type: 'number'
            }
        ],
        process: (inputs: Record<string, any>, context: any) => {
            return {
                outputs: {
                    'out-value': inputs['value']
                }
            };
        }
    },
    boolean: {
        category: 'Raw Value',
        name: 'Boolean',
        controlls: [
            {
                name: 'Value',
                type: 'checkbox',
                key: 'value',
                value: false
            }
        ],
        inputs: [],
        outputs: [
            {
                id: 'out-value',
                name: 'Boolean',
                source: 'output',
                type: 'bool'
            }
        ],
        process: (inputs: Record<string, any>, context: any) => {
            return {
                outputs: {
                    'out-value': inputs['value']
                }
            };
        }
    },
    // array: {
    //     category: 'Raw Value',
    //     name: 'Array',
    //     controlls: [
    //         {
    //             name: 'Value',
    //             type: 'array',
    //             key: 'value',
    //             value: []
    //         }
    //     ],
    //     inputs: [],
    //     outputs: [
    //         {
    //             id: 'out-value',
    //             name: 'Array',
    //             source: 'output',
    //             type: 'array'
    //         }
    //     ],
    //     process: (inputs: Record<string, any>, context: any) => {
    //         return {
    //             outputs: {
    //                 'out-value': inputs['array-value']
    //             }
    //         };
    //     }
    // },
    // object: {
    //     category: 'Raw Value',
    //     name: 'Object',
    //     controlls: [
    //         {
    //             name: 'Value',
    //             type: 'object',
    //             key: 'value',
    //             value: {}
    //         }
    //     ],
    //     inputs: [],
    //     outputs: [
    //         {
    //             id: 'out-value',
    //             name: 'Object',
    //             source: 'output',
    //             type: 'object'
    //         }
    //     ],
    //     process: (inputs: Record<string, any>, context: any) => {
    //         return {
    //             outputs: {
    //                 'out-value': inputs['object-value']
    //             }
    //         };
    //     }
    // },
    date: {
        category: 'Raw Value',
        name: 'Date',
        controlls: [
            {
                name: 'Value',
                type: 'date',
                key: 'value',
                value: new Date().toISOString().split('T')[0]
            }
        ],
        inputs: [],
        outputs: [
            {
                id: 'out-value',
                name: 'Date',
                source: 'output',
                type: 'date'
            }
        ],
        process: (inputs: Record<string, any>, context: any) => {
            return {
                outputs: {
                    'out-value': inputs['value']
                }
            };
        }
    },
    functionNode: {
        category: 'Functions',
        name: 'System Functions',
        controlls: [
            {
                name: 'Select Function',
                type: 'select', // Um select/dropdown fica excelente na UI para essa finalidade
                key: 'function-type',
                value: 'now', // Valor padrão
                options: [
                    { label: 'Current Date (YYYY-MM-DD)', value: 'current_date' },
                    { label: 'Full ISO DateTime', value: 'now' },
                    { label: 'Timestamp (Ms)', value: 'timestamp' },
                    { label: 'To Uppercase', value: 'uppercase' } // Exemplo de função que transforma um dado
                ]
            }
        ],
        inputs: [
            // Entrada opcional caso a função precise processar alguma string/dado externo
            // { id: 'in-data', name: 'Input Data', source: 'input', type: 'any' }
        ],
        outputs: [
            { id: 'out-value', name: 'Result', source: 'output', type: 'any' }
        ],
        process: (inputs: Record<string, any>, context: any) => {
            let response: any = null;

            // Captura qual função foi escolhida no control dropdown
            const targetFunction = inputs['function-type'];

            // Captura o dado da porta de entrada (se houver alguma conexão alimentando-a)
            const inputData = inputs['in-data'];

            switch (targetFunction) {
                case 'current_date':
                    response = new Date().toISOString().split('T')[0];
                    break;

                case 'now':
                    response = new Date().toISOString();
                    break;

                case 'timestamp':
                    response = Date.now();
                    break;

                case 'uppercase':
                    // Se o usuário escolher 'uppercase', ele transforma o dado que entrou pela porta 'in-data'
                    response = inputData ? String(inputData).toUpperCase() : '';
                    break;

                default:
                    response = 'Unknown Function';
            }

            return {
                outputs: {
                    'out-value': response
                }
            };
        }
    }
}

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
            const key = inputs['out-flow'];
            const value = inputs['in-value'];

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
            const key = inputs['key'];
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
        controlls: [
            {
                name: 'Message',
                type: 'text',
                key: 'in-msg',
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
        process: (inputs, context) => {
            const msg = inputs['in-msg'];
            console.log('Workflow Log:', msg);
            context.emitLog(context.currentNodeId || 'log', 'log', String(msg));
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
        process: (inputs) => ({ nextFlow: 'out-flow', outputs: { res: Number(inputs['a'] || 0) - Number(inputs['b'] || 0) } })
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
        process: (inputs) => ({ nextFlow: 'out-flow', outputs: { res: Number(inputs['a'] || 0) * Number(inputs['b'] || 0) } })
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
        process: (inputs) => ({ nextFlow: 'out-flow', outputs: { res: Number(inputs['a'] || 1) / Number(inputs['b'] || 1) } })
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
    },
    objectCreate: {
        category: 'Object',
        name: 'Object Create',
        controlls: [],
        inputs: [{ id: 'in-flow', name: 'flow', source: 'input', type: 'process' }],
        outputs: [
            { id: 'out-flow', name: 'flow', source: 'output', type: 'process' },
            { id: 'res', name: 'Object', source: 'output', type: 'object' }
        ],
        process: () => ({ nextFlow: 'out-flow', outputs: { res: {} } })
    },
    objectGet: {
        category: 'Object',
        name: 'Object Get',
        controlls: [{ name: 'Key', type: 'text', key: 'key', value: '' }],
        inputs: [
            { id: 'in-flow', name: 'flow', source: 'input', type: 'process' },
            { id: 'obj', name: 'Object', source: 'input', type: 'object' },
            { id: 'key', name: 'Key', source: 'input', type: 'text' }
        ],
        outputs: [
            { id: 'out-flow', name: 'flow', source: 'output', type: 'process' },
            { id: 'res', name: 'Value', source: 'output', type: 'object' }
        ],
        process: (inputs) => {
            const key = inputs['key'];
            const obj = inputs['obj'] || {};
            return { nextFlow: 'out-flow', outputs: { res: obj[key] } };
        }
    },
    objectSet: {
        category: 'Object',
        name: 'Object Set',
        controlls: [{ name: 'Key', type: 'text', key: 'key', value: '' }],
        inputs: [
            { id: 'in-flow', name: 'flow', source: 'input', type: 'process' },
            { id: 'obj', name: 'Object', source: 'input', type: 'object' },
            { id: 'key', name: 'Key', source: 'input', type: 'text' },
            { id: 'val', name: 'Value', source: 'input', type: 'object' }
        ],
        outputs: [
            { id: 'out-flow', name: 'flow', source: 'output', type: 'process' },
            { id: 'res', name: 'Object', source: 'output', type: 'object' }
        ],
        process: (inputs) => {
            const key = inputs['key'];
            const obj = { ...(inputs['obj'] || {}) };
            if (key) obj[key] = inputs['val'];
            return { nextFlow: 'out-flow', outputs: { res: obj } };
        }
    },
    objectKeys: {
        category: 'Object',
        name: 'Object Keys',
        controlls: [],
        inputs: [
            { id: 'in-flow', name: 'flow', source: 'input', type: 'process' },
            { id: 'obj', name: 'Object', source: 'input', type: 'object' }
        ],
        outputs: [
            { id: 'out-flow', name: 'flow', source: 'output', type: 'process' },
            { id: 'res', name: 'Keys', source: 'output', type: 'object' }
        ],
        process: (inputs) => ({ nextFlow: 'out-flow', outputs: { res: Object.keys(inputs['obj'] || {}) } })
    },
    arrayCreate: {
        category: 'Array',
        name: 'Array Create',
        controlls: [],
        inputs: [{ id: 'in-flow', name: 'flow', source: 'input', type: 'process' }],
        outputs: [
            { id: 'out-flow', name: 'flow', source: 'output', type: 'process' },
            { id: 'res', name: 'Array', source: 'output', type: 'object' }
        ],
        process: () => ({ nextFlow: 'out-flow', outputs: { res: [] } })
    },
    arrayLength: {
        category: 'Array',
        name: 'Array Length',
        controlls: [],
        inputs: [
            { id: 'in-flow', name: 'flow', source: 'input', type: 'process' },
            { id: 'arr', name: 'Array', source: 'input', type: 'object' }
        ],
        outputs: [
            { id: 'out-flow', name: 'flow', source: 'output', type: 'process' },
            { id: 'res', name: 'Length', source: 'output', type: 'number' }
        ],
        process: (inputs) => {
            const arr = inputs['arr'];
            return { nextFlow: 'out-flow', outputs: { res: Array.isArray(arr) ? arr.length : 0 } };
        }
    },
    arrayGet: {
        category: 'Array',
        name: 'Array Get',
        controlls: [{ name: 'Index', type: 'number', key: 'index', value: 0 }],
        inputs: [
            { id: 'in-flow', name: 'flow', source: 'input', type: 'process' },
            { id: 'arr', name: 'Array', source: 'input', type: 'object' },
            { id: 'index', name: 'Index', source: 'input', type: 'number' }
        ],
        outputs: [
            { id: 'out-flow', name: 'flow', source: 'output', type: 'process' },
            { id: 'res', name: 'Value', source: 'output', type: 'object' }
        ],
        process: (inputs) => {
            const index = inputs['index'] !== undefined ? Number(inputs['index']) : 0;
            const arr = inputs['arr'];
            return { nextFlow: 'out-flow', outputs: { res: Array.isArray(arr) ? arr[index] : undefined } };
        }
    },
    arrayPush: {
        category: 'Array',
        name: 'Array Push',
        controlls: [],
        inputs: [
            { id: 'in-flow', name: 'flow', source: 'input', type: 'process' },
            { id: 'arr', name: 'Array', source: 'input', type: 'object' },
            { id: 'val', name: 'Value', source: 'input', type: 'object' }
        ],
        outputs: [
            { id: 'out-flow', name: 'flow', source: 'output', type: 'process' },
            { id: 'res', name: 'Array', source: 'output', type: 'object' }
        ],
        process: (inputs) => {
            const arr = Array.isArray(inputs['arr']) ? [...inputs['arr']] : [];
            if (inputs['val'] !== undefined) arr.push(inputs['val']);
            return { nextFlow: 'out-flow', outputs: { res: arr } };
        }
    },
    arrayJoin: {
        category: 'Array',
        name: 'Array Join',
        controlls: [{ name: 'Separator', type: 'text', key: 'sep', value: ',' }],
        inputs: [
            { id: 'in-flow', name: 'flow', source: 'input', type: 'process' },
            { id: 'arr', name: 'Array', source: 'input', type: 'object' },
            { id: 'sep', name: 'Separator', source: 'input', type: 'text' }
        ],
        outputs: [
            { id: 'out-flow', name: 'flow', source: 'output', type: 'process' },
            { id: 'res', name: 'Text', source: 'output', type: 'text' }
        ],
        process: (inputs) => {
            const sep = inputs['sep'] !== undefined ? String(inputs['sep']) : ',';
            const arr = inputs['arr'];
            return { nextFlow: 'out-flow', outputs: { res: Array.isArray(arr) ? arr.join(sep) : '' } };
        }
    },
    stringSplit: {
        category: 'String',
        name: 'String Split',
        controlls: [{ name: 'Separator', type: 'text', key: 'sep', value: ',' }],
        inputs: [
            { id: 'in-flow', name: 'flow', source: 'input', type: 'process' },
            { id: 'str', name: 'Text', source: 'input', type: 'text' },
            { id: 'sep', name: 'Separator', source: 'input', type: 'text' }
        ],
        outputs: [
            { id: 'out-flow', name: 'flow', source: 'output', type: 'process' },
            { id: 'res', name: 'Array', source: 'output', type: 'object' }
        ],
        process: (inputs) => {
            const sep = inputs['sep'] !== undefined ? String(inputs['sep']) : ',';
            const str = String(inputs['str'] || '');
            return { nextFlow: 'out-flow', outputs: { res: str.split(sep) } };
        }
    },
    stringReplace: {
        category: 'String',
        name: 'String Replace',
        controlls: [
            { name: 'Search', type: 'text', key: 'search', value: '' },
            { name: 'Replace', type: 'text', key: 'replace', value: '' }
        ],
        inputs: [
            { id: 'in-flow', name: 'flow', source: 'input', type: 'process' },
            { id: 'str', name: 'Text', source: 'input', type: 'text' },
            { id: 'search', name: 'Search', source: 'input', type: 'text' },
            { id: 'replace', name: 'Replace', source: 'input', type: 'text' }
        ],
        outputs: [
            { id: 'out-flow', name: 'flow', source: 'output', type: 'process' },
            { id: 'res', name: 'Result', source: 'output', type: 'text' }
        ],
        process: (inputs) => {
            const search = inputs['search'] !== undefined ? String(inputs['search']) : '';
            const replace = inputs['replace'] !== undefined ? String(inputs['replace']) : '';
            const str = String(inputs['str'] || '');
            return { nextFlow: 'out-flow', outputs: { res: str.split(search).join(replace) } };
        }
    },
    contains: {
        category: 'String',
        name: 'Contains',
        controlls: [{ name: 'Value', type: 'text', key: 'val', value: '' }],
        inputs: [
            { id: 'in-flow', name: 'flow', source: 'input', type: 'process' },
            { id: 'source', name: 'Text/Array', source: 'input', type: 'object' },
            { id: 'val', name: 'Value', source: 'input', type: 'object' }
        ],
        outputs: [
            { id: 'out-flow', name: 'flow', source: 'output', type: 'process' },
            { id: 'res', name: 'Result', source: 'output', type: 'bool' }
        ],
        process: (inputs) => {
            const val = inputs['val'];
            const source = inputs['source'];
            let res = false;
            if (Array.isArray(source)) {
                res = source.includes(val);
            } else if (typeof source === 'string') {
                res = source.includes(String(val || ''));
            }
            return { nextFlow: 'out-flow', outputs: { res } };
        }
    },
    notEquals: {
        category: 'Logic',
        name: 'Not Equals',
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
        process: (inputs) => ({ nextFlow: 'out-flow', outputs: { res: inputs['a'] != inputs['b'] } })
    },
    lessThan: {
        category: 'Logic',
        name: 'Less Than',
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
        process: (inputs) => ({ nextFlow: 'out-flow', outputs: { res: Number(inputs['a'] || 0) < Number(inputs['b'] || 0) } })
    },
    lessOrEqual: {
        category: 'Logic',
        name: 'Less or Equal',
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
        process: (inputs) => ({ nextFlow: 'out-flow', outputs: { res: Number(inputs['a'] || 0) <= Number(inputs['b'] || 0) } })
    },
    greaterOrEqual: {
        category: 'Logic',
        name: 'Greater or Equal',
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
        process: (inputs) => ({ nextFlow: 'out-flow', outputs: { res: Number(inputs['a'] || 0) >= Number(inputs['b'] || 0) } })
    },
    isEmpty: {
        category: 'Logic',
        name: 'Is Empty',
        controlls: [],
        inputs: [
            { id: 'in-flow', name: 'flow', source: 'input', type: 'process' },
            { id: 'a', name: 'Input', source: 'input', type: 'object' }
        ],
        outputs: [
            { id: 'out-flow', name: 'flow', source: 'output', type: 'process' },
            { id: 'res', name: 'Result', source: 'output', type: 'bool' }
        ],
        process: (inputs) => {
            const val = inputs['a'];
            let res = false;
            if (val === null || val === undefined) res = true;
            else if (Array.isArray(val)) res = val.length === 0;
            else if (typeof val === 'string') res = val.trim().length === 0;
            else if (typeof val === 'object') res = Object.keys(val).length === 0;
            return { nextFlow: 'out-flow', outputs: { res } };
        }
    },
    ...RAW_VALUE_REGISTER
};
