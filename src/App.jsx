import React, { useCallback, useMemo, useState } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  addEdge,
  useEdgesState,
  useNodesState,
  Handle,
  Position,
  MarkerType,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  Bot,
  CheckCircle2,
  ClipboardList,
  Download,
  Flag,
  GitBranch,
  Play,
  Plus,
  RefreshCcw,
  Rocket,
  Save,
  Trash2,
  Upload,
  UserCheck,
  XCircle,
} from "lucide-react";

const AUTOMATIONS = [
  { id: "send_email", label: "Send Email", params: ["to", "subject"] },
  { id: "generate_doc", label: "Generate Document", params: ["template", "recipient"] },
  { id: "create_ticket", label: "Create HR Ticket", params: ["category", "priority"] },
  { id: "notify_slack", label: "Notify Slack Channel", params: ["channel", "message"] },
];

const NODE_META = {
  start: {
    label: "Start Node",
    icon: Rocket,
    accent: "from-emerald-500 to-cyan-500",
    description: "Workflow entry point",
  },
  task: {
    label: "Task Node",
    icon: ClipboardList,
    accent: "from-blue-500 to-indigo-500",
    description: "Human task",
  },
  approval: {
    label: "Approval Node",
    icon: UserCheck,
    accent: "from-amber-500 to-orange-500",
    description: "Manager / HR approval",
  },
  automated: {
    label: "Automated Step",
    icon: Bot,
    accent: "from-fuchsia-500 to-pink-500",
    description: "System action",
  },
  end: {
    label: "End Node",
    icon: Flag,
    accent: "from-rose-500 to-red-500",
    description: "Workflow completion",
  },
};

function uid(prefix = "id") {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

function defaultData(type) {
  switch (type) {
    case "start":
      return { title: "Start Onboarding", metadata: [{ key: "department", value: "Engineering" }] };
    case "task":
      return {
        title: "Collect Documents",
        description: "Ask employee to upload PAN, Aadhaar, and bank details.",
        assignee: "HR Executive",
        dueDate: "",
        customFields: [{ key: "priority", value: "high" }],
      };
    case "approval":
      return { title: "Manager Approval", approverRole: "Manager", threshold: 75 };
    case "automated":
      return {
        title: "Send Welcome Email",
        actionId: "send_email",
        params: { to: "employee@email.com", subject: "Welcome to Tredence" },
      };
    case "end":
      return { endMessage: "Workflow completed successfully", showSummary: true };
    default:
      return {};
  }
}

function WorkflowNode({ id, data, selected }) {
  const meta = NODE_META[data.kind];
  const Icon = meta.icon;
  const hasError = data.errors?.length > 0;

  return (
    <div
      className={`min-w-[210px] rounded-2xl border bg-slate-900/95 shadow-xl backdrop-blur transition ${
        selected ? "border-cyan-400 ring-2 ring-cyan-400/30" : hasError ? "border-red-400" : "border-slate-700"
      }`}
    >
      <Handle type="target" position={Position.Top} />
      <div className={`h-1.5 rounded-t-2xl bg-gradient-to-r ${meta.accent}`} />
      <div className="p-4">
        <div className="mb-3 flex items-start gap-3">
          <div className={`rounded-xl bg-gradient-to-r ${meta.accent} p-2 text-white`}>
            <Icon size={17} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">
              {data.title || data.endMessage || meta.label}
            </p>
            <p className="text-xs text-slate-400">{meta.description}</p>
          </div>
        </div>

        {data.kind === "task" && <p className="text-xs text-slate-300">Assignee: {data.assignee || "Not set"}</p>}
        {data.kind === "approval" && <p className="text-xs text-slate-300">Role: {data.approverRole || "Not set"}</p>}
        {data.kind === "automated" && (
          <p className="text-xs text-slate-300">
            Action: {AUTOMATIONS.find((a) => a.id === data.actionId)?.label || "Not selected"}
          </p>
        )}
        {hasError && <p className="mt-3 text-xs text-red-300">⚠ {data.errors[0]}</p>}
      </div>
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}

const nodeTypes = {
  start: WorkflowNode,
  task: WorkflowNode,
  approval: WorkflowNode,
  automated: WorkflowNode,
  end: WorkflowNode,
};

function TextInput({ label, value, onChange, type = "text", placeholder }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-slate-300">{label}</span>
      <input
        type={type}
        value={value || ""}
        placeholder={placeholder}
        onChange={(e) => onChange(type === "number" ? Number(e.target.value) : e.target.value)}
        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none transition focus:border-cyan-400"
      />
    </label>
  );
}

function TextArea({ label, value, onChange }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-slate-300">{label}</span>
      <textarea
        value={value || ""}
        rows={3}
        onChange={(e) => onChange(e.target.value)}
        className="w-full resize-none rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none transition focus:border-cyan-400"
      />
    </label>
  );
}

function KeyValueEditor({ label, value = [], onChange }) {
  const update = (index, field, fieldValue) => {
    const next = [...value];
    next[index] = { ...next[index], [field]: fieldValue };
    onChange(next);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-slate-300">{label}</p>
        <button
          onClick={() => onChange([...value, { key: "", value: "" }])}
          className="flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 text-xs text-cyan-300 hover:bg-slate-700"
        >
          <Plus size={12} /> Add
        </button>
      </div>
      {value.map((item, index) => (
        <div key={index} className="grid grid-cols-[1fr_1fr_auto] gap-2">
          <input
            value={item.key}
            placeholder="key"
            onChange={(e) => update(index, "key", e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-2 text-xs outline-none focus:border-cyan-400"
          />
          <input
            value={item.value}
            placeholder="value"
            onChange={(e) => update(index, "value", e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-2 text-xs outline-none focus:border-cyan-400"
          />
          <button
            onClick={() => onChange(value.filter((_, i) => i !== index))}
            className="rounded-lg bg-red-500/10 px-2 text-red-300 hover:bg-red-500/20"
          >
            <Trash2 size={13} />
          </button>
        </div>
      ))}
    </div>
  );
}

function ConfigPanel({ selectedNode, updateNode, deleteSelected }) {
  if (!selectedNode) {
    return (
      <aside className="h-full border-l border-slate-800 bg-slate-900 p-5">
        <h2 className="text-sm font-semibold text-white">Node Configuration</h2>
        <p className="mt-3 text-sm text-slate-400">Select any node on the canvas to edit its form fields.</p>
      </aside>
    );
  }

  const data = selectedNode.data;
  const patch = (partial) => updateNode(selectedNode.id, partial);

  return (
    <aside className="h-full overflow-y-auto border-l border-slate-800 bg-slate-900 p-5">
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-white">Configure {NODE_META[data.kind].label}</h2>
          <p className="text-xs text-slate-400">Controlled form mapped to selected node state</p>
        </div>
        <button onClick={deleteSelected} className="rounded-xl bg-red-500/10 p-2 text-red-300 hover:bg-red-500/20">
          <Trash2 size={16} />
        </button>
      </div>

      <div className="space-y-4">
        {data.kind === "start" && (
          <>
            <TextInput label="Start title" value={data.title} onChange={(title) => patch({ title })} />
            <KeyValueEditor label="Metadata" value={data.metadata} onChange={(metadata) => patch({ metadata })} />
          </>
        )}

        {data.kind === "task" && (
          <>
            <TextInput label="Title" value={data.title} onChange={(title) => patch({ title })} />
            <TextArea label="Description" value={data.description} onChange={(description) => patch({ description })} />
            <TextInput label="Assignee" value={data.assignee} onChange={(assignee) => patch({ assignee })} />
            <TextInput label="Due date" type="date" value={data.dueDate} onChange={(dueDate) => patch({ dueDate })} />
            <KeyValueEditor label="Custom fields" value={data.customFields} onChange={(customFields) => patch({ customFields })} />
          </>
        )}

        {data.kind === "approval" && (
          <>
            <TextInput label="Title" value={data.title} onChange={(title) => patch({ title })} />
            <TextInput label="Approver role" value={data.approverRole} onChange={(approverRole) => patch({ approverRole })} />
            <TextInput label="Auto-approve threshold" type="number" value={data.threshold} onChange={(threshold) => patch({ threshold })} />
          </>
        )}

        {data.kind === "automated" && (
          <>
            <TextInput label="Title" value={data.title} onChange={(title) => patch({ title })} />
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-300">Mock API action</span>
              <select
                value={data.actionId}
                onChange={(e) => {
                  const action = AUTOMATIONS.find((a) => a.id === e.target.value);
                  const params = Object.fromEntries((action?.params || []).map((p) => [p, ""]));
                  patch({ actionId: e.target.value, params });
                }}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400"
              >
                {AUTOMATIONS.map((action) => (
                  <option key={action.id} value={action.id}>{action.label}</option>
                ))}
              </select>
            </label>
            {(AUTOMATIONS.find((a) => a.id === data.actionId)?.params || []).map((param) => (
              <TextInput
                key={param}
                label={`Param: ${param}`}
                value={data.params?.[param] || ""}
                onChange={(value) => patch({ params: { ...data.params, [param]: value } })}
              />
            ))}
          </>
        )}

        {data.kind === "end" && (
          <>
            <TextArea label="End message" value={data.endMessage} onChange={(endMessage) => patch({ endMessage })} />
            <label className="flex items-center justify-between rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-sm">
              <span>Show summary</span>
              <input
                type="checkbox"
                checked={!!data.showSummary}
                onChange={(e) => patch({ showSummary: e.target.checked })}
              />
            </label>
          </>
        )}
      </div>
    </aside>
  );
}

function validateWorkflow(nodes, edges) {
  const errors = [];
  const nodeErrors = {};
  const starts = nodes.filter((n) => n.type === "start");
  const ends = nodes.filter((n) => n.type === "end");

  if (starts.length !== 1) errors.push("Workflow must contain exactly one Start Node.");
  if (ends.length < 1) errors.push("Workflow must contain at least one End Node.");

  nodes.forEach((node) => {
    const incoming = edges.filter((edge) => edge.target === node.id).length;
    const outgoing = edges.filter((edge) => edge.source === node.id).length;

    if (node.type !== "start" && incoming === 0) {
      nodeErrors[node.id] = [...(nodeErrors[node.id] || []), "Missing incoming connection"];
    }
    if (node.type !== "end" && outgoing === 0) {
      nodeErrors[node.id] = [...(nodeErrors[node.id] || []), "Missing outgoing connection"];
    }
  });

  const adjacency = Object.fromEntries(nodes.map((node) => [node.id, []]));
  edges.forEach((edge) => adjacency[edge.source]?.push(edge.target));
  const visiting = new Set();
  const visited = new Set();
  let hasCycle = false;

  const dfs = (id) => {
    if (visiting.has(id)) {
      hasCycle = true;
      return;
    }
    if (visited.has(id)) return;
    visiting.add(id);
    adjacency[id]?.forEach(dfs);
    visiting.delete(id);
    visited.add(id);
  };

  nodes.forEach((node) => dfs(node.id));
  if (hasCycle) errors.push("Cycle detected. HR workflows should be directed and acyclic.");

  return { errors, nodeErrors, isValid: errors.length === 0 && Object.keys(nodeErrors).length === 0 };
}

function Sidebar({ addNode, resetWorkflow, exportWorkflow, importWorkflow }) {
  return (
    <aside className="h-full border-r border-slate-800 bg-slate-900 p-4">
      <div className="mb-5">
        <h2 className="text-sm font-semibold text-white">Node Templates</h2>
        <p className="text-xs text-slate-400">Click to add nodes to canvas</p>
      </div>

      <div className="space-y-3">
        {Object.entries(NODE_META).map(([type, meta]) => {
          const Icon = meta.icon;
          return (
            <button
              key={type}
              onClick={() => addNode(type)}
              className="group w-full rounded-2xl border border-slate-700 bg-slate-950 p-3 text-left transition hover:border-cyan-400 hover:bg-slate-800"
            >
              <div className="flex items-center gap-3">
                <div className={`rounded-xl bg-gradient-to-r ${meta.accent} p-2 text-white`}>
                  <Icon size={16} />
                </div>
                <div>
                  <p className="text-sm font-medium text-white">{meta.label}</p>
                  <p className="text-xs text-slate-400">{meta.description}</p>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-6 space-y-2 border-t border-slate-800 pt-4">
        <button onClick={exportWorkflow} className="flex w-full items-center gap-2 rounded-xl bg-slate-800 px-3 py-2 text-sm hover:bg-slate-700">
          <Download size={15} /> Export JSON
        </button>
        <label className="flex w-full cursor-pointer items-center gap-2 rounded-xl bg-slate-800 px-3 py-2 text-sm hover:bg-slate-700">
          <Upload size={15} /> Import JSON
          <input type="file" accept="application/json" className="hidden" onChange={importWorkflow} />
        </label>
        <button onClick={resetWorkflow} className="flex w-full items-center gap-2 rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-300 hover:bg-red-500/20">
          <RefreshCcw size={15} /> Reset
        </button>
      </div>
    </aside>
  );
}

function SandboxPanel({ nodes, edges, applyValidation }) {
  const [logs, setLogs] = useState([]);
  const [open, setOpen] = useState(true);

  const simulate = async () => {
    const result = validateWorkflow(nodes, edges);
    applyValidation(result.nodeErrors);

    if (!result.isValid) {
      setLogs([
        { status: "failed", text: "Validation failed before simulation." },
        ...result.errors.map((text) => ({ status: "failed", text })),
      ]);
      return;
    }

    const ordered = [...nodes].sort((a, b) => a.position.y - b.position.y);
    setLogs([
      { status: "success", text: "Workflow JSON serialized successfully." },
      { status: "success", text: "POST /simulate called using local mock API layer." },
      ...ordered.map((node, index) => ({
        status: "success",
        text: `Step ${index + 1}: Executed ${NODE_META[node.type].label} — ${node.data.title || node.data.endMessage}`,
      })),
      { status: "success", text: "Simulation completed." },
    ]);
  };

  return (
    <div className="absolute bottom-4 left-4 z-20 w-[430px] rounded-2xl border border-slate-700 bg-slate-900/95 shadow-2xl backdrop-blur">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center justify-between px-4 py-3 text-left">
        <span className="flex items-center gap-2 text-sm font-semibold"><Play size={15} /> Workflow Sandbox</span>
        <span className="text-xs text-slate-400">{open ? "Hide" : "Show"}</span>
      </button>

      {open && (
        <div className="space-y-3 border-t border-slate-800 p-4">
          <button onClick={simulate} className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-300">
            <Play size={15} /> Validate & Simulate
          </button>

          <div className="max-h-48 space-y-2 overflow-y-auto rounded-xl bg-slate-950 p-3">
            {logs.length === 0 ? (
              <p className="text-xs text-slate-500">No simulation yet. Run the workflow to see execution logs.</p>
            ) : (
              logs.map((log, index) => (
                <div key={index} className="flex gap-2 text-xs">
                  {log.status === "success" ? <CheckCircle2 size={14} className="text-emerald-400" /> : <XCircle size={14} className="text-red-400" />}
                  <span className={log.status === "success" ? "text-slate-300" : "text-red-300"}>{log.text}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const initialNodes = [
  { id: "start_1", type: "start", position: { x: 280, y: 60 }, data: { kind: "start", ...defaultData("start") } },
  { id: "task_1", type: "task", position: { x: 280, y: 230 }, data: { kind: "task", ...defaultData("task") } },
  { id: "approval_1", type: "approval", position: { x: 280, y: 430 }, data: { kind: "approval", ...defaultData("approval") } },
  { id: "automated_1", type: "automated", position: { x: 280, y: 620 }, data: { kind: "automated", ...defaultData("automated") } },
  { id: "end_1", type: "end", position: { x: 280, y: 810 }, data: { kind: "end", ...defaultData("end") } },
];

const initialEdges = [
  { id: "e1", source: "start_1", target: "task_1", markerEnd: { type: MarkerType.ArrowClosed } },
  { id: "e2", source: "task_1", target: "approval_1", markerEnd: { type: MarkerType.ArrowClosed } },
  { id: "e3", source: "approval_1", target: "automated_1", markerEnd: { type: MarkerType.ArrowClosed } },
  { id: "e4", source: "automated_1", target: "end_1", markerEnd: { type: MarkerType.ArrowClosed } },
];

export default function App() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const [selectedId, setSelectedId] = useState(null);

  const selectedNode = useMemo(() => nodes.find((node) => node.id === selectedId), [nodes, selectedId]);

  const onConnect = useCallback(
    (params) => setEdges((eds) => addEdge({ ...params, markerEnd: { type: MarkerType.ArrowClosed } }, eds)),
    [setEdges]
  );

  const addNode = (type) => {
    const newNode = {
      id: uid(type),
      type,
      position: { x: 120 + Math.random() * 250, y: 100 + Math.random() * 250 },
      data: { kind: type, ...defaultData(type), errors: [] },
    };
    setNodes((prev) => [...prev, newNode]);
    setSelectedId(newNode.id);
  };

  const updateNode = (id, partial) => {
    setNodes((prev) => prev.map((node) => (node.id === id ? { ...node, data: { ...node.data, ...partial } } : node)));
  };

  const deleteSelected = () => {
    if (!selectedId) return;
    setNodes((prev) => prev.filter((node) => node.id !== selectedId));
    setEdges((prev) => prev.filter((edge) => edge.source !== selectedId && edge.target !== selectedId));
    setSelectedId(null);
  };

  const applyValidation = (nodeErrors) => {
    setNodes((prev) => prev.map((node) => ({ ...node, data: { ...node.data, errors: nodeErrors[node.id] || [] } })));
  };

  const resetWorkflow = () => {
    setNodes(initialNodes);
    setEdges(initialEdges);
    setSelectedId(null);
  };

  const exportWorkflow = () => {
    const blob = new Blob([JSON.stringify({ nodes, edges }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "hr-workflow.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const importWorkflow = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = JSON.parse(text);
    setNodes(parsed.nodes || []);
    setEdges(parsed.edges || []);
  };

  return (
    <div className="h-screen w-screen overflow-hidden bg-slate-950 text-slate-100">
      <header className="flex h-14 items-center justify-between border-b border-slate-800 bg-slate-900 px-5">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-cyan-400/10 p-2 text-cyan-300"><GitBranch size={19} /></div>
          <div>
            <h1 className="text-sm font-semibold">HR Workflow Designer</h1>
            <p className="text-xs text-slate-400">React Flow case study prototype for Tredence Analytics</p>
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs text-emerald-300">
          <Save size={13} /> GitHub-ready prototype
        </div>
      </header>

      <div className="grid h-[calc(100vh-56px)] grid-cols-[270px_1fr_370px]">
        <Sidebar addNode={addNode} resetWorkflow={resetWorkflow} exportWorkflow={exportWorkflow} importWorkflow={importWorkflow} />

        <main className="relative border-x border-slate-800 bg-slate-950">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={(_, node) => setSelectedId(node.id)}
            onPaneClick={() => setSelectedId(null)}
            fitView
            className="bg-slate-950"
          >
            <Background color="#334155" gap={22} />
            <Controls />
            <MiniMap nodeStrokeWidth={3} zoomable pannable />
          </ReactFlow>
          <SandboxPanel nodes={nodes} edges={edges} applyValidation={applyValidation} />
        </main>

        <ConfigPanel selectedNode={selectedNode} updateNode={updateNode} deleteSelected={deleteSelected} />
      </div>
    </div>
  );
}
