import { ExecutionContext } from "../types/workflow";
import { WorkflowDraft } from "../types/workflow-draft";



export class EngineCore {
    private maxSteps = 1000;

    /**
     * Executa o workflow de forma assíncrona.
     * Aceita um callback opcional para escutar eventos em tempo real (útil para o Front).
     */
    async run(
        draft: WorkflowDraft,
        registry: Map<string, any>,
        onEvent?: (event: { type: string;[key: string]: any }) => void,
        stepDelay = 0
    ): Promise<Record<string, any>> {

        if (onEvent) onEvent({ type: 'reset' });

        // 1. Hidratar e mapear nós
        const hydratedNodes = this._hydrateNodes(draft, registry);
        const nodeMap = new Map<string, any>(hydratedNodes.map(n => [n.id, n]));
        const links = draft.links ?? [];

        // 2. Inicializar o Contexto de Execução Compartilhado
        const context: ExecutionContext = {
            variables: { ...(draft.variables ?? {}) },
            nodeOutputs: {},
            nodeMap,
            links,
            emitLog: (nodeId, level, message) => {
                if (onEvent) onEvent({ type: 'log', entry: { nodeId, level, message, timestamp: new Date() } });
            }
        };

        // 3. Estratégia de Início Dinâmica:
        // Se houver um nó 'start', começamos por ele. Caso contrário, pegamos todos os nós sem inputs de dados.
        const startNode = hydratedNodes.find(n => n.type === 'start');
        let currentNodeId: string | null = startNode ? startNode.id : null;

        if (!currentNodeId) {
            context.emitLog('__engine__', 'info', 'Nenhum nó "start" encontrado. Iniciando via resolução de dependências de dados.');
            // Aqui você poderia disparar a execução baseada em nós órfãos de dados se necessário.
            // Para manter a compatibilidade com o seu IF, vamos iniciar pelos nós que não recebem links de lugar nenhum.
            const nodesWithIncomingLinks = new Set(links.map(l => l.toNode));
            const roots = hydratedNodes.filter(n => !nodesWithIncomingLinks.has(n.id));
            if (roots.length > 0) currentNodeId = roots[0].id;
        }

        let stepCount = 0;

        // 4. Loop Principal de Controle de Fluxo
        while (currentNodeId !== null) {
            if (stepCount >= this.maxSteps) {
                context.emitLog('__engine__', 'error', 'Limite máximo de steps atingido.');
                if (onEvent) onEvent({ type: 'error', message: 'Loop infinito detectado.' });
                break;
            }

            const node = nodeMap.get(currentNodeId);
            if (!node) break;

            context.currentNodeId = currentNodeId;

            stepCount++;
            if (onEvent) onEvent({ type: 'nodeStart', nodeId: currentNodeId, nodeName: node.name });

            if (stepDelay > 0) await new Promise(r => setTimeout(r, stepDelay));

            try {
                // RESOLUÇÃO DE INPUTS INTELIGENTE (Recursiva/Data-Driven/Assíncrona)
                const resolvedInputs = await this._resolveInputsRecursively(node, context, onEvent);

                let result: { outputs?: Record<string, any>; nextFlow?: string } = {};

                if (node.process) {
                    // Executa a função pura do nó passando os inputs resolvidos e o contexto modificado
                    result = await node.process(resolvedInputs, context) ?? {};
                } else {
                    result = { nextFlow: 'out-flow' };
                }

                // Salva as saídas calculadas deste nó no cache
                if (result.outputs) {
                    context.nodeOutputs[currentNodeId] = {
                        ...(context.nodeOutputs[currentNodeId] ?? {}),
                        ...result.outputs
                    };
                }

                if (onEvent) {
                    onEvent({ type: 'variableUpdate', variables: { ...context.variables } });
                    onEvent({ type: 'nodeComplete', nodeId: currentNodeId, outputs: result.outputs ?? {} });
                }

                // Determina o próximo passo de fluxo (Linha Roxa)
                if (result.nextFlow) {
                    const nextLink = links.find(l => l.fromNode === currentNodeId && l.fromOutput === result.nextFlow);
                    currentNodeId = nextLink ? nextLink.toNode : null;
                } else {
                    currentNodeId = null; // Fim do fluxo se o nó não ditar um próximo passo
                }

            } catch (err: any) {
                const msg = err?.message ?? String(err);
                context.emitLog(currentNodeId!, 'error', `Falha na execução: ${msg}`);
                if (onEvent) onEvent({ type: 'nodeError', nodeId: currentNodeId, error: msg });
                throw err;
            }
        }

        if (onEvent) onEvent({ type: 'done', variables: context.variables });
        return context.variables; // Retorna o estado final das variáveis globais
    }

    /**
     * Resolve as entradas de um nó buscando de forma recursiva e assíncrona os valores dos nós que o alimentam.
     * Isso transforma seus nós matemáticos/lógicos (Add, Subtract, Text) em executores automáticos na hora do input!
     */
    private async _resolveInputsRecursively(
        node: any, 
        context: ExecutionContext, 
        onEvent?: (event: any) => void
    ): Promise<Record<string, any>> {
        const resolved: Record<string, any> = {};

        // 1. Injeta primeiro os valores padrões definidos nos controlos visuais (com fallback de prefixo)
        if (node.controlls) {
            for (const ctrl of node.controlls) {
                resolved[ctrl.key] = ctrl.value;
                // Suporta opcionalmente chaves prefixadas como [nodeType]-[key] (ex: 'text-value')
                resolved[`${node.type}-${ctrl.key}`] = ctrl.value;
            }
        }

        // 2. Validação profissional de conexões de input obrigatoriamente preenchidas/conectadas
        for (const input of node.inputs ?? []) {
            if (input.type === 'process') continue;

            const incomingLink = context.links.find(l => l.toNode === node.id && l.toInput === input.id);
            const hasControl = node.controlls?.some((c: any) => c.key === input.id);

            if (!incomingLink && !hasControl) {
                const errorMsg = `Erro de Conexão: O input "${input.name}" do nó "${node.name}" não está conectado a nenhuma saída de dados e não possui controle de valor padrão.`;
                context.emitLog(node.id, 'error', errorMsg);
                throw new Error(errorMsg);
            }
        }

        // 3. Sobrescreve se houver um link de dados conectado à porta de entrada
        for (const input of node.inputs ?? []) {
            const incomingLink = context.links.find(l => l.toNode === node.id && l.toInput === input.id);

            if (incomingLink && incomingLink.fromOutput !== 'out-flow') {
                const sourceNodeId = incomingLink.fromNode;

                // Se o nó de origem ainda não calculou seus outputs, força a execução dele primeiro de forma assíncrona!
                if (!context.nodeOutputs[sourceNodeId]) {
                    const sourceNode = context.nodeMap.get(sourceNodeId);
                    if (sourceNode && sourceNode.process) {
                        // Notifica a interface visual de que este nó de dependência pura começou a executar (Outline Amarela)
                        if (onEvent) {
                            onEvent({ type: 'nodeStart', nodeId: sourceNodeId, nodeName: sourceNode.name });
                        }

                        try {
                            // Chamada recursiva assíncrona para resolver o pai primeiro (Data-Driven Puro)
                            const parentInputs = await this._resolveInputsRecursively(sourceNode, context, onEvent);
                            const parentResult = await sourceNode.process(parentInputs, context) ?? {};
                            context.nodeOutputs[sourceNodeId] = parentResult.outputs ?? {};

                            // Notifica a interface visual de que o nó dependente completou sua execução com sucesso (Outline Verde)
                            if (onEvent) {
                                onEvent({ 
                                    type: 'nodeComplete', 
                                    nodeId: sourceNodeId, 
                                    nodeName: sourceNode.name, 
                                    outputs: parentResult.outputs ?? {} 
                                });
                            }
                        } catch (err: any) {
                            const msg = err?.message ?? String(err);
                            if (onEvent) {
                                onEvent({ type: 'nodeError', nodeId: sourceNodeId, nodeName: sourceNode.name, error: msg });
                            }
                            throw err;
                        }
                    }
                }

                const sourceOutputs = context.nodeOutputs[sourceNodeId];
                if (sourceOutputs && sourceOutputs[incomingLink.fromOutput] !== undefined) {
                    resolved[input.id] = sourceOutputs[incomingLink.fromOutput];
                }
            }
        }

        return resolved;
    }

    private _hydrateNodes(draft: WorkflowDraft, registry: Map<string, any>): any[] {
        return draft.nodes.map(draftNode => {
            const template = registry.get(draftNode.type);
            if (!template) return null;

            const draftValueMap = new Map((draftNode.controlls ?? []).map((c: any) => [c.key, c.value]));
            const mergedControlls = template.controlls.map((tc: any) => ({
                ...tc,
                value: draftValueMap.has(tc.key) ? draftValueMap.get(tc.key) : tc.value
            }));

            return {
                id: draftNode.id,
                type: draftNode.type,
                name: template.name,
                controlls: mergedControlls,
                inputs: JSON.parse(JSON.stringify(template.inputs)),
                outputs: JSON.parse(JSON.stringify(template.outputs)),
                process: template.process
            };
        }).filter(n => n !== null);
    }
}