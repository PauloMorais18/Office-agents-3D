# Arquitetura remota do Agent Office 3D

## Objetivo

Hospedar a interface 3D na Vercel e executar Ollama, Claude Code e outras IAs em um servidor próprio. O servidor atualiza o Supabase a cada etapa, e o site acompanha essas mudanças em tempo real.

## Arquitetura proposta

```text
Servidor próprio
├── Ollama
├── Claude Code e outras IAs
├── Orquestrador
└── Adaptadores dos agentes
        │
        ▼
     Supabase
        │
        ▼
Frontend 3D na Vercel
```

## Responsabilidades

### Vercel

- Hospedar o frontend React e a interface 3D.
- Autenticar usuários.
- Ler o estado inicial no Supabase.
- Escutar mudanças usando Supabase Realtime.
- Atualizar agentes, funções, estados e atividades.
- Mostrar decisões pendentes para o gerente.

### Servidor próprio

- Executar Ollama, Claude Code e outros provedores.
- Orquestrar tarefas e subagentes.
- Atribuir funções aos agentes.
- Registrar o progresso de cada etapa.
- Atualizar o Supabase.
- Enviar heartbeat e sinalizar agentes desconectados.

### Supabase

- Armazenar o estado atual dos agentes.
- Manter o histórico de eventos e tarefas.
- Fornecer autenticação, banco de dados e Realtime.
- Isolar dados por usuário e workspace usando RLS.

## Eventos principais

```text
agent.started
agent.role_assigned
task.started
task.progress
task.waiting_decision
task.completed
agent.disconnected
```

## Entidades iniciais

- `workspaces`
- `projects`
- `sessions`
- `agents`
- `tasks`
- `task_steps`
- `agent_events`
- `manager_decisions`
- `agent_presence`

## Fluxo de decisão do gerente

Quando um agente precisar de uma decisão, o servidor deverá:

1. Criar um registro em `manager_decisions`.
2. Alterar o agente para `waiting`.
3. Publicar o evento no Supabase.
4. Mostrar a solicitação no escritório 3D.
5. Retomar a tarefa quando o gerente responder.

## Segurança

- O navegador nunca deve acessar diretamente o Ollama.
- Tokens de API devem permanecer no servidor próprio.
- O frontend deve usar autenticação do Supabase.
- As tabelas devem ter políticas RLS por workspace.
- Eventos precisam de autenticação e idempotência.
- O servidor deve suportar reconexão e evitar eventos duplicados.

## Migração por fases

1. Adicionar Supabase e autenticação mantendo o modo local.
2. Criar o servidor de eventos remoto e integrar Supabase Realtime.
3. Adicionar adaptadores para Ollama, Claude e outros provedores.
4. Publicar o frontend na Vercel.

## Observação de hospedagem

A Vercel é adequada para o frontend e chamadas HTTP curtas. O processo contínuo de orquestração, WebSockets persistentes, filas de eventos e Ollama devem permanecer em um servidor separado.
